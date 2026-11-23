// One-off import for the "كلمات" section: turns the open source files into the two compact data files the build reads.
//   content/words/quran.json   the Quran text (Tanzil "simple", pause marks removed), surah names and Makki/Madani
//   content/words/corpus.json  every root, its words (lemmas) and where each one occurs (verse, word position)
// Sources (not kept in the repo, see content/words/SOURCES.md):
//   morph.txt      Quranic Arabic Corpus morphology 0.4, Arabic-script fork (github.com/mustafa0x/quran-morphology)
//   simple.json    Tanzil simple text as published by fawazahmed0/quran-api (editions/ara-quransimple.json)
//   chapters.json  surah names and revelation place (npm quran-json, dist/chapters/index.json)
// Usage: node scripts/words-import.mjs --src /mnt/project-files/words/sources
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const src = path.resolve(arg('--src', '/mnt/project-files/words/sources'));
const outDir = path.join(root, 'content/words');

// ---------- text ----------
const chapters = JSON.parse(fs.readFileSync(path.join(src, 'chapters.json'), 'utf8'));
const simple = JSON.parse(fs.readFileSync(path.join(src, 'simple.json'), 'utf8')).quran;
const ayahs = Array.from({ length: 114 }, () => []);
for (const v of simple) {
  let t = v.text.replace(/[ۖ-ۭ]/g, '').replace(/\s+/g, ' ').trim();
  // Tanzil puts the basmala in front of the first verse of every surah except الفاتحة (where it is verse 1) and التوبة.
  if (v.verse === 1 && v.chapter !== 1 && v.chapter !== 9) {
    const w = t.split(' ');
    if (w[0].replace(/[ً-ْٰ]/g, '') !== 'بسم') throw new Error(`no basmala at ${v.chapter}:1`);
    t = w.slice(4).join(' ');
  }
  ayahs[v.chapter - 1][v.verse - 1] = t;
}
const start = []; // global index of each surah's first verse
let total = 0;
ayahs.forEach((a, i) => { start[i] = total; total += a.length; if (a.length !== chapters[i].total_verses) throw new Error(`surah ${i + 1}: ${a.length} verses`); });
if (total !== 6236) throw new Error('expected 6236 verses, got ' + total);

// ---------- morphology ----------
// One entry per word: its segments joined, plus the root and lemma of its stem.
const words = new Map(); // "s:a" -> [{ form, root, lem, pos, flags }]
for (const line of fs.readFileSync(path.join(src, 'morph.txt'), 'utf8').split('\n')) {
  const p = line.split('\t');
  if (p.length < 4) continue;
  const [s, a, w] = p[0].split(':').map(Number);
  const key = s + ':' + a;
  if (!words.has(key)) words.set(key, []);
  const list = words.get(key);
  const cur = list[w - 1] || (list[w - 1] = { form: '' });
  cur.form += p[1];
  const flags = p[3].split('|');
  const f = Object.fromEntries(flags.filter(x => x.includes(':')).map(x => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)]; }));
  if (flags.includes('PREF') || flags.includes('SUFF') || !f.LEM) continue;
  if (f.ROOT || flags.includes('PN')) Object.assign(cur, { root: f.ROOT || null, lem: f.LEM, pos: p[2], flags, vf: f.VF || null });
}

// ---------- line the two texts up ----------
// The corpus counts words as the Uthmani script writes them (يَٰٓأَيُّهَا is one word); the simple text writes يَا أَيُّهَا as two.
// Each corpus word is matched to one, two or three words of the simple text, whichever keeps the letters closest.
const skel = t => t.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '').replace(/[اأإآٱءؤئ]/g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
function align(u, s) { // u: corpus words, s: simple words -> for each corpus word, the index of the simple word that carries its stem
  const n = u.length, m = s.length;
  if (n === m) return u.map((_, i) => i);
  const INF = 1e9;
  const cost = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(INF));
  const back = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  cost[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) for (let k = 1; k <= 3 && k <= j; k++) {
    if (cost[i - 1][j - k] >= INF) continue;
    const c = cost[i - 1][j - k] + lev(skel(u[i - 1]), skel(s.slice(j - k, j).join(''))) + (k - 1) * 0.01;
    if (c < cost[i][j]) { cost[i][j] = c; back[i][j] = k; }
  }
  if (cost[n][m] >= INF) return null;
  const at = new Array(n);
  for (let i = n, j = m; i > 0; i--) { at[i - 1] = j - 1; j -= back[i][j]; }
  return at;
}

const roots = new Map(); // root -> Map(lemma -> { pos, vf, kinds, occ })
let merged = 0, worst = 0;
for (let si = 0; si < 114; si++) for (let ai = 0; ai < ayahs[si].length; ai++) {
  const list = words.get(`${si + 1}:${ai + 1}`);
  if (!list) throw new Error(`no morphology for ${si + 1}:${ai + 1}`);
  const sw = ayahs[si][ai].split(' ');
  const at = align(list.map(w => w.form), sw);
  if (!at) throw new Error(`cannot line up ${si + 1}:${ai + 1} (${list.length} corpus words, ${sw.length} text words)`);
  if (list.length !== sw.length) merged++;
  list.forEach((w, i) => {
    worst = Math.max(worst, lev(skel(w.form), skel(sw[at[i]])));
    if (!w.lem) return;
    const key = w.root || 'علم:' + w.lem;
    if (!roots.has(key)) roots.set(key, new Map());
    const lm = roots.get(key);
    if (!lm.has(w.lem)) lm.set(w.lem, { pos: w.pos, vf: {}, kinds: {}, occ: [] });
    const e = lm.get(w.lem);
    if (w.vf) e.vf[w.vf] = (e.vf[w.vf] || 0) + 1;
    for (const k of ['PN', 'ACT_PCPL', 'PASS_PCPL', 'VN', 'ADJ']) if (w.flags.includes(k)) e.kinds[k] = (e.kinds[k] || 0) + 1;
    e.occ.push(start[si] + ai, at[i]);
  });
}

const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0];
const out = [];
for (const [r, lm] of roots) {
  const lem = [...lm].map(([l, e]) => {
    const n = e.occ.length / 2, kind = top(e.kinds), vf = top(e.vf);
    const o = { l, p: e.pos === 'V' ? 'V' : kind && kind[1] >= n / 2 ? kind[0] : 'N', occ: e.occ };
    if (vf && vf[1] >= n / 2) o.f = +vf[0];
    return o;
  }).sort((a, b) => b.occ.length - a.occ.length);
  out.push({ r: r.startsWith('علم:') ? null : r, name: r.startsWith('علم:') ? r.slice(4) : undefined, n: lem.reduce((x, l) => x + l.occ.length / 2, 0), lem });
}
out.sort((a, b) => b.n - a.n);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'quran.json'), JSON.stringify({ names: chapters.map(c => c.name), madani: chapters.map(c => c.type === 'medinan' ? 1 : 0), ayahs }));
fs.writeFileSync(path.join(outDir, 'corpus.json'), JSON.stringify({ roots: out }));
const occ = out.reduce((x, r) => x + r.n, 0);
console.log(`${out.filter(r => r.r).length} roots, ${out.filter(r => !r.r).length} names without a root, ${out.reduce((x, r) => x + r.lem.length, 0)} words, ${occ} occurrences`);
console.log(`${merged} verses needed word merging; largest letter difference between a corpus word and its text word: ${worst}`);
