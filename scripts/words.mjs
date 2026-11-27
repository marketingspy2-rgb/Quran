// Builds the data of the "كلمات" section (the Quran word explorer) into dist/words/.
//   index.json    every root and word with its counts, plus the cards of the written entries (loaded when the tab opens)
//   content.json  the written entries in full: roots, near-synonym pairs, theme maps
//   lex.json      the opening sentence of each root's entry in مقاييس اللغة and مفردات الراغب, word for word
//   occ.json      where every word occurs (verse, word position)
//   q.json        the Quran text the verses are shown from
// The counts and the verses in the written entries are never typed by hand: {n:رحم} becomes the root's count,
// {n:رحم/رَحْمَة} one word's count, {s:رحم} the number of surahs, and every example is a verse reference that
// must really contain the word, or the build stops.
import fs from 'node:fs';
import path from 'node:path';
import { checkPiece } from './saheeh.mjs';

const EN = () => process.env.QISAS_LANG === 'en';
const AR = n => EN() ? String(n) : String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// English edition: {{S:A|exact Saheeh words}} becomes a quoted verse (checked against Saheeh International), *x* italics.
function enText(t, where) {
  return t.replace(/\{\{(\d+):(\d+)(?:-(\d+))?\|([^{}]+)\}\}/g, (_, s, a, b, x) => {
    if (!checkPiece(+s, +a, +(b || a), x)) throw new Error(`${where}: {{${s}:${a}|${x.slice(0, 50)}}} is not Saheeh International's wording`);
    return `<b class="wn-q" data-r="${s}:${a}${b ? '-' + b : ''}">\u201C${x}\u201D</b>`;
  }).replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>');
}
const strip = t => t.replace(/[ً-ٰٟـ]/g, '');
export const normAr = t => strip(t).replace(/[أإآٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export { canon };
export function loadWords(root) {
  const rd = f => JSON.parse(fs.readFileSync(path.join(root, 'content/words', f), 'utf8'));
  const quran = rd('quran.json'), corpus = rd('corpus.json'), lexicon = rd('lexicon.json');
  const starts = []; let total = 0;
  quran.ayahs.forEach((a, i) => { starts[i] = total; total += a.length; });
  const flat = quran.ayahs.flat();
  const surahOf = vi => { let s = 113; while (starts[s] > vi) s--; return s; };
  const viOf = ref => {
    const m = /^(\d+):(\d+)$/.exec(ref);
    if (!m || !quran.ayahs[m[1] - 1] || !quran.ayahs[m[1] - 1][m[2] - 1]) throw new Error(`no such verse: ${ref}`);
    return starts[m[1] - 1] + (m[2] - 1);
  };
  const byRoot = new Map(corpus.roots.map((r, i) => [r.r || 'علم:' + r.name, { ...r, i }]));
  return { quran, corpus, lexicon, starts, flat, surahOf, viOf, byRoot, rd };
}

// A word may be typed with its marks in another order than the corpus has them: match on the normalised form,
// and hand back the corpus spelling.
const nf = t => t.normalize('NFC');
function canon(W, rootKey, lems) {
  if (!lems) return null;
  const r = W.byRoot.get(rootKey);
  if (!r) throw new Error(`root not in the corpus: ${rootKey}`);
  return lems.map(l => {
    const e = r.lem.find(x => nf(x.l) === nf(l));
    if (!e) throw new Error(`word ${l} is not under root ${rootKey} (it has: ${r.lem.map(x => x.l).join(' ')})`);
    return e.l;
  });
}

// Where a root (or some of its words) sits in one verse: word positions, or [] when it is not there.
function wordsIn(W, rootKey, vi, lems) {
  lems = canon(W, rootKey, lems);
  const r = W.byRoot.get(rootKey);
  if (!r) throw new Error(`root not in the corpus: ${rootKey}`);
  const out = [];
  for (const l of r.lem) {
    if (lems && !lems.includes(l.l)) continue;
    for (let i = 0; i < l.occ.length; i += 2) if (l.occ[i] === vi) out.push(l.occ[i + 1]);
  }
  return out;
}
function countOf(W, rootKey, lems) {
  const r = W.byRoot.get(rootKey);
  if (!r) throw new Error(`root not in the corpus: ${rootKey}`);
  if (!lems) return r.n;
  lems = canon(W, rootKey, lems);
  let n = 0;
  for (const l of lems) {
    const e = r.lem.find(x => x.l === l);
    if (!e) throw new Error(`word ${l} is not under root ${rootKey} (it has: ${r.lem.map(x => x.l).join(' ')})`);
    n += e.occ.length / 2;
  }
  return n;
}
function surahsOf(W, rootKey, lems) {
  const r = W.byRoot.get(rootKey), set = new Set();
  if (!r) throw new Error(`root not in the corpus: ${rootKey}`);
  lems = canon(W, rootKey, lems);
  for (const l of r.lem) { if (lems && !lems.includes(l.l)) continue; for (let i = 0; i < l.occ.length; i += 2) set.add(W.surahOf(l.occ[i])); }
  return set.size;
}

// {n:root}, {n:root/lemma+lemma}, {s:root} in any written text.
function fill(W, text, where, plain) {
  const t = fillCounts(W, text, where);
  if (!EN()) return t;
  // plain: shown with textContent in the app, so no HTML (quotes and italics become plain text)
  return plain ? t.replace(/\{\{[0-9:\-]+\|([^{}]+)\}\}/g, '\u201C$1\u201D').replace(/\*([^*\s][^*]*?)\*/g, '$1') : enText(t, where);
}
function fillCounts(W, text, where) {
  return text.replace(/\{(n|s):([^}/]+)(?:\/([^}]+))?\}/g, (_, k, r, l) => {
    try { const lems = l ? l.split('+') : null; return AR(k === 'n' ? countOf(W, r, lems) : surahsOf(W, r, lems)); }
    catch (e) { throw new Error(`${where}: ${e.message}`); }
  });
}
const fillAll = (W, o, where) => {
  if (typeof o === 'string') { const t = fill(W, o, where); if (/[{}]/.test(t)) throw new Error(`${where}: stray brace in "${t.slice(0, 60)}"`); return t; }
  if (Array.isArray(o)) return o.map(x => fillAll(W, x, where));
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, fillAll(W, v, where)]));
  return o;
};

// One example verse: the reference, and which words to light up. A long verse is cut to a window around the word.
function example(W, ref, rootKey, lems, where) {
  const vi = W.viOf(ref);
  const at = wordsIn(W, rootKey, vi, lems);
  if (!at.length) throw new Error(`${where}: verse ${ref} has no word from ${rootKey}${lems ? ' (' + lems.join(' ') + ')' : ''}`);
  return [vi, ...at];
}

export function buildWords(root, out) {
  const W = loadWords(root);
  const dir = path.join(out, 'words');
  fs.mkdirSync(dir, { recursive: true });

  // ---------- every root and word ----------
  const roots = [], lem = [], occ = [];
  for (const r of W.corpus.roots) {
    const set = new Set();
    for (const l of r.lem) for (let i = 0; i < l.occ.length; i += 2) set.add(W.surahOf(l.occ[i]));
    const ri = roots.length;
    roots.push([r.r || '', r.n, set.size, r.r ? r.lem[0].l : r.name]);
    for (const l of r.lem) { lem.push([l.l, ri, l.occ.length / 2, l.p, l.f || 0]); occ.push(l.occ); }
  }

  // ---------- written entries ----------
  // Written entries may be spread over several files: roots.json holds the groups, roots-*.json more entries, and so on.
  const all = name => fs.readdirSync(path.join(root, 'content/words')).filter(f => new RegExp(`^${name}(-[a-z0-9]+)?\\.json$`).test(f)).sort().flatMap(f => W.rd(f).entries || []);
  const cRoots = { groups: W.rd('roots.json').groups, entries: all('roots') }, cFuruq = { entries: all('furuq') }, cMaps = { entries: all('maps') };
  const seen = new Set();
  const idOk = (id, where) => { if (!/^[a-z0-9-]{2,30}$/.test(id) || seen.has(id)) throw new Error(`${where}: bad or repeated id "${id}"`); seen.add(id); };

  const outRoots = cRoots.entries.map(e => {
    const where = `roots.json ${e.root}`;
    if (!W.byRoot.has(e.root)) throw new Error(`${where}: not in the corpus`);
    if (seen.has('r:' + e.root)) throw new Error(`${where}: written twice`); seen.add('r:' + e.root);
    for (const k of ['title', 'short', 'hook', 'core']) if (!e[k] || !e[k].length) throw new Error(`${where}: missing ${k}`);
    if (!cRoots.groups.some(g => g.id === e.group)) throw new Error(`${where}: unknown group ${e.group}`);
    const o = fillAll(W, e, where);
    o.senses = (e.senses || []).map((s, i) => {
      if (!s.t || !s.d || !s.ref) throw new Error(`${where}: sense ${i + 1} needs t, d and ref`);
      return { t: fill(W, s.t, where), d: fill(W, s.d, where), ex: example(W, s.ref, s.root || e.root, s.lem, where) };
    });
    return o;
  });

  const outFuruq = cFuruq.entries.map(e => {
    const where = `furuq.json ${e.id}`;
    idOk(e.id, where);
    for (const k of ['title', 'hook', 'body', 'words']) if (!e[k] || !e[k].length) throw new Error(`${where}: missing ${k}`);
    if (e.words.length < 2) throw new Error(`${where}: needs two words or more`);
    const o = fillAll(W, e, where);
    o.words = e.words.map(w => {
      if (!w.w || !w.root || !w.d || !w.ref) throw new Error(`${where}: each word needs w, root, d and ref`);
      return { w: w.w, root: w.root, lem: canon(W, w.root, w.lem), d: fill(W, w.d, where), clue: w.clue ? fill(W, w.clue, where) : '', n: countOf(W, w.root, w.lem), ns: surahsOf(W, w.root, w.lem), ex: example(W, w.ref, w.root, w.lem, where) };
    });
    return o;
  });

  const outMaps = cMaps.entries.map(e => {
    const where = `maps.json ${e.id}`;
    idOk(e.id, where);
    for (const k of ['title', 'hook', 'intro', 'groups']) if (!e[k] || !e[k].length) throw new Error(`${where}: missing ${k}`);
    const o = fillAll(W, e, where);
    o.groups = e.groups.map(g => ({
      t: g.t, d: g.d ? fill(W, g.d, where) : '',
      nodes: g.nodes.map(n => {
        if (!n.w || !n.root || !n.d) throw new Error(`${where}: each word needs w, root and d`);
        const node = { w: n.w, root: n.root, lem: canon(W, n.root, n.lem), d: fill(W, n.d, where, true), n: countOf(W, n.root, n.lem) };
        if (n.ref) node.ex = example(W, n.ref, n.root, n.lem, where);
        return node;
      }),
    }));
    return o;
  });

  // ---------- files ----------
  const index = {
    names: W.quran.names, madani: W.quran.madani, starts: W.starts, roots, lem,
    groups: cRoots.groups,
    cur: outRoots.map(e => ({ root: e.root, title: e.title, short: e.short, hook: e.hook, group: e.group })),
    furuq: outFuruq.map(e => ({ id: e.id, title: e.title, hook: e.hook, words: e.words.map(w => [w.w, w.n]) })),
    maps: outMaps.map(e => ({ id: e.id, title: e.title, hook: e.hook, n: e.groups.reduce((x, g) => x + g.nodes.length, 0) })),
  };
  const files = {
    'index.json': index,
    'content.json': { roots: outRoots, furuq: outFuruq, maps: outMaps },
    'lex.json': W.lexicon,
    'occ.json': occ,
    'q.json': W.quran.ayahs,
  };
  const names = [];
  for (const [name, data] of Object.entries(files)) { fs.writeFileSync(path.join(dir, name), JSON.stringify(data)); names.push('words/' + name); }
  console.log(`  words: ${roots.length} roots, ${lem.length} words, ${outRoots.length} written roots, ${outFuruq.length} pairs, ${outMaps.length} maps`);
  return names;
}
