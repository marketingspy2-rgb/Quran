// The "قصص الأنبياء" section: one markdown file per prophet or Quranic story in content/prophets.
// The writers never type a verse. They point at it with a token, and the text comes from data/quran-simple.json:
//   [[7:59]]                    the whole verse
//   [[7:59-61]]                 several whole verses
//   [[20:12|فاخلع نعليك]]        a few words of the verse (matched without tashkeel, shown with it)
// A file is: a "> مسودة" line, a ```json block with the facts about the story, "# title", then chapters:
//   ## chapter title
//   :: one line that says what the chapter is about
//   paragraphs, "- " lists, and a last "?? question for the reader"
// Check a file without building:  node scripts/prophets.mjs check content/prophets/nuh.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, SURAH_NAMES as SURAH_AR, SURAH_EN } from './story.mjs';
import { meaning, checkPiece } from './saheeh.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The English edition (QISAS_LANG=en, set by the build) reads content-en/prophets: the same files with English prose,
// whole-verse tokens unchanged, and fragment tokens holding a Saheeh International piece: [[20:12|So remove your sandals]].
const EN = () => process.env.QISAS_LANG === 'en';
const WPMX = () => EN() ? 220 : 160;
const toAr = n => EN() ? String(n) : String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const SURAH_NAMES = new Proxy(SURAH_AR, { get: (t, k) => EN() && /^\d+$/.test(String(k)) && SURAH_EN[+k] ? SURAH_EN[+k][0] : t[k] });

// ---------- the Quran text ----------
const MARKS = /[ۖ-ۜ۞۩]/g; // pause marks, hizb and sajda signs: left out of the reading text
const clean = t => t.replace(MARKS, '').replace(/\s+/g, ' ').trim();
let QURAN = null, PAGES = null;
export function quran() {
  if (!QURAN) {
    const raw = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
    QURAN = {};
    for (const s in raw) QURAN[s] = raw[s].map(clean);
  }
  return QURAN;
}
// Madinah mushaf page of a verse.
export function pageOf(s, a) {
  if (!PAGES) {
    const raw = JSON.parse(fs.readFileSync(path.join(root, 'data/mushaf-pages.json'), 'utf8'));
    PAGES = Object.entries(raw).map(([p, [from, to]]) => ({ p: +p, from, to })).sort((x, y) => x.p - y.p);
  }
  const hit = PAGES.find(({ from, to }) => (s > from[0] || (s === from[0] && a >= from[1])) && (s < to[0] || (s === to[0] && a <= to[1])));
  if (!hit) throw new Error(`no mushaf page for ${s}:${a}`);
  return hit.p;
}

// Letters only, with the spellings a writer may type folded together.
export const fold = s => s
  .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
  .replace(/[^ء-ي ]/g, ' ').replace(/\s+/g, ' ').trim();

// "7:59", "7:59-61", "20:12|words" -> { s, a, b, frag }
export function parseRef(ref, where) {
  const m = ref.trim().match(/^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?(?:\|(.+))?$/s);
  if (!m) throw new Error(`${where}: "${ref}" is not a verse reference (use 7:59, 7:59-61 or 20:12|كلمات من الآية)`);
  const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a, frag = m[4] ? m[4].trim() : '';
  const q = quran()[s];
  if (!q) throw new Error(`${where}: no surah ${s}`);
  if (a < 1 || b < a || b > q.length) throw new Error(`${where}: surah ${s} (${SURAH_NAMES[s]}) has ${q.length} verses, got ${a}${b !== a ? '-' + b : ''}`);
  return { s, a, b, frag };
}

// The text a reference stands for. A fragment is found in the verse by its letters and returned with the verse's own tashkeel.
export function resolve(ref, where) {
  const r = typeof ref === 'string' ? parseRef(ref, where) : ref;
  const q = quran()[r.s];
  const verses = [];
  for (let n = r.a; n <= r.b; n++) verses.push({ n, text: q[n - 1] });
  if (!r.frag) return { ...r, verses, text: verses.map(v => v.text).join(' ') };
  if (EN() && /[A-Za-z]/.test(r.frag)) {
    if (!checkPiece(r.s, r.a, r.b, r.frag)) throw new Error(`${where}: "${r.frag}" is not Saheeh International's wording of ${r.s}:${r.a}${r.b !== r.a ? '-' + r.b : ''}: ${meaning(r.s, r.a, r.b)}`);
    return { ...r, verses, text: r.frag, en: true };
  }
  const words = verses.flatMap(v => v.text.split(' '));
  const folded = words.map(fold);
  const want = fold(r.frag).split(' ').filter(Boolean);
  if (!want.length) throw new Error(`${where}: empty fragment in ${r.s}:${r.a}`);
  for (let i = 0; i + want.length <= folded.length; i++) {
    let k = 0;
    while (k < want.length && folded[i + k] === want[k]) k++;
    if (k === want.length) return { ...r, verses, text: words.slice(i, i + want.length).join(' ') };
  }
  throw new Error(`${where}: the words "${r.frag}" are not in ${SURAH_NAMES[r.s]} ${r.a}${r.b !== r.a ? '-' + r.b : ''}. The verse reads: ${verses.map(v => fold(v.text)).join(' / ')}`);
}

export const refLabel = r => `${SURAH_NAMES[r.s]} ${toAr(r.a)}${r.b !== r.a ? '–' + toAr(r.b) : ''}`;
const refKey = r => `${r.s}:${r.a}${r.b !== r.a ? '-' + r.b : ''}`;

// ---------- one story file ----------
export const PLACE_IDS = ['makkah', 'madinah', 'misr', 'sina', 'madyan', 'hijr', 'ahqaf', 'saba', 'quds', 'iraq', 'ninawa', 'sadum', 'judi', 'sham', 'yaman'];
const KINDS = ['prophet', 'story'];
const WEIGHTS = ['main', 'scene', 'mention'];
const MAX_RANGE = 12; // whole verses quoted in one token; longer passages are told, not pasted

function inline(text, where, used) {
  const out = [];
  const re = /\[\[([^\]]+)\]\]|\*\*(.+?)\*\*/g;
  let last = 0, x;
  while ((x = re.exec(text))) {
    if (x.index > last) out.push({ t: 'text', s: text.slice(last, x.index) });
    if (x[1] != null) {
      const r = resolve(x[1], where);
      if (!r.frag && r.b - r.a + 1 > MAX_RANGE) throw new Error(`${where}: [[${x[1]}]] pastes ${r.b - r.a + 1} whole verses; quote at most ${MAX_RANGE} at a time`);
      used.push(r);
      out.push({ t: 'verse', r });
    } else out.push({ t: 'bold', s: x[2].trim() });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', s: text.slice(last) });
  for (const s of out) if (s.t === 'text' && /\[\[|\]\]|\*/.test(EN() ? s.s.replace(EN_ITALIC, '') : s.s)) throw new Error(`${where}: stray [[ ]] or * in: ${s.s.slice(0, 70)}`);
  // English: an ayah quoted inside the prose may be a {{S:A|Saheeh words}} token, as in the stories.
  if (EN()) for (const s of out) if (s.t === 'text') for (const m of s.s.matchAll(EN_TOKEN)) {
    const k = /^(\d+):(\d+)(?:-(\d+))?$/.exec(m[1]);
    if (k && !checkPiece(+k[1], +k[2], +(k[3] || k[2]), m[2])) throw new Error(`${where}: {{${m[1]}|${m[2].slice(0, 50)}}} is not Saheeh International's wording`);
  }
  return out;
}

export function parseProphet(md, file) {
  const id = file.replace(/\.md$/, '');
  if (!/^[a-z][a-z-]*$/.test(id)) throw new Error(`${file}: file name must be lowercase latin letters and dashes`);
  const jm = md.match(/```json\s*\n([\s\S]*?)\n```/);
  if (!jm) throw new Error(`${file}: missing the \`\`\`json block`);
  let meta;
  try { meta = JSON.parse(jm[1]); } catch (e) { throw new Error(`${file}: the json block does not parse: ${e.message}`); }
  if (meta.id !== id) throw new Error(`${file}: "id" must be "${id}"`);
  if (!KINDS.includes(meta.kind)) throw new Error(`${file}: "kind" must be prophet or story`);
  for (const k of ['name', 'title', 'tagline']) if (typeof meta[k] !== 'string' || !meta[k].trim()) throw new Error(`${file}: "${k}" is missing`);
  if (typeof meta.order !== 'number') throw new Error(`${file}: "order" must be a number`);
  meta.places = meta.places || [];
  for (const p of meta.places) if (!PLACE_IDS.includes(p)) throw new Error(`${file}: unknown place "${p}" (known: ${PLACE_IDS.join(', ')})`);
  if (!Array.isArray(meta.sources) || !meta.sources.length) throw new Error(`${file}: "sources" is empty`);
  if (!Array.isArray(meta.appearances) || !meta.appearances.length) throw new Error(`${file}: "appearances" is empty`);

  const apps = meta.appearances.map((x, i) => {
    const where = `${file}: appearances[${i}]`;
    const r = parseRef(`${x.s}:${x.a}`, where);
    if (!WEIGHTS.includes(x.w)) throw new Error(`${where}: "w" must be main, scene or mention`);
    if (typeof x.angle !== 'string' || x.angle.trim().split(/\s+/).length < 6) throw new Error(`${where}: "angle" must say in a sentence why this surah tells it this way`);
    return { s: r.s, a: r.a, b: r.b, w: x.w, angle: x.angle.trim(), page: pageOf(r.s, r.a), label: refLabel(r) };
  });
  apps.sort((x, y) => x.s - y.s || x.a - y.a);

  const compare = (meta.compare || []).map((c, i) => {
    const where = `${file}: compare[${i}]`;
    if (!c.title || !c.note || !Array.isArray(c.refs) || c.refs.length < 2) throw new Error(`${where}: needs "title", "note" and at least two "refs"`);
    return { title: c.title, note: c.note, items: c.refs.map(ref => { const r = resolve(ref, where); return { r: refKey(r), label: refLabel(r), text: r.text, part: !!r.frag }; }) };
  });

  const body = md.slice(0, jm.index) + md.slice(jm.index + jm[0].length);
  const blocks = body.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).filter(b => !b.startsWith('>'));
  const h = blocks.shift();
  if (!h || !h.startsWith('# ')) throw new Error(`${file}: missing "# title" after the json block`);

  const chapters = [];
  const used = [];
  let ch = null;
  blocks.forEach((b, i) => {
    const where = `${file}: chapter ${chapters.length}, block ${i}`;
    if (b.startsWith('## ')) {
      ch = { title: b.slice(3).replace(/\s*\n[\s\S]*/, '').trim(), teaser: '', paras: [] };
      const rest = b.split('\n').slice(1).join(' ').trim();
      if (rest.startsWith('::')) ch.teaser = rest.slice(2).trim();
      else if (rest) throw new Error(`${where}: put an empty line after the chapter title`);
      chapters.push(ch);
      return;
    }
    if (!ch) throw new Error(`${file}: text before the first "## chapter": ${b.slice(0, 50)}`);
    if (b.startsWith('::')) {
      if (ch.paras.length || ch.teaser) throw new Error(`${where}: the ":: teaser" line goes right under the chapter title, once`);
      ch.teaser = b.slice(2).replace(/\s*\n\s*/g, ' ').trim();
      return;
    }
    if (/^#/.test(b)) throw new Error(`${where}: only "## chapter" headings are allowed: ${b.slice(0, 50)}`);
    const lines = b.split('\n').map(l => l.trim());
    if (lines.every(l => l.startsWith('- '))) { ch.paras.push({ k: 'ul', items: lines.map(l => inline(l.slice(2), where, used)) }); return; }
    const one = lines.join(' ');
    if (one.startsWith('??')) { ch.paras.push({ k: 'end', segs: inline(one.slice(2).trim(), where, used) }); return; }
    if (/^(-|\d+\.|<|`)/.test(one)) throw new Error(`${where}: unexpected block: ${one.slice(0, 50)}`);
    const segs = inline(one, where, used);
    // A paragraph made only of verses stands on its own, centred.
    const only = segs.every(s => s.t === 'verse' || !s.s.replace(/[\s.،:؛]/g, ''));
    ch.paras.push({ k: only && segs.some(s => s.t === 'verse') ? 'ayah' : 'p', segs });
  });
  if (!chapters.length) throw new Error(`${file}: no chapters`);

  const warnings = [];
  for (const c of chapters) {
    if (!c.paras.length) throw new Error(`${file}: chapter "${c.title}" is empty`);
    if (!c.teaser) warnings.push(`chapter "${c.title}" has no ":: teaser" line`);
    const segs = c.paras.flatMap(p => p.items ? p.items.flat() : p.segs);
    c.words = segs.reduce((n, s) => n + (s.t === 'verse' ? s.r.text : s.s).split(/\s+/).filter(Boolean).length, 0);
    c.min = Math.max(2, Math.round(c.words / WPMX()));
  }
  // Every place the story is told at length should be quoted somewhere in the chapters.
  for (const x of apps) {
    if (x.w === 'mention') continue;
    if (!used.some(r => r.s === x.s && r.b >= x.a && r.a <= x.b)) warnings.push(`${x.label} is listed in "appearances" but never quoted in the chapters`);
  }
  // A quoted verse that sits outside every listed place may mean a place is missing from the list.
  const strays = new Set();
  for (const r of used) if (!apps.some(x => x.s === r.s && r.b >= x.a && r.a <= x.b)) strays.add(refKey(r));

  const surahs = [...new Set(apps.map(x => x.s))];
  return {
    id, kind: meta.kind, name: meta.name.trim(), title: meta.title.trim(), tagline: meta.tagline.trim(), order: meta.order,
    era: meta.era || '', people: meta.people || '', places: meta.places, placeNote: meta.placeNote || '',
    related: (meta.related || []).map(x => ({ id: x.id, why: x.why || '' })),
    forms: meta.forms || [], mentions: typeof meta.mentions === 'number' ? meta.mentions : null, sensitive: meta.sensitive || [],
    apps, compare, chapters, sources: meta.sources, surahs,
    words: chapters.reduce((n, c) => n + c.words, 0), verses: used.length, warnings, strays: [...strays],
  };
}

// ---------- HTML ----------
// these notes are shown escaped (textContent-like), so English *italics* lose their asterisks
const plainEn = t => EN() ? String(t).replace(/\*([^*\s][^*]*?)\*/g, '$1') : t;
const EN_TOKEN = /\{\{([0-9:,\-]+)\|([^{}]+)\}\}/g, EN_ITALIC = /\*[^*\s][^*]*?\*/g;
const enText = h => h.replace(EN_TOKEN, (_, r, t) => `<span class="v" data-r="${r}" tabindex="0" role="button">\u201C${t}\u201D</span>`).replace(EN_ITALIC, x => `<em>${x.slice(1, -1)}</em>`);
function seg(s) {
  if (s.t === 'text') return EN() ? enText(esc(s.s)) : esc(s.s);
  if (s.t === 'bold') return `<strong>${esc(s.s)}</strong>`;
  const r = s.r, key = refKey(r);
  // English: a whole-verse token shows Saheeh International's meaning (a tap opens the Arabic).
  const vt = v => EN() ? meaning(r.s, v.n) : v.text;
  const text = r.frag ? esc(r.text) : r.verses.map(v => esc(vt(v)) + (r.verses.length > 1 ? ` <i class="an">${toAr(v.n)}</i>` : '')).join(' ');
  const chip = r.frag ? '' : ` <span class="vr" data-r="${key}">${esc(refLabel(r))}</span>`;
  return `<span class="v pv" data-r="${key}" tabindex="0" role="button">${text}</span>${chip}`;
}
export function renderChapter(c) {
  return c.paras.map(p => {
    if (p.k === 'ul') return `<ul>${p.items.map(it => `<li>${it.map(seg).join('')}</li>`).join('')}</ul>`;
    const cls = p.k === 'ayah' ? ' class="ayah"' : p.k === 'end' ? ' class="end"' : '';
    return `<p${cls}>${p.segs.map(seg).join('')}</p>`;
  }).join('\n');
}

// How many times a name comes in the Quran: whole words, with the usual one-letter prefixes.
export function countName(forms) {
  if (!forms || !forms.length) return 0;
  const want = new Set();
  for (const f of forms.map(fold)) for (const p of ['', 'و', 'ف', 'ل', 'ب', 'ك', 'ول', 'وب', 'فل', 'يا']) want.add(p + f);
  let n = 0;
  const q = quran();
  for (const s in q) for (const v of q[s]) for (const w of fold(v).split(' ')) if (want.has(w)) n++;
  return n;
}

// ---------- the whole section ----------
export function loadProphets(base = root) {
  const dir = path.join(base, 'content/prophets');
  if (!fs.existsSync(dir)) return { stories: [], duas: [], surahNotes: {} };
  const stories = fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('_'))
    .map(f => parseProphet(fs.readFileSync(path.join(dir, f), 'utf8'), f));
  stories.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'prophet' ? -1 : 1) || a.order - b.order);
  const ids = new Set(stories.map(s => s.id));
  for (const s of stories) s.related = s.related.filter(x => ids.has(x.id) && x.id !== s.id);

  const readJson = (name, fallback) => {
    const p = path.join(dir, name);
    return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback;
  };
  // Supplications of the prophets, each with the exact words from the verse.
  const duas = readJson('_duas.json', []).map((d, i) => {
    const where = `_duas.json[${i}]`;
    if (!ids.has(d.who)) throw new Error(`${where}: no story "${d.who}"`);
    if (!d.when) throw new Error(`${where}: "when" is missing`);
    const r = resolve(d.r, where);
    return { who: d.who, r: refKey(r), label: refLabel(r), text: r.text, when: plainEn(d.when), note: plainEn(d.note || '') };
  });
  // Why a surah gathers the stories it gathers.
  const surahNotes = {};
  for (const [s, v] of Object.entries(readJson('_surahs.json', {}))) {
    if (!SURAH_NAMES[+s]) throw new Error(`_surahs.json: no surah ${s}`);
    if (typeof v.note !== 'string' || !v.note.trim()) throw new Error(`_surahs.json: surah ${s} has no "note"`);
    surahNotes[s] = { note: plainEn(v.note.trim()), src: v.src || '' };
  }
  // English edition: verse tokens in the du'a and surah notes must be Saheeh International's exact wording.
  if (EN()) for (const [where, t] of [...duas.flatMap((d, i) => [[`_duas.json[${i}]`, d.when], [`_duas.json[${i}]`, d.note]]), ...Object.entries(surahNotes).map(([s, v]) => [`_surahs.json ${s}`, v.note])])
    for (const m of String(t).matchAll(EN_TOKEN)) {
      const k = m[1].match(/^(\d+):(\d+)(?:-(\d+))?$/);
      if (!k || !checkPiece(+k[1], +k[2], +(k[3] || k[2]), m[2])) throw new Error(`${where}: {{${m[1]}|${m[2].slice(0, 50)}}} is not Saheeh International's wording`);
    }
  return { stories, duas, surahNotes };
}

// Writes dist/prophets/* and dist/quran/*; returns the files it wrote (paths inside dist).
export function buildProphets(out, storySlugs, base = root) {
  const { stories, duas, surahNotes } = loadProphets(base);
  const files = [];
  if (!stories.length) return { files, stories };
  fs.mkdirSync(path.join(out, 'prophets'), { recursive: true });
  fs.mkdirSync(path.join(out, 'quran'), { recursive: true });
  const index = stories.map(s => {
    s.chapters.forEach((c, i) => {
      const f = `prophets/${s.id}-${i + 1}.html`;
      // A scene picture opens the chapter when public/pictures/pc-<id>-<n>.webp exists (no people are ever drawn).
      const pic = `pc-${s.id}-${i + 1}.webp`;
      const fig = fs.existsSync(path.join(root, 'public/pictures', pic)) ? `<figure class="art pc-pic"><img src="${EN() ? '../' : ''}pictures/${pic}" alt="${esc(c.title)}" width="1280" height="720" loading="lazy" decoding="async"></figure>\n` : '';
      fs.writeFileSync(path.join(out, f), fig + renderChapter(c));
      files.push(f);
    });
    return {
      id: s.id, kind: s.kind, name: s.name, title: s.title, tagline: s.tagline, order: s.order, era: s.era, people: s.people,
      places: s.places, placeNote: s.placeNote, related: s.related, count: s.mentions != null ? s.mentions : countName(s.forms),
      apps: s.apps, compare: s.compare, sources: s.sources,
      ch: s.chapters.map(c => ({ t: c.title, d: c.teaser, min: c.min })),
      min: s.chapters.reduce((n, c) => n + c.min, 0), verses: s.verses,
    };
  });
  // Which surah story to open from a verse: the app's own stories, first episode of each surah.
  const data = { stories: index, duas, surahNotes, surahNames: EN() ? SURAH_EN.map(x => x && x[0]) : SURAH_AR, surahSlug: storySlugs || {} };
  fs.writeFileSync(path.join(out, 'prophets/index.json'), JSON.stringify(data));
  files.push('prophets/index.json');
  const q = quran();
  for (const s in q) {
    const first = pageOf(+s, 1);
    fs.writeFileSync(path.join(out, `quran/${s}.json`), JSON.stringify({ v: q[s], p: q[s].map((_, i) => pageOf(+s, i + 1) - first), first }));
  }
  return { files, stories };
}

// ---------- command line: check one or more files ----------
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === 'check') {
  let bad = 0;
  const targets = process.argv.slice(3);
  if (!targets.length) { console.error('usage: node scripts/prophets.mjs check content/prophets/<id>.md ...'); process.exit(2); }
  for (const t of targets) {
    try {
      const s = parseProphet(fs.readFileSync(t, 'utf8'), path.basename(t));
      console.log(`OK ${s.id}: ${s.chapters.length} chapters, ${s.words} words, ${s.verses} verse quotes, ${s.apps.length} places in ${s.surahs.length} surahs` + (s.mentions != null ? `, name comes ${s.mentions} times (set by hand)` : s.forms.length ? `, name comes ${countName(s.forms)} times` : ''));
      s.chapters.forEach((c, i) => console.log(`   ${i + 1}. ${c.title} (${c.words} words)`));
      for (const w of s.warnings) console.log(`   WARNING: ${w}`);
      if (s.strays.length) console.log(`   NOTE: quoted but outside every listed place (fine for side verses, add to "appearances" if the story is told there): ${s.strays.join(', ')}`);
    } catch (e) { bad++; console.log(`ERROR ${e.message}`); }
  }
  process.exit(bad ? 1 : 0);
}
