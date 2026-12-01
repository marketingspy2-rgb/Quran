// Tools for the other languages of the app (i18n/langs.json).
//   node scripts/langs.mjs status            every language: stories translated, UI texts left, ayah meanings file
//   node scripts/langs.mjs check <lang> [file...]  each story of content-<lang>/stories: heading, paragraphs one for one
//                                            with the English story, every ayah token {{S:A|text}} copied exactly
//                                            from that language's published translation (content-<lang>/verses.json)
//   node scripts/langs.mjs gaps <lang>       UI texts (i18n/en pairs) that i18n/<lang> has not translated yet
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseStoryEn, SURAH_EN } from './story.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LANGS = JSON.parse(fs.readFileSync(path.join(root, 'i18n/langs.json'), 'utf8'));
export const OTHER = Object.keys(LANGS).filter(k => !k.startsWith('_') && k !== 'ar' && k !== 'en');

// Words of a translation, for comparing a quoted piece with the published text: case, punctuation and quote
// marks do not count; words inside (round) or [square] brackets are the translator's additions and may be left out.
export function words(lang, s) {
  s = String(s).normalize('NFC').replace(/[’‘`′ʼ]/g, "'").replace(/(\p{L}) '(s)\b/gu, "$1'$2").replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/‌|‍|ـ/g, '');
  const low = t => t.toLocaleLowerCase(lang === 'tr' ? 'tr' : lang);
  const out = [];
  let opt = 0;
  for (const part of s.split(/([[\]()])/)) {
    if (part === '[' || part === '(') { opt++; continue; }
    if (part === ']' || part === ')') { opt = Math.max(0, opt - 1); continue; }
    for (const w of low(part).split(/[^\p{L}\p{M}\p{N}']+/u)) { const x = w.replace(/^'+|'+$/g, ''); if (x) out.push([x, opt > 0]); }
  }
  return out;
}
export function parseRef(ref) {
  const out = [];
  for (const part of String(ref).split(',')) {
    const m = /^(\d+):(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) return null;
    for (let a = +m[2]; a <= +(m[3] || m[2]); a++) out.push([+m[1], a]);
  }
  return out;
}
// Is `text` a contiguous piece of the published translation of `ref` (several ayahs joined)? "..." or "…" may skip words.
export function checkToken(lang, verses, ref, text) {
  const keys = parseRef(ref);
  if (!keys || keys.some(([s, a]) => !verses[s] || verses[s][a - 1] == null)) return false;
  const full = words(lang, keys.map(([s, a]) => verses[s][a - 1]).join(' '));
  const pieces = String(text).split(/\.\.\.|…/).map(p => words(lang, p).map(w => w[0])).filter(p => p.length);
  if (!pieces.length) return false;
  const from = (st, ws) => { let i = st, j = 0; while (j < ws.length) { if (i >= full.length) return -1; if (full[i][0] === ws[j]) { i++; j++; } else if (full[i][1] && j > 0) i++; else if (full[i][1] && j === 0) return -1; else return -1; } return i; };
  let pos = 0;
  for (const ws of pieces) {
    let found = -1;
    for (let st = pos; st < full.length && found < 0; st++) found = from(st, ws);
    if (found < 0) return false;
    pos = found;
  }
  return true;
}

export function loadVerses(lang) {
  const L = LANGS[lang], f = path.join(root, `content-${lang}`, L.verses.file);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}
const storyDir = lang => path.join(root, `content-${lang}/stories`);
const storyFiles = lang => fs.existsSync(storyDir(lang)) ? fs.readdirSync(storyDir(lang)).filter(f => f.endsWith('.md')).sort() : [];

export function checkStory(lang, file, verses = loadVerses(lang)) {
  const L = LANGS[lang], problems = [];
  const md = fs.readFileSync(path.join(storyDir(lang), file), 'utf8');
  let s;
  try { s = parseStoryEn(md, file, L, SURAH_EN); } catch (e) { return [e.message]; }
  const enFile = path.join(root, 'content-en/stories', file);
  if (!fs.existsSync(enFile)) problems.push('no English story of the same name (content-en/stories)');
  else {
    const en = parseStoryEn(fs.readFileSync(enFile, 'utf8'), file);
    if (en.paras.length !== s.paras.length) problems.push(`${s.paras.length} paragraphs, the English story has ${en.paras.length} (keep them one for one)`);
    else s.paras.forEach((p, i) => { if (p.k !== en.paras[i].k) problems.push(`paragraph ${i + 1} is a ${p.k}, in English a ${en.paras[i].k}`); });
  }
  for (const m of md.matchAll(/\{\{([^|{}]*)\|([^{}]*)\}\}/g))
    if (!checkToken(lang, verses, m[1], m[2])) problems.push(`ayah ${m[1]} is not copied exactly from ${L.verses.label}: ${m[2].slice(0, 80)}`);
  if (/\{\{(?![^|{}]*\|[^{}]*\}\})/.test(md)) problems.push('a broken ayah token ({{ without |text}})');
  return problems;
}

export function gaps(lang) {
  const out = [];
  const dir = path.join(root, 'i18n/en');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json') && !f.startsWith('_')).sort()) {
    const en = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), fx = path.join(root, 'i18n', lang, f);
    const own = fs.existsSync(fx) ? JSON.parse(fs.readFileSync(fx, 'utf8')) : null;
    if (Array.isArray(en)) { const have = new Set((own || []).map(p => p[0])); for (const p of en) if (!have.has(p[0])) out.push([f, p[1]]); }
    else for (const k of Object.keys(en)) if (!own || !Object.hasOwn(own, k)) out.push([f, en[k]]);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, lang, ...only] = process.argv.slice(2);
  if (cmd === 'status') {
    const total = fs.readdirSync(path.join(root, 'content/stories')).filter(f => f.endsWith('.md')).length;
    for (const k of OTHER) {
      const v = loadVerses(k);
      console.log(`${k.padEnd(3)} ${LANGS[k].native.padEnd(18)} stories ${String(storyFiles(k).length).padStart(3)}/${total}  UI texts left ${String(gaps(k).length).padStart(4)}  ayah meanings ${v ? v.slice(1).reduce((n, s) => n + s.length, 0) : 'MISSING'} (${LANGS[k].verses.label})  sections ${JSON.stringify(LANGS[k].sections)}`);
    }
  } else if (cmd === 'check' && OTHER.includes(lang)) {
    const verses = loadVerses(lang);
    if (!verses) { console.error(`content-${lang}/${LANGS[lang].verses.file} is missing`); process.exit(1); }
    let bad = 0;
    const files = only.length ? only.map(f => path.basename(f)) : storyFiles(lang);
    for (const f of files) { const p = checkStory(lang, f, verses); if (p.length) { bad++; console.log(`${f}:\n  ${p.join('\n  ')}`); } else console.log(`${f}: OK`); }
    console.log(`${files.length - bad}/${files.length} OK`);
    process.exit(bad ? 1 : 0);
  } else if (cmd === 'gaps' && OTHER.includes(lang)) {
    const g = gaps(lang);
    for (const [f, t] of g) console.log(`${f}\t${String(t).replace(/\s+/g, ' ').slice(0, 140)}`);
    console.log(`${g.length} UI texts not translated yet (i18n/${lang}/<file>: the same [Arabic, text] pairs as i18n/en/<file>)`);
  } else {
    console.log('usage: node scripts/langs.mjs status | check <lang> [file...] | gaps <lang>   (languages: ' + OTHER.join(', ') + ')');
    process.exit(cmd ? 1 : 0);
  }
}
