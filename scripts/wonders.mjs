// «عجائب القرآن»: reads content/wonders/*.txt, checks every quoted verse against the mushaf text, and makes the section's data.
//
// One file per category (its id is the file name after the number: 01-furuq.txt). Entries look like this:
//
//   @@ matar-ghayth
//   title: المطر والغيث
//   hook: one teaser line, shown on the card
//   level: thabit | istinbat | khilaf     (how settled the point is; shown as a badge)
//   note: optional caution shown under the entry
//   v: 7:84 | وَأَمْطَرْنَا عَلَيْهِمْ [مَطَرًا]        (a verse card; [..] marks the word the entry is about; … skips words; 30:2-4 is a range)
//   src: where the point comes from
//   quiz: question | *right answer | wrong | wrong      (optional; still read, no longer shipped: the app has no quizzes)
//   ---
//   body paragraphs. **verse text with tashkeel** inside the prose is checked too.
import fs from 'node:fs';
import path from 'node:path';
import { SURAH_NAMES as SURAH_AR, SURAH_EN, esc } from './story.mjs';
const EN = () => process.env.QISAS_LANG === 'en';
const SURAH_NAMES = new Proxy(SURAH_AR, { get: (t, k) => EN() && /^\d+$/.test(String(k)) && SURAH_EN[+k] ? SURAH_EN[+k][0] : t[k] });

export const LEVELS = { thabit: 'ثابت عند المفسرين', istinbat: 'استنباط بلاغي', khilaf: 'فيه أكثر من قول' };

// ---------- text comparison ----------
const MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
// Letters whose spelling differs between the mushaf's Uthmani script and everyday spelling: alif and hamza forms.
const WEAK = /[اٱأإآءؤئ]/g;
// Uthmani oddities brought to everyday spelling before comparing.
function plainUthmani(s) {
  return s
    .replace(/و\u0670/g, 'ا')                 // الصلوٰة، الزكوٰة، الحيوٰة
    .replace(/\u06E7/g, 'ي')
    .replace(/و\u064F\u06E5/g, 'وُو')            // الغاوُۥن، داوُۥد                  // إبرٰهـۧم، النبيـۧن
    .replace(/ٱل([\u064E\u0651]{2})ي\u0652ل/g, 'الل$1ي\u0652ل') // ٱلَّيْل
    // The mushaf writes ى for both ي and the final alif (موسىٰ، أدنَى). Tell them apart here; everyday spelling keeps ى for the alif only.
    .replace(/ى\u0670/g, 'ا')
    .replace(/\u064B[\u06D6-\u06ED]*ى/g, '\u064Bا')       // هدًى
    .replace(/\u064Eى(?![\u064B-\u0652\u0670])/g, '\u064Eا')
    .replace(/ى/g, 'ي');
}
// Compare form: letters only, weak letters dropped, ى as ي, ة as ت, no spaces.
const letters = s => s.replace(MARKS, '').replace(WEAK, '').replace(/ى/g, '').replace(/ة/g, 'ت').replace(/[^ء-ي]/g, '');
// Looser form (only used to tell a spelling difference from a wrong word): also without و and ي.
const bones = s => letters(s).replace(/[وي]/g, '');

const VOWELS = '\u064B\u064C\u064D\u064E\u064F\u0650\u0651';
// Consonants with their vowel marks, to compare tashkeel. Sukun is ignored (the mushaf leaves it out in places),
// and so is a shadda on a word's first letter (the mushaf writes it for idgham: مِن رَّبِّهِم).
function voweled(s) {
  const out = [];
  let first = true, cur = null;
  for (const ch of plainUthmani(s).replace(/ٱ/g, 'ا')) {
    if (/\s/.test(ch)) { first = true; cur = null; continue; }
    if (/[ء-ي]/.test(ch)) {
      if (/[اٱأإآءؤئويى\u0640]/.test(ch)) { cur = null; if (ch !== '\u0640') first = false; continue; }
      cur = { c: ch === 'ة' ? 'ت' : ch, m: '', first };
      out.push(cur); first = false; continue;
    }
    if (cur && VOWELS.includes(ch) && !(ch === '\u0651' && cur.first)) cur.m += ch;
  }
  for (const o of out) o.m = [...o.m].sort().join('');
  return out;
}

export function loadQuran(root) {
  const q = JSON.parse(fs.readFileSync(path.join(root, 'data/quran_uthmani.json'), 'utf8'));
  const pages = JSON.parse(fs.readFileSync(path.join(root, 'data/mushaf-pages-madinah.json'), 'utf8'));
  const surahs = {};
  for (const s in q) {
    const ay = Object.keys(q[s]).map(Number).sort((a, b) => a - b).map(a => ({ a, t: plainUthmani(q[s][a]) }));
    surahs[s] = { ay, count: ay.length };
  }
  const pageOf = (s, a) => {
    for (const p in pages) {
      const [[s1, a1], [s2, a2]] = pages[p];
      if ((s > s1 || (s === s1 && a >= a1)) && (s < s2 || (s === s2 && a <= a2))) return +p;
    }
    throw new Error(`no mushaf page for ${s}:${a}`);
  };
  return { surahs, pageOf };
}

const span = (Q, s, a1, a2) => Q.surahs[s].ay.filter(x => x.a >= a1 && x.a <= a2).map(x => x.t).join(' ');

// Is `quote` (everyday spelling, with tashkeel) found in `text` (mushaf)? Returns problems as strings.
function checkQuote(quote, text) {
  const pieces = quote.split('…').map(p => p.trim()).filter(Boolean);
  const T = letters(text), B = bones(text), TV = voweled(text);
  const issues = [];
  let from = 0, fromB = 0;
  for (const p of pieces) {
    const L = letters(p);
    const at = T.indexOf(L, from);
    if (at < 0) {
      const b = bones(p);
      const atB = B.indexOf(b, fromB);
      if (atB < 0) return { ok: false, issues: [`«${p}» مو موجودة في نص الآية`] };
      issues.push(`إملاء «${p}» يختلف عن المصحف (حرف علة)`);
      fromB = atB + b.length;
    } else from = at + L.length;
    // tashkeel
    const PV = voweled(p);
    const key = PV.map(x => x.c).join('');
    const all = TV.map(x => x.c).join('');
    let i = all.indexOf(key), bad = null;
    while (i >= 0) {
      bad = null;
      for (let k = 0; k < PV.length; k++) {
        // A quote may stop on a word the reader pauses at; its last vowel still has to match when written.
        const idgham = TV[i + k].m === PV[k].m + '\u0651' && i + k > 0 && TV[i + k - 1].m === '';
        if (PV[k].m !== TV[i + k].m && !idgham && !(PV[k].m === '' && k === PV.length - 1)) { bad = `${PV[k].c} (${k + 1})`; break; }
      }
      if (!bad) break;
      i = all.indexOf(key, i + 1);
    }
    if (bad) issues.push(`تشكيل «${p}» يختلف عن المصحف عند الحرف ${bad}`);
  }
  return { ok: true, issues };
}

// Where in the whole mushaf a quote sits: first surah whose text holds it.
function findAnywhere(Q, quote) {
  const L = letters(quote);
  for (const s in Q.surahs) {
    const S = Q.surahs[s];
    if (!S.L) S.L = letters(S.ay.map(x => x.t).join(' '));
    if (S.L.includes(L)) return +s;
  }
  return 0;
}

// ---------- parsing ----------
const HARAKA = /[ً-ْ]/g;
const isVerse = s => (s.match(HARAKA) || []).length >= 2;

export function parseWonders(text, file) {
  const cat = file.replace(/^\d+-/, '').replace(/\.txt$/, '');
  const entries = [];
  for (const chunk of text.split(/^@@ /m).slice(1)) {
    const nl = chunk.indexOf('\n');
    const id = chunk.slice(0, nl).trim();
    if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`${file}: bad id "${id}"`);
    const rest = chunk.slice(nl + 1);
    const cut = rest.indexOf('\n---');
    if (cut < 0) throw new Error(`${file} ${id}: missing --- before the text`);
    const e = { id, cat, v: [], body: rest.slice(cut + 4).trim() };
    for (const line of rest.slice(0, cut).split('\n')) {
      if (!line.trim()) continue;
      const m = line.match(/^(\w+):\s*(.*)$/);
      if (!m) throw new Error(`${file} ${id}: can't read "${line}"`);
      const [, k, val] = m;
      if (k === 'v') {
        const [ref, txt] = val.split('|').map(x => x.trim());
        const r = ref.match(/^(\d+):(\d+)(?:-(\d+))?$/);
        if (!r || !txt) throw new Error(`${file} ${id}: verse line needs "surah:ayah | text"`);
        e.v.push({ s: +r[1], a: +r[2], b: +(r[3] || r[2]), t: txt });
      } else if (k === 'quiz') {
        const parts = val.split('|').map(x => x.trim());
        const opts = parts.slice(1);
        const right = opts.findIndex(o => o.startsWith('*'));
        if (opts.length < 2 || right < 0) throw new Error(`${file} ${id}: quiz needs a question and options, the right one starting with *`);
        e.quiz = { q: parts[0], o: opts.map(o => o.replace(/^\*/, '')), r: right };
      } else if (['title', 'hook', 'level', 'note', 'src'].includes(k)) e[k] = val;
      else throw new Error(`${file} ${id}: unknown field "${k}"`);
    }
    for (const k of ['title', 'hook', 'level', 'src']) if (!e[k]) throw new Error(`${file} ${id}: missing ${k}`);
    if (!LEVELS[e.level]) throw new Error(`${file} ${id}: level must be one of ${Object.keys(LEVELS).join(', ')}`);
    if (e.level === 'khilaf' && !e.note) throw new Error(`${file} ${id}: a contested entry must say what is contested in "note"`);
    if (!e.v.length) throw new Error(`${file} ${id}: needs at least one verse`);
    if (!e.body) throw new Error(`${file} ${id}: empty text`);
    entries.push(e);
  }
  return entries;
}

// Checks every verse the entry shows or quotes. Hard mistakes throw; spelling and tashkeel differences are returned as warnings.
export function checkEntry(e, Q) {
  const warn = [];
  for (const v of e.v) {
    const S = Q.surahs[v.s];
    if (!S || v.a < 1 || v.b > S.count || v.b < v.a) throw new Error(`${e.id}: no verse ${v.s}:${v.a}${v.b !== v.a ? '-' + v.b : ''}`);
    const r = checkQuote(v.t.replace(/[\[\]]/g, ''), span(Q, v.s, v.a, v.b));
    if (!r.ok) throw new Error(`${e.id}: ${v.s}:${v.a} ${r.issues[0]}`);
    warn.push(...r.issues.map(i => `${e.id} ${v.s}:${v.a} ${i}`));
  }
  for (const m of e.body.matchAll(/\*\*([^*]+)\*\*/g)) {
    if (!isVerse(m[1])) continue;
    const q = m[1].replace(/[«»]/g, '').trim();
    // Look in the entry's own verses' surahs first, then anywhere.
    const own = [...new Set(e.v.map(v => v.s))];
    let hit = null;
    for (const s of own) {
      const r = checkQuote(q, span(Q, s, 1, Q.surahs[s].count));
      if (r.ok && !r.issues.length) { hit = r; break; }
      if (r.ok && !hit) hit = r;
    }
    if (!hit || hit.issues.length) {
      const s = findAnywhere(Q, q.split('…')[0]);
      if (s) { const r = checkQuote(q, span(Q, s, 1, Q.surahs[s].count)); if (r.ok && (!hit || !r.issues.length)) hit = r; }
    }
    if (!hit) {
      // Some clauses recur with different vowels (…): try every surah before giving up.
      for (const s in Q.surahs) { const r = checkQuote(q, span(Q, s, 1, Q.surahs[s].count)); if (r.ok) { if (!hit || !r.issues.length) hit = r; if (!r.issues.length) break; } }
    }
    if (!hit) throw new Error(`${e.id}: النص «${q}» مو موجود في المصحف بهالصيغة`);
    if (hit.issues.length) {
      // A repeated phrase may be voweled differently elsewhere; accept it if any surah matches exactly.
      let exact = false;
      for (const s in Q.surahs) { const r = checkQuote(q, span(Q, s, 1, Q.surahs[s].count)); if (r.ok && !r.issues.length) { exact = true; break; } }
      if (!exact) warn.push(...hit.issues.map(i => `${e.id} (في النص) ${i}`));
    }
  }
  return warn;
}

// ---------- output ----------
const toAr = n => EN() ? String(n) : String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

function inline(s) {
  const h = esc(s).replace(/\*\*([^*]+)\*\*/g, (_, x) => isVerse(x) ? `<b class="wn-q">${x}</b>` : `<strong>${x}</strong>`);
  if (!EN()) return h;
  // English: {{S:A|Saheeh words}} becomes a verse; *word* is a transliterated word.
  return h.replace(/\{\{([0-9:,\-]+)\|([^{}]+)\}\}/g, (_, r, t) => `<b class="wn-q" data-r="${r}">\u201C${t}\u201D</b>`)
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
}
export function renderBody(body) {
  return body.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => {
    if (p.startsWith('- ')) return '<ul>' + p.split('\n').map(l => `<li>${inline(l.replace(/^- /, ''))}</li>`).join('') + '</ul>';
    return `<p>${inline(p.replace(/\n/g, ' '))}</p>`;
  }).join('');
}
const verseHtml = t => esc(t).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');

// stories: [{ num, slug, ep, text }] so each verse can open the story that tells it.
// The film «كل شيء زوجين» (content/wonders/azwaj-film.json): verses are never typed there, only
// [ref, first word, end word] over the words of data/quran-simple.json (pause marks count as words); a bad range fails the build.
export function buildFilm(root) {
  const file = path.join(root, 'content/wonders/azwaj-film.json');
  if (!fs.existsSync(file)) return null;
  // the English edition shows the film only once it is translated (content-en/wonders/azwaj-film.json)
  if (EN() && !fs.existsSync(new URL('../content-en/wonders/azwaj-film.json', import.meta.url))) return null;
  const f = JSON.parse(fs.readFileSync(file, 'utf8'));
  const q = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  const verse = ([ref, from, to]) => {
    const [s, a] = ref.split(':').map(Number);
    const words = (q[s] && q[s][a - 1] || '').split(' ');
    if (!words[0] || !(from >= 0 && to > from && to <= words.length)) throw new Error(`azwaj-film.json: bad verse ${ref} [${from}, ${to}]`);
    const t = words.slice(from, to).join(' ');
    if (/^[\u06D6-\u06ED]|[\u06D6-\u06ED]$/.test(t)) throw new Error(`azwaj-film.json: ${ref} starts or ends on a pause mark`);
    // (English: the surah and ayah too, for the meaning shown under the verse)
    return { t, ref: `${SURAH_NAMES[s]} ${toAr(a)}`, ...(EN() ? { s, a } : {}) };
  };
  const scene = x => ({ a: x.a, b: x.b, v: x.v.map(verse) });
  return { id: f.id, title: f.title, hook: f.hook, src: f.src, open: scene(f.open), scenes: f.scenes.map(scene), end: { v: f.end.v.map(verse), say: f.end.say } };
}

export function buildWonders(root, stories = []) {
  const Q = loadQuran(root);
  const dir = path.join(root, 'content/wonders');
  const cats = JSON.parse(fs.readFileSync(path.join(dir, 'cats.json'), 'utf8'));
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort();
  const entries = [], warnings = [], ids = new Set();
  for (const f of files) {
    for (const e of parseWonders(fs.readFileSync(path.join(dir, f), 'utf8'), f)) {
      if (!cats.find(c => c.id === e.cat)) throw new Error(`${f}: no category "${e.cat}" in cats.json`);
      if (ids.has(e.id)) throw new Error(`${f}: duplicate id ${e.id}`);
      ids.add(e.id);
      warnings.push(...checkEntry(e, Q));
      entries.push(e);
    }
  }
  const storyFor = (s, quote) => {
    const eps = stories.filter(x => x.num === s);
    if (!eps.length) return '';
    const key = letters(quote.replace(/[\[\]]/g, '').split('…')[0]).slice(0, 14);
    const hit = eps.find(x => (x.L || (x.L = letters(x.text))).includes(key));
    return (hit || eps[0]).slug;
  };
  const data = {
    cats: cats.map(c => ({ ...c, n: entries.filter(e => e.cat === c.id).length })),
    levels: LEVELS,
    items: entries.map(e => ({
      id: e.id, cat: e.cat, title: e.title, hook: e.hook, level: e.level, note: e.note ? inline(e.note) : '', src: e.src,
      v: e.v.map(v => ({
        h: verseHtml(v.t), s: v.s, a: v.a, b: v.b,
        ref: `${SURAH_NAMES[v.s]} ${toAr(v.a)}${v.b !== v.a ? '–' + toAr(v.b) : ''}`,
        pg: Q.pageOf(v.s, v.a), story: storyFor(v.s, v.t),
      })),
      html: renderBody(e.body),
    })),
    film: buildFilm(root),
  };
  return { data, warnings };
}

// node scripts/wonders.mjs  → checks the content and prints what it found
if (process.argv[1] && process.argv[1].endsWith('wonders.mjs')) {
  const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const { data, warnings } = buildWonders(root);
  for (const w of warnings) console.log('  ! ' + w);
  console.log(`${data.items.length} entries in ${data.cats.length} categories, ${warnings.length} spelling/tashkeel notes`);
  for (const c of data.cats) console.log(`  ${c.id}: ${c.n}`);
}
