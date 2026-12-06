// «ركن الصغار»: the surah stories rewritten for children of 7 to 9, one file per surah (or per memorising part) in content/kids.
// The writing guide is in the project files (kids-stories/guide.md). A file is:
//   > مسودة ...
//   ```json { s, a, part, parts, title, idea, hue, keys, ask, mission, dinner, parents, sources, sensitive } ```
//   the story: paragraphs, a line [[105:1]] for each verse card (in order, every verse of the part), and
//   "?? a question for the child || its answer".
// Verses are never typed: the card text comes from data/quran-simple.json. A verse's key word ("w") must be in its text.
// Prophets' stories for children (files p01-adam-1.md ...) use { p, name, part, parts, title, ... } instead of { s, a }:
//   their cards [[2:30]] may come from any surah, in the story's order, and each card's key is keyed "2:30".
//   Only the verses the story needs get a card (not a whole passage).
// Themed shelves use the same shape with { g, name, ... } instead of { p }: "g": "daily" (آيات كل يوم: آية الكرسي,
//   خواتيم البقرة, the child memorises them) or "g": "qisas" (حكايات من القرآن: لقمان, أصحاب الكهف ...). Files d01-*.md, q01-*.md.
// Check one file without building:  node scripts/kids.mjs check content/kids/105-al-fil.md
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { esc, SURAH_NAMES as SURAH_AR, SURAH_EN } from './story.mjs';
import { quran as quranAr, fold as foldAr } from './prophets.mjs';
import { saheeh } from './saheeh.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The English edition (QISAS_LANG=en) reads content-en/kids: the same files with English prose. A card then shows the
// Saheeh International meaning of the verse (the recitation stays Arabic), and its key word "w" must be in that meaning.
const EN = () => process.env.QISAS_LANG === 'en';
const DIR = () => EN() ? 'content-en/kids' : 'content/kids';
const quran = () => EN() ? saheeh() : quranAr();
const fold = w => EN() ? w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']+/g, '') : foldAr(w);
const SURAH_NAMES = new Proxy(SURAH_AR, { get: (t, k) => EN() && /^\d+$/.test(String(k)) && SURAH_EN[+k] ? SURAH_EN[+k][0] : t[k] });
// Prose must be in the edition's own script: no Latin letters in Arabic, no Arabic letters in English.
const wrongScript = t => EN() ? /[\u0600-\u06FF]/.test(t) : /[A-Za-z]/.test(t);
// Reading order: الفاتحة, then Juz Amma from الناس up to النبأ, then anything else in mushaf order.
const rank = s => (s === 1 ? 0 : s >= 78 ? 115 - s : 200 + s);
// The shelves on the home, in this order: the surahs, آيات كل يوم, the prophets, حكايات من القرآن.
export const GROUPS = { daily: 'آيات كل يوم', qisas: 'حكايات من القرآن' };
const shelf = k => (k.p != null ? 2 : k.g === 'daily' ? 1 : k.g ? 3 : 0);
// No faces, people or hands among the key-word pictures.
const PEOPLE = /[\u{1F466}-\u{1F487}\u{1F574}-\u{1F575}\u{1F57A}\u{1F590}\u{1F595}\u{1F596}\u{1F600}-\u{1F64F}\u{1F645}-\u{1F64F}\u{1F6B4}-\u{1F6B6}\u{1F918}-\u{1F91F}\u{1F926}\u{1F930}-\u{1F93E}\u{1F9D1}-\u{1F9DF}\u{1F44A}-\u{1F450}\u{270A}-\u{270D}\u{261D}\u{1F446}-\u{1F449}\u{1F44D}\u{1F44E}\u{1F64C}\u{1F64F}\u{1F932}\u{1FAF0}-\u{1FAF8}]/u;

// Where the stop marks (ۖ ۗ ۚ ...) fall in a verse: the number of words before each one. The app's text has them
// cleaned out, so the card carries them to cut a long verse into pieces («رتّب أجزاء الآية», آية الكرسي).
let RAW = null;
function stops(s, n, text) {
  // English edition: the Saheeh meaning has no stop marks, so a long verse is cut after each sentence (. ; ? !).
  if (EN()) {
    const w = text.split(' '), out = [];
    w.forEach((x, i) => { if (i && i < w.length - 1 && /[.;?!]["'”’)\]]*$/.test(x)) out.push(i + 1); });
    return out;
  }
  RAW ||= JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  const out = [];
  let w = 0;
  for (const t of String((RAW[s] || [])[n - 1] || '').split(/\s+/).filter(Boolean)) {
    if (/^[\u06D6-\u06DC]+$/.test(t)) { if (w) out.push(w); } else w++;
  }
  return !EN() && w === text.split(' ').length ? out : [];
}

const inline0 = t => esc(t)
  .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
  .replace(/«([^»]+)»/g, '<q>$1</q>');
// English prose also marks a transliterated Arabic word with *single stars*: it becomes <em>.
const inline = t => EN() ? inline0(t).replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>') : inline0(t);
// English edition: a card also carries the verse's Arabic text ("ar"), shown small above the meaning. A key marked
// "soft" (a meaning too heavy for a child reading alone) gets soft: 1: the card shows the Arabic and asks the parent to
// read the meaning together, and the guessing game leaves it out.
const withAr = (c, s, n, key) => EN() ? { ...c, ar: quranAr()[s][n - 1], ...(key && key.soft ? { soft: 1 } : {}) } : c;
// English edition: its folder has no audio/, it shares the Arabic edition's recitations one level up.
const AUDIO = () => EN() ? '../audio/kids/' : 'audio/kids/';

export function parseKids(md, file) {
  const err = m => { throw new Error(`${file}: ${m}`); };
  const m = md.match(/```json\s*\n([\s\S]*?)\n```/);
  if (!m) err('no ```json block');
  let meta;
  try { meta = JSON.parse(m[1]); } catch (e) { err(`bad json: ${e.message}`); }
  if (meta.p != null || meta.g != null) return parseProphet(md, file, meta, m, err);
  for (const k of ['s', 'a', 'title', 'idea', 'keys', 'ask', 'mission', 'dinner', 'sources']) if (meta[k] == null) err(`json needs "${k}"`);
  const q = quran()[meta.s];
  if (!q) err(`no surah ${meta.s}`);
  const [a, to = a] = String(meta.a).split('-').map(Number);
  if (!(a >= 1 && to >= a && to <= q.length)) err(`"a": "${meta.a}" is outside ${SURAH_NAMES[meta.s]} (${q.length} verses)`);
  const part = meta.part || 1, parts = meta.parts || 1;
  if (part > parts) err('part is bigger than parts');
  if (!Array.isArray(meta.sources) || !meta.sources.length) err('"sources" must list at least one source');
  if (typeof meta.hue !== 'number') meta.hue = 200;

  const body = md.slice(m.index + m[0].length).trim();
  const blocks = [], seen = [];
  let words = 0;
  for (const chunk of body.split(/\n\s*\n/)) {
    const t = chunk.trim();
    if (!t) continue;
    const v = t.match(/^\[\[(\d+):(\d+)\]\]$/);
    if (v) {
      const s = +v[1], n = +v[2];
      if (s !== meta.s) err(`card [[${s}:${n}]] is not from surah ${meta.s}`);
      if (n < a || n > to) err(`card [[${s}:${n}]] is outside this part (${meta.a})`);
      if (seen.includes(n)) err(`card [[${s}:${n}]] appears twice`);
      if (seen.length && n < seen[seen.length - 1]) err(`card [[${s}:${n}]] is out of order`);
      seen.push(n);
      const key = meta.keys[n] || meta.keys[String(n)];
      if (!key || !key.w) err(`verse ${n} needs a key word in "keys"`);
      const text = q[n - 1];
      const tw = text.split(' '), fw = tw.map(fold), want = EN() ? key.w.split(' ').map(fold).filter(Boolean) : fold(key.w).split(' ');
      let at = -1;
      for (let i = 0; i + want.length <= fw.length && at < 0; i++) if (want.every((w, k) => fw[i + k] === w)) at = i;
      if (at < 0) err(`key word "${key.w}" is not in verse ${n}: ${fold(text)}`);
      if (key.i && PEOPLE.test(key.i)) err(`verse ${n}: the picture ${key.i} shows a person, a face or a hand`);
      if (!key.move || key.move.length < 6) err(`verse ${n} needs a "move" (a hand movement)`);
      blocks.push(withAr({ t: 'v', n, text, k: [at, want.length], i: key.i || '', move: key.move, st: stops(meta.s, n, text) }, meta.s, n, key));
      continue;
    }
    if (/\[\[/.test(t)) err(`a verse card must be alone on its line: ${t.slice(0, 60)}`);
    if (t.startsWith('?? ')) {
      const [qq, ans] = t.slice(3).split('||').map(x => x.trim());
      if (!qq || !ans) err(`a question needs "?? question || answer": ${t.slice(0, 60)}`);
      words += (qq + ' ' + ans).split(/\s+/).length;
      blocks.push({ t: 'q', q: inline(qq), ans: inline(ans) });
      continue;
    }
    if (/^#|^- |^\d+\. /.test(t)) err(`only paragraphs, cards and ?? questions in a kids story: ${t.slice(0, 60)}`);
    if (wrongScript(t)) err(`${EN() ? 'Arabic' : 'Latin'} letters in the story: ${t.slice(0, 60)}`);
    words += t.split(/\s+/).length;
    blocks.push({ t: 'p', h: inline(t.replace(/\n/g, ' ')) });
  }
  const missing = [];
  for (let n = a; n <= to; n++) if (!seen.includes(n)) missing.push(n);
  if (missing.length) err(`verses with no card: ${missing.join(', ')}`);
  if (!blocks.length || blocks[0].t === 'v') err('the story must open with the child (a paragraph), not with a verse');
  const slug = path.basename(file, '.md');
  return {
    slug, s: meta.s, name: SURAH_NAMES[meta.s], a, b: to, part, parts, title: meta.title, idea: meta.idea, hue: meta.hue,
    ask: meta.ask, mission: meta.mission, dinner: meta.dinner, parents: meta.parents || '', sources: meta.sources,
    sensitive: meta.sensitive || [], words, blocks,
  };
}

// One verse card: its text from the mushaf, the key word found in it, the picture and the move.
function verseCard(s, n, key, err) {
  const text = (quran()[s] || [])[n - 1];
  if (!text) err(`no verse ${s}:${n}`);
  if (!key || !key.w) err(`verse ${s}:${n} needs a key word in "keys"`);
  const tw = text.split(' '), fw = tw.map(fold), want = EN() ? key.w.split(' ').map(fold).filter(Boolean) : fold(key.w).split(' ');
  let at = -1;
  for (let i = 0; i + want.length <= fw.length && at < 0; i++) if (want.every((w, k) => fw[i + k] === w)) at = i;
  if (at < 0) err(`key word "${key.w}" is not in verse ${s}:${n}: ${fold(text)}`);
  if (key.i && PEOPLE.test(key.i)) err(`verse ${s}:${n}: the picture ${key.i} shows a person, a face or a hand`);
  if (!key.move || key.move.length < 6) err(`verse ${s}:${n} needs a "move" (a hand movement)`);
  return withAr({ t: 'v', s, n, sn: EN() ? `Surah ${SURAH_NAMES[s]}` : `سورة ${SURAH_NAMES[s]}`, text, k: [at, want.length], i: key.i || '', move: key.move, st: stops(s, n, text) }, s, n, key);
}

function parseProphet(md, file, meta, m, err) {
  if (meta.g != null && !GROUPS[meta.g]) err(`"g" must be one of: ${Object.keys(GROUPS).join(', ')}`);
  if (meta.g != null && meta.p != null) err('a story has "p" (a prophet) or "g" (a shelf), not both');
  for (const k of [meta.g != null ? 'g' : 'p', 'name', 'title', 'idea', 'keys', 'ask', 'mission', 'dinner', 'sources']) if (meta[k] == null) err(`json needs "${k}"`);
  const part = meta.part || 1, parts = meta.parts || 1;
  if (part > parts) err('part is bigger than parts');
  if (!Array.isArray(meta.sources) || !meta.sources.length) err('"sources" must list at least one source');
  if (typeof meta.hue !== 'number') meta.hue = 200;
  const body = md.slice(m.index + m[0].length).trim();
  const blocks = [], seen = new Set();
  let words = 0;
  for (const chunk of body.split(/\n\s*\n/)) {
    const t = chunk.trim();
    if (!t) continue;
    const v = t.match(/^\[\[(\d+):(\d+)\]\]$/);
    if (v) {
      const s = +v[1], n = +v[2], id = `${s}:${n}`;
      if (seen.has(id)) err(`card [[${id}]] appears twice`);
      seen.add(id);
      blocks.push(verseCard(s, n, meta.keys[id], err));
      continue;
    }
    if (/\[\[/.test(t)) err(`a verse card must be alone on its line: ${t.slice(0, 60)}`);
    if (t.startsWith('?? ')) {
      const [qq, ans] = t.slice(3).split('||').map(x => x.trim());
      if (!qq || !ans) err(`a question needs "?? question || answer": ${t.slice(0, 60)}`);
      words += (qq + ' ' + ans).split(/\s+/).length;
      blocks.push({ t: 'q', q: inline(qq), ans: inline(ans) });
      continue;
    }
    if (/^#|^- |^\d+\. /.test(t)) err(`only paragraphs, cards and ?? questions in a kids story: ${t.slice(0, 60)}`);
    if (wrongScript(t)) err(`${EN() ? 'Arabic' : 'Latin'} letters in the story: ${t.slice(0, 60)}`);
    words += t.split(/\s+/).length;
    blocks.push({ t: 'p', h: inline(t.replace(/\n/g, ' ')) });
  }
  for (const id of Object.keys(meta.keys)) if (!seen.has(id)) err(`key "${id}" has no card in the story`);
  if (!seen.size) err('a prophet story needs at least one verse card');
  if (!blocks.length || blocks[0].t === 'v') err('the story must open with the child (a paragraph), not with a verse');
  const slug = path.basename(file, '.md');
  return {
    slug, p: meta.p, g: meta.g, name: meta.name, part, parts, title: meta.title, idea: meta.idea, hue: meta.hue,
    ask: meta.ask, mission: meta.mission, dinner: meta.dinner, parents: meta.parents || '', sources: meta.sources,
    sensitive: meta.sensitive || [], words, blocks, cards: seen.size,
  };
}

export function loadKids(dir = path.join(root, DIR())) {
  if (!fs.existsSync(dir)) return [];
  const list = fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => parseKids(fs.readFileSync(path.join(dir, f), 'utf8'), f));
  // the surahs first (in reading order), then each shelf by file name (d01-..., p01-adam-1, q01-...)
  list.sort((x, y) => shelf(x) - shelf(y) || (shelf(x) ? x.slug.localeCompare(y.slug) : rank(x.s) - rank(y.s) || x.part - y.part));
  return list;
}

// Writes kids/index.json and kids/<slug>.json into the build; returns the file list.
export function buildKids(out) {
  const list = loadKids();
  if (!list.length) return { files: [], list };
  fs.mkdirSync(path.join(out, 'kids'), { recursive: true });
  const files = [];
  for (const k of list) {
    const audio = [];
    const refs = k.s == null ? k.blocks.filter(b => b.t === 'v').map(b => [b.s, b.n]) : Array.from({ length: k.b - k.a + 1 }, (_, i) => [k.s, k.a + i]);
    for (const [s, n] of refs) {
      const code = String(s).padStart(3, '0') + String(n).padStart(3, '0');
      if (!fs.existsSync(path.join(root, 'public/audio/kids', code + '.mp3'))) throw new Error(`${k.slug}: no recitation public/audio/kids/${code}.mp3`);
      audio.push(`${AUDIO()}${code}.mp3`);
    }
    const { sensitive, ...shown } = k;
    fs.writeFileSync(path.join(out, 'kids', k.slug + '.json'), JSON.stringify({ ...shown, audio }));
    files.push(`kids/${k.slug}.json`);
  }
  const index = list.map(k => ({ slug: k.slug, s: k.s, p: k.p, g: k.g, name: k.name, title: k.title, idea: k.idea, hue: k.hue, part: k.part, parts: k.parts, a: k.a, b: k.b, cards: k.cards, min: Math.max(3, Math.round(k.words / 110)) }));
  fs.writeFileSync(path.join(out, 'kids/index.json'), JSON.stringify(index));
  files.push('kids/index.json');
  return { files, list };
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv[2] === 'check') {
  let bad = 0;
  for (const f of process.argv.slice(3)) {
    try {
      const k = parseKids(fs.readFileSync(f, 'utf8'), path.basename(f));
      const nv = k.s == null ? k.cards : k.b - k.a + 1, lo = nv > 6 ? 300 : 230;
      console.log(`ok ${path.basename(f)}: ${nv} verse cards, ${k.blocks.filter(b => b.t === 'q').length} questions, ${k.words} words${k.words < lo || k.words > 650 ? '  (WARNING: aim for 300 to 500 words)' : ''}`);
    } catch (e) { bad++; console.log('ERROR ' + e.message); }
  }
  process.exit(bad ? 1 : 0);
}
