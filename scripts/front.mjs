// The Arabic edition's own front: the mushaf, with everything written opening over its page. Called by scripts/build.mjs once every content file
// is in dist/. It writes
//   front/app.<hash>.js, front/app.<hash>.css   the app itself, with its small index (surahs, pages, sections...) inside
//   front/sec/<id>.json                         a section's light list; front/sec/<id>/<n>.json its entries, ~200 KB each
//   front/rel/jNN.json                          ayah -> everything written about it, a juz a file
//   front/search.json, front/days.json          the search index; one tadabbur day for each day of the year
// Everything else (stories, page explanations, prophets, lata'if, fonts...) is read from the files the app always had, so
// the control panel's text corrections and hidden surahs keep working on them.
// Nothing here writes content: it only arranges what is in content/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as F from './front-labels.mjs';

const readJSON = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const pad2 = n => String(n).padStart(2, '0');
const key = (s, a) => s + ':' + a;

// ---------- the mushaf's pages ----------
// how the layout files are grouped (not the juz printed on the page)
const juzFile = pg => pg <= 21 ? 1 : Math.min(30, Math.floor((pg - 22) / 20) + 2);
// the first page of each juz, as the page footer's hizb table has it (juz 7 starts on 121, juz 11 on 201)
const JUZ_START = [1, 22, 42, 62, 82, 102, 121, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582];
const juzOf = pg => JUZ_START.filter(p => p <= pg).length;
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1];

export function mushafMap(root) {
  const Q = readJSON(path.join(root, 'data/quran-simple.json'));
  const NA = Object.fromEntries(Object.entries(Q).map(([s, v]) => [s, v.length]));
  const dir = path.join(root, 'public/mushaf/l'), lay = {};
  for (const f of fs.readdirSync(dir)) Object.assign(lay, readJSON(path.join(dir, f)));
  // the page each ayah starts on, from the layout the page fonts are drawn from
  const drawn = new Map(), onPage = {};
  for (let pg = 1; pg <= 604; pg++) for (const l of lay[pg].l) for (const r of l.r || []) if (r[0] && !drawn.has(r[0])) { drawn.set(r[0], pg); (onPage[pg] = onPage[pg] || []).push(r[0].split(':').map(Number)); }
  const total = Object.values(NA).reduce((a, b) => a + b, 0);
  if (drawn.size !== total) throw new Error(`mushaf layout: ${drawn.size} ayat drawn, ${total} in the text`);
  const range = readJSON(path.join(root, 'data/mushaf-pages-madinah.json'));
  const ayatOf = ([a, b]) => { const out = []; let [s, x] = a; for (;;) { out.push([s, x]); if (s === b[0] && x === b[1]) return out; if (++x > NA[s]) { s++; x = 1; } } };
  return { Q, NA, drawn, onPage, range, ayatOf };
}

// Verse lines of a page's explanation keyed to the wrong ayah (a refrain keyed to its first place in the surah, «الرحمن
// الرحيم» to the basmala) or not keyed at all («الم»): a line that is, letter for letter, one ayah of this page is keyed to
// that ayah, and a printed ayah number that names another page's ayah is corrected.
const skel = t => t.replace(/<[^>]+>/g, '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[اأإآٱء]/g, '')
  .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\u0621-\u064A]/g, '');
const VSPAN = /<span class="v"((?: data-a="[^"]*")?)>((?:(?!<\/span>)[\s\S])*)<\/span>/g;
const ANUM = /^(\s*<span class="anum" aria-label="آية )([٠-٩]+)(">)([٠-٩]+)(<\/span>)/;
const D = '٠١٢٣٤٥٦٧٨٩', toAr = n => String(n).replace(/\d/g, c => D[c]), fromAr = t => +[...t].map(c => D.indexOf(c)).join('');
// a refrain that stands twice on the page of its first place (55:13 and 55:16): the second line is the later ayah, not the
// first again. Pages 580 (77:15, 77:19) and 589 (84:2, 84:5) have the same fault and still wait for their new text.
const TWICE = new Set([531]);
// a line that only ends like another ayah, so the letters alone cannot tell: page -> [as keyed, as it should be]
const BY_HAND = { 534: ['data-a="55:56:3:56:8"', 'data-a="55:74:0:74:5"'] };
export function pageRekeyer(map) {
  const SK = new Map(); for (const s in map.Q) map.Q[s].forEach((v, i) => SK.set(key(s, i + 1), skel(v)));
  const n = { pages: 0, keyed: 0, numbers: 0 };
  const rekey = (pg, h) => {
    const cands = [...new Map(map.onPage[pg].concat(map.ayatOf(map.range[pg])).map(k => [key(...k), k])).values()].sort(cmp);
    const has = (s, a) => cands.some(c => c[0] === s && c[1] === a);
    let out = '', pos = 0, last = null;
    for (const m of h.matchAll(VSPAN)) {
      const [whole, attr, txt] = m, end = m.index + whole.length, an = ANUM.exec(h.slice(end, end + 120)), pn = an ? fromAr(an[2]) : 0, sk = skel(txt);
      const nums = attr ? attr.match(/\d+/g).map(Number) : null, cur = nums && [nums[0], nums[1], nums.length > 3 ? nums[3] : nums[1]];
      let k = null, span = whole;
      if (sk) {
        const hits = cands.filter(c => SK.get(key(...c)) === sk), byN = hits.filter(c => c[1] === pn);
        // the ayah number printed after the line names which of two identical ayat it is
        if (byN.length === 1) k = byN[0];
        else if (cur && cur[1] === cur[2] && has(cur[0], cur[1]) && SK.get(key(cur[0], cur[1])) === sk) k = TWICE.has(pg) && last && cmp(cur, last) < 0 && hits.find(x => cmp(x, last) > 0) || null;
        else if (hits.length) k = hits.find(x => !last || cmp(x, last) > 0) || hits[0];
      }
      if (k && (!cur || cur[0] !== k[0] || cur[1] !== k[1] || cur[2] !== k[1])) {
        const words = map.Q[k[0]][k[1] - 1].split(/\s+/).filter(w => /[\u0621-\u064A]/.test(w)).length;
        span = `<span class="v" data-a="${k[0]}:${k[1]}:0:${k[1]}:${words - 1}">${txt}</span>`; n.keyed++;
      }
      const at = k || (cur ? [cur[0], cur[2]] : null); if (at) last = at;
      out += h.slice(pos, m.index) + span; pos = end;
      if (an && at && pn !== at[1] && has(at[0], at[1]) && !has(at[0], pn)) { out += an[1] + toAr(at[1]) + an[3] + toAr(at[1]) + an[5]; pos += an[0].length; n.numbers++; }
    }
    out += h.slice(pos);
    if (BY_HAND[pg]) { const [a, b] = BY_HAND[pg]; if (!out.includes(a)) throw new Error(`page ${pg}: ${a} is no longer in the explanation; look at BY_HAND in scripts/front.mjs`); out = out.replace(a, b); }
    if (out !== h) n.pages++;
    return out;
  };
  return { rekey, count: n };
}

// ---------- the data ----------
const CHUNK = 200000;
// other words a reader may use for a section, for the search
const SYN = { duas: 'دعاء أدعية دعوات', mawqif: 'موقف ضيق حزن هم', asma: 'أسماء الله الحسنى اسم صفات', wuud: 'وعد وعود', shubuhat: 'شبهة شبهات رد ردود',
  mathal: 'مثل أمثال الأمثال', limadha: 'لماذا ليش سؤال', khutuwat: 'الشيطان وسوسة', akhira: 'الجنة النار القيامة الآخرة', fadl: 'فضل أجر ثواب', asbab: 'سبب نزول',
  tadabbur: 'تدبر تأمل', stories: 'قصة قصص السور', prophets: 'نبي أنبياء رسل', lataif: 'لطيفة لطائف', wonders: 'إعجاز عجائب بلاغة', khatma: 'ختم ختمة',
  sira: 'السيرة النبوية الرسول', words: 'كلمة كلمات جذر معنى معجم' };
// sections that speak of a whole surah or a method, and rarely of the ayah itself, weigh less beside an ayah
const GENERAL = { makki: -1.5, manahij: -1.5, naskh: -1, huruf: -1, asma: -.5, sawa: -.5, fadail: -.5 };
const spec = w => w === 1 ? 1.5 : w <= 3 ? 1 : w <= 7 ? .5 : w <= 20 ? 0 : -1;
const tnorm = t => String(t || '').replace(/[\u064B-\u0652\u0670\s«»"'.,،:؛!؟()-]/g, '');
const SLUGISH = /^[a-z0-9-]+$/;

// d: { root, out, map, stories, pages, start, tadabbur, wonders, lataif, hub, site, gloss, covers, films, live }
export function buildFront(d) {
  const { root, out, map } = d, { Q, NA, drawn, onPage, range } = map;
  const files = [];
  const write = (f, obj) => { const p = path.join(out, 'front', f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof obj === 'string' ? obj : JSON.stringify(obj)); files.push('front/' + f); };
  const has = new Set(d.covers);
  const surahInfo = Object.fromEntries(readJSON(path.join(root, 'data/surah-meta.json')).map(m => [m.s, m]));
  const NAMES = readJSON(path.join(out, 'extra/limadha.json')).names;
  const surahs = NAMES.map((name, i) => ({ n: i + 1, name, ayat: NA[i + 1], mk: surahInfo[i + 1].meccan ? 1 : 0, order: surahInfo[i + 1].order, pg: d.start[i] }));
  // from/to: the ayat the page's explanation covers; a/b: the ayat drawn on it
  const pages = d.pages.map(p => { const ks = onPage[p.pg].slice().sort(cmp); return { pg: p.pg, slug: p.slug, num: p.num, name: p.name, juz: juzOf(p.pg), also: p.also || [], from: range[p.pg][0], to: range[p.pg][1], a: ks[0], b: ks[ks.length - 1] }; });

  // sections: a light list each, the entries in chunks
  const SEC = {}, inv = {};
  for (const f of fs.readdirSync(path.join(out, 'extra')).sort()) {
    const id = f.replace(/\.json$/, ''); if (/-(jard|ayat|t\d+)$/.test(id)) continue;
    const x = readJSON(path.join(out, 'extra', f)); if (!x || !Array.isArray(x.items) || !x.items.length) continue;
    const groups = (x.groups || []).map(g => [g[0], F.groupTitle(id, g[0], g[1]), ...g.slice(2)]);
    // المفسرون: one ayah, and how each commentary explains it (the section's own examples), as entries of a group of their own
    if (Array.isArray(x.lens) && x.lens.length) {
      groups.push(['lens', 'آية واحدة، وتفاسير كثيرة']);
      x.items = x.items.concat(x.lens.map(l => ({ id: `lens-${l.s}-${l.a}`, g: 'lens', t: `كيف شرح المفسرون «${l.q}»`, h: l.note, v: [{ s: l.s, a: l.a, q: l.q }], b: '', lens: l.items.map(({ n, q, say }) => ({ n, q, say })) })));
    }
    SEC[id] = { groups, items: x.items };
    // the words behind the short codes an entry carries (how sure a point is, a trait's name, a place's name...)
    const lb = labels(x);
    const chunks = [[]]; let size = 0;
    for (const it of x.items) { const n = Buffer.byteLength(JSON.stringify(it)); if (size && size + n > CHUNK) { chunks.push([]); size = 0; } chunks[chunks.length - 1].push(it); size += n; }
    const list = [];
    chunks.forEach((ch, c) => { write(`sec/${id}/${c}.json`, ch); for (const it of ch) list.push(lightItem(it, c)); });
    const jard = ['jard', 'ayat'].find(k => fs.existsSync(path.join(out, 'extra', `${id}-${k}.json`)));
    write(`sec/${id}.json`, { groups, items: list, ...(lb ? { lb } : {}), ...(jard ? { all: jard } : {}) });
    SEC[id].list = list;
    if (jard) inv[id] = jard;
  }

  const days = [];
  for (const j of d.tadabbur.journeys) j.days.forEach((x, i) => days.push([j.id, i, x.t, x.u, String(x.a), Q[x.u][parseInt(x.a, 10) - 1]]));
  write('days.json', days);

  // what goes with a prophet's story: its sources, every place the Quran tells it and what each telling is after, the same
  // scene in two wordings, where it happened, the stories tied to it
  const PRO = readJSON(path.join(out, 'prophets/index.json')), proAt = {};
  const PLACE = Object.fromEntries([...fs.readFileSync(path.join(root, 'src/prophets.js'), 'utf8').matchAll(/^  ([a-z]+):\s*\{ n: '([^']+)'.*?note: '([^']+)'/gm)].map(m => [m[1], [m[2], m[3]]]));
  let pc = 0, pack = {}, psz = 0;
  const flush = () => { if (psz) write(`pro/${pc++}.json`, pack); pack = {}; psz = 0; };
  for (const s of PRO.stories) {
    const o = { src: s.sources || [], apps: (s.apps || []).map(a => [a.s, a.b != null && a.b !== a.a ? `${a.a}-${a.b}` : String(a.a), a.w, a.angle || '']), cmp: (s.compare || []).map(c => ({ t: c.title, m: c.note, v: c.items.map(i => [i.r, i.text]) })), pl: (s.places || []).map(p => PLACE[p]).filter(Boolean), pn: s.placeNote || '', rel: (s.related || []).map(r => [r.id, r.why]) };
    const n = Buffer.byteLength(JSON.stringify(o)); if (psz && psz + n > 90000) flush();
    pack[s.id] = o; proAt[s.id] = pc; psz += n;
  }
  flush();
  write('pro/duas.json', PRO.duas); write('pro/surahs.json', PRO.surahNotes || {});

  // which part of a prophet's story quotes which ayah
  const pro = PRO.stories.map(s => {
    const quoted = new Map(), named = new Map(); let n = 0;
    for (;;) {
      const f = path.join(out, 'prophets', `${s.id}-${n + 1}.html`); if (!fs.existsSync(f)) break; n++;
      const h = fs.readFileSync(f, 'utf8');
      const put = (m, t) => { for (const [, su, a, b] of t.matchAll(/data-r="(\d+):(\d+)(?:-(\d+))?"/g)) for (let x = +a; x <= +(b || a); x++) if (!m.has(key(su, x))) m.set(key(su, x), n); };
      for (const [, p] of h.matchAll(/<p class="ayah">([\s\S]*?)<\/p>/g)) put(quoted, p);
      put(named, h);
    }
    return { quoted, named, o: { id: s.id, name: s.name, title: s.title, tagline: s.tagline, order: s.order + (s.kind === 'prophet' ? 0 : 100), parts: n || 1, c: proAt[s.id], apps: (s.apps || []).map(a => [a.s, a.a, a.b == null ? a.a : a.b, a.w]) } };
  });

  // ---------- ayah -> what is written about it ----------
  // How closely an item speaks of this ayah: lata'if, tadabbur days and wonders are written about one ayah; an entry counts
  // more when the ayah is in its first verse block and that block is short; a prophet's story when a part of it quotes it.
  const REL = new Map();
  const rng = (s, a) => { const m = /^(\d+)(?:-(\d+))?$/.exec(String(a)); if (!m) return []; const o = []; for (let x = +m[1]; x <= Math.min(+(m[2] || m[1]), NA[s] || 0); x++) o.push(key(s, x)); return o; };
  const rel = (k, ...row) => { if (!REL.has(k)) REL.set(k, []); REL.get(k).push(row); };
  for (const id of Object.keys(SEC)) {
    if (['names', 'gharib', 'khatma'].includes(id)) continue;
    for (const it of SEC[id].items) (Array.isArray(it.v) ? it.v : []).forEach((v, i) => {
      if (!v || typeof v !== 'object' || v.s == null || v.a == null) return;
      const ks = rng(v.s, v.a); for (const k of ks) rel(k, (i ? 1.5 : 3) + spec(ks.length) + (GENERAL[id] || 0), 'e', id + '/' + it.id, it.t || '', id);
    });
  }
  const LI = readJSON(path.join(out, 'lataif/index.json'));
  for (const r of LI) { const ks = rng(r[1], r[2]); for (const k of ks) rel(k, 4.5 + spec(ks.length), 'l', r[0], r[5], 'lataif'); }
  for (const j of d.tadabbur.journeys) j.days.forEach((x, i) => { const ks = rng(x.u, x.a); for (const k of ks) rel(k, 4 + spec(ks.length), 't', j.id + '/' + i, x.t, 'tadabbur'); });
  for (const { o, quoted, named } of pro) for (const [su, a, b, w] of o.apps) {
    if (w === 'mention') continue;
    for (const k of rng(su, `${a}-${b}`)) { const part = quoted.get(k) || named.get(k); if (part) rel(k, w === 'main' ? 3 : 2, 'p', `${o.id}/${part}`, o.title, 'prophets'); else rel(k, .5, 'p', o.id, o.title, 'prophets'); }
  }
  const won = readJSON(path.join(out, 'wonders.json')).items, wTitle = Object.fromEntries(d.wonders.items.map(w => [w.id, w.title]));
  for (const id of Object.keys(won)) (won[id].v || []).forEach((v, i) => { if (v.s == null) return; const ks = rng(v.s, `${v.a}-${v.b == null ? v.a : v.b}`); for (const k of ks) rel(k, (i ? 2 : 3.5) + spec(ks.length) * .5, 'w', id, wTitle[id] || id, 'wonders'); });
  // what a page's explanation tells in full already (content/absorbed.tsv: the page, then the item: lataif/<id>,
  // extra/<section>/<id>, wonders/<id>, tadabbur/<journey>/<day>, prophets/<id>/<part>) weighs 0 beside the ayat that page
  // explains: it is not offered again under them, and it stays in its topic, in its surah and in the search
  const gone = new Set(), AB = path.join(root, 'content/absorbed.tsv');
  if (fs.existsSync(AB)) fs.readFileSync(AB, 'utf8').split('\n').forEach((line, i) => {
    const [pg, item] = line.trim().split(/\s+/); if (!/^\d/.test(pg)) return;
    if (!range[pg] || !item) throw new Error(`absorbed.tsv, line ${i + 1}: ${line}`);
    for (const [s, x] of map.ayatOf(range[pg])) gone.add(key(s, x) + '|' + item.replace(/^extra\//, ''));
  });
  const nameOf = (kind, id) => kind === 'e' ? id : kind === 'l' ? 'lataif/' + id : kind === 'w' ? 'wonders/' + id : kind === 'p' ? 'prophets/' + id : 'tadabbur/' + id.replace(/\d+$/, n => +n + 1);
  const hit = new Set(), byJuz = {};
  for (const [k, L] of REL) {
    const seen = new Set(), titles = new Set(), o = [];
    for (const [sc, kind, id, t, sec] of L.slice().sort((x, y) => y[0] - x[0])) {
      const u = kind + '|' + (kind === 'p' ? id.split('/')[0] : id); if (seen.has(u) || titles.has(tnorm(t))) continue;
      seen.add(u); titles.add(tnorm(t)); o.push([gone.has(k + '|' + nameOf(kind, id)) && hit.add(nameOf(kind, id)) ? 0 : Math.max(1, Math.round(sc * 2)), kind, id, t, sec]);
    }
    (byJuz[juzFile(drawn.get(k))] = byJuz[juzFile(drawn.get(k))] || {})[k] = o;
  }
  for (const n of new Set([...gone].map(x => x.split('|')[1]))) if (!hit.has(n)) console.warn(`absorbed.tsv: ${n} is under no ayah of its page`);
  for (const j of Object.keys(byJuz)) write(`rel/j${pad2(j)}.json`, byJuz[j]);

  // ---------- the topics' registry ----------
  const img = k => has.has(k) ? 'covers/' + k : null;
  const core = [['stories', 'قصص السور', 'covers/18'], ['prophets', 'قصص الأنبياء'], ['tadabbur', 'تدبّر يومي'], ['lataif', 'لطائف القرآن'], ['wonders', 'عجائب القرآن'], ['words', 'كلمات القرآن'], ['kids', 'ركن الصغار'], ['teacher', 'وضع المعلم']]
    .map(([id, t, i]) => ({ id, t, s: F.CORE_S[id] || '', img: i || img('sec-' + id) }));
  const secs = d.hub.map(x => ({ id: x.id, t: (F.SEC[x.id] || [])[0] || x.t, s: (F.SEC[x.id] || [])[1] || x.s, kind: x.id === 'ulum' ? 'hub' : 'sec', ...(x.ulum ? { ulum: 1 } : {}), img: img('sec-' + x.id) || img(String(x.art)) }));

  // ---------- search: the app's own index, plus the sections, their groups and the journeys ----------
  const search = readJSON(path.join(out, 'search.json')), gt = new Map();
  for (const id of Object.keys(SEC)) for (const it of SEC[id].items) { const g = SEC[id].groups.find(g => g[0] === it.g); if (g) gt.set(id + '/' + it.id, g[1]); }
  for (const r of search) {
    const m = /^#([a-z]+)\/e\/([a-z0-9-]+)$/.exec(r[2]); if (!m) continue;
    const more = [gt.get(m[1] + '/' + m[2]), SYN[m[1]]].filter(Boolean).join(' ');
    if (more) r[4] = ((r[4] || '') + ' ' + more).trim();
  }
  for (const x of core.concat(secs.filter(s => s.kind === 'sec'))) search.push([x.t, x.s, '#sec-' + x.id, 'sec', SYN[x.id] || '']);
  for (const id of Object.keys(SEC)) {
    if (id === 'names') continue;
    const title = (secs.find(s => s.id === id) || {}).t || id;
    for (const g of SEC[id].groups) if (SLUGISH.test(g[0]) && SEC[id].items.some(it => it.g === g[0])) search.push([g[1], title, `#sec-${id}--${g[0]}`, 'grp', (title + ' ' + (SYN[id] || '')).trim()]);
  }
  // كلمات القرآن: the roots written about, the pairs of close words, the themes
  const wi = readJSON(path.join(out, 'words/index.json')), wt = (secs.find(s => s.id === 'words') || {}).t || 'كلمات القرآن';
  for (const [k, l] of [['r', wi.cur], ['f', wi.furuq], ['m', wi.maps]]) for (const x of l) search.push([x.title, x.hook, `#words/${k}/${x.root || x.id}`, 'words', [x.root, x.short, SYN.words, wt].filter(Boolean).join(' ')]);
  const journeys = d.tadabbur.journeys.map(j => { const [tag, about] = F.JOURNEY[j.id] || []; return { id: j.id, name: j.name, tag: tag || j.tag, about: about || j.about, days: j.days.map(x => [x.t, x.u, x.a]) }; });
  for (const j of journeys) search.push([j.name, j.about || '', '#j--' + j.id, 'journey', 'رحلة تدبر ' + (j.tag || '')]);
  write('search.json', search);

  // what a section shows before its list is loaded: its first entries
  const peek = Object.fromEntries(secs.filter(s => SEC[s.id]).map(s => [s.id, SEC[s.id].items.slice(0, 4).map(i => [`e-${s.id}--${i.id}`, i.t || (i.w ? `«${i.w}»` : String(i.id))])]));
  peek.lataif = LI.slice(0, 4).map(r => ['l--' + r[0], r[5]]);
  const site = { ...d.site, pages: d.site.pages.map(p => ({ ...p, s: F.SITE_S[p.id] || p.s })) };

  const meta = {
    surahs, pages, juzStart: JUZ_START, stories: d.stories.map(({ slug, title, name, sub, num, ep, min, audio }) => ({ slug, title, name, sub, num, ep, min, ...(audio ? { audio: 1 } : {}) })),
    core, secs, lataifTypes: d.lataif.types, journeys,
    wonderCats: d.wonders.cats.map(c => ({ id: c.id, name: c.name, short: F.WONDER_SHORT[c.id] || c.short })),
    wonders: d.wonders.items.map(w => [w.id, w.cat, w.title, w.hook || '', w.level || '']), wonderLv: d.wonders.levels || {},
    prophets: pro.map(p => p.o), covers: d.covers, names: Object.fromEntries(SEC.names.items.map(i => [i.id, [i.t, i.h]])), site, peek, gloss: d.gloss, films: d.films, all: inv,
  };

  // ---------- the app's own files ----------
  const src = f => fs.readFileSync(path.join(root, 'src/front', f), 'utf8');
  const css = ['app.css', 'mushaf.css', 'more.css'].map(src).join('\n');
  const js = `'use strict';\nconst META = ${JSON.stringify(meta).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')};\n` + fs.readFileSync(path.join(root, 'src/count.js'), 'utf8') + '\n' + ['core.js', 'mushaf.js', 'share.js', 'lib.js', 'more.js'].map(src).join('\n');
  const hash = t => crypto.createHash('sha256').update(t).digest('hex').slice(0, 10);
  const jsName = `front/app.${hash(js)}.js`, cssName = `front/app.${hash(css)}.css`;
  fs.writeFileSync(path.join(out, jsName), js); fs.writeFileSync(path.join(out, cssName), css);
  for (const f of ['amiri-quran.woff2', 'LICENSE-AmiriQuran-OFL.txt']) fs.copyFileSync(path.join(root, 'src/front', f), path.join(out, 'front', f));
  const shell = src('index.html').replace('__CSS__', '/' + cssName).replace('__JS__', '/' + jsName).replace('__THEME__', () => src('theme.js').trim()).replace('/*LIVE*/["en"]', JSON.stringify(d.live));
  return { shell, files, jsName, cssName, kb: { js: Math.round(Buffer.byteLength(js) / 1024), meta: Math.round(Buffer.byteLength(JSON.stringify(meta)) / 1024), css: Math.round(css.length / 1024) } };
}

// a section's own words for the codes its entries carry
function labels(x) {
  const o = {};
  if (x.daraja) o.daraja = x.daraja;
  if (x.gn) o.grade = x.gn;
  if (x.who && !Array.isArray(x.who) && x.items.some(i => Array.isArray(i.who))) o.who = x.who;
  if (x.traits) { o.trait = x.traits; if (x.kinds) o.kind = x.kinds; }
  if (x.tags) o.tag = x.tags;
  if (x.places) o.place = Object.fromEntries(Object.entries(x.places).map(([k, p]) => [k, p.t]));
  return Object.keys(o).length ? o : null;
}
function lightItem(it, c) {
  const o = {};
  for (const k of ['id', 'g', 't', 'h', 'w', 's', 'a']) if (typeof it[k] === 'string' || Number.isInteger(it[k])) o[k] = it[k];
  const v = (Array.isArray(it.v) ? it.v : []).find(v => v && typeof v === 'object' && v.s != null && v.a != null);
  if (v) o.v = [{ s: v.s, a: v.a }];
  o.c = c;
  return o;
}
