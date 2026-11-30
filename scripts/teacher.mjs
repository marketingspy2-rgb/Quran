// وضع المعلم: ready lessons for Juz Amma. content/teacher/<surah>.json holds one lesson per surah, written from
// that surah's story (content/stories). The build checks each lesson against its sources so nothing new slips in:
// - every word must be in the verse it names, and its meaning must be the exact wording the story quotes (from الميسر);
// - the story's key line and any «quote» longer than a few words must appear word for word in the story or the verses;
// - the verses shown in class come from data/quran-simple.json, never typed by hand.
// Output: dist/teacher/<surah>.json (the lesson plus its verses) and a small index for the shell.
import fs from 'node:fs';
import path from 'node:path';
import { saheeh, checkPiece } from './saheeh.mjs';

const fold = t => String(t).replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[«»"“”.,،:؛!؟?()\-]/g, ' ').replace(/\s+/g, ' ').trim();
const FIELDS = ['kw', 'fh', 'td'];

export function loadTeacher(root) {
  if (process.env.QISAS_LANG === 'en') return loadTeacherEn(root);
  const dir = path.join(root, 'content/teacher');
  const quran = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  const storyDir = path.join(root, 'content/stories');
  const storyFiles = fs.readdirSync(storyDir);
  const lessons = [], files = {}, problems = [];
  if (!fs.existsSync(dir)) return { index: [], files, problems };
  for (const f of fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(b) - parseInt(a))) {
    const L = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const bad = m => problems.push(`content/teacher/${f}: ${m}`);
    const s = L.s;
    if (s !== parseInt(f)) { bad('"s" must match the file name'); continue; }
    const verses = quran[String(s)];
    if (!verses) { bad('unknown surah'); continue; }
    const mine = storyFiles.filter(x => x.startsWith(String(s).padStart(3, '0') + '-'));
    if (!mine.length) { bad('no story for this surah in content/stories'); continue; }
    const story = fold(mine.map(x => fs.readFileSync(path.join(storyDir, x), 'utf8')).join('\n'));
    const allV = fold(verses.join(' '));
    const inSources = q => story.includes(fold(q)) || allV.includes(fold(q));
    for (const k of ['line', 'about']) if (typeof L[k] !== 'string' || !L[k].trim()) bad(`missing "${k}"`);
    if (!L.hook || !L.hook.q) bad('missing hook.q');
    if (!L.story || !Array.isArray(L.story.text) || !L.story.text.length) bad('missing story.text');
    if (!L.story || !L.story.moment || !story.includes(fold(L.story.moment))) bad(`story.moment is not in the story: ${L.story && L.story.moment}`);
    const [a1, a2] = L.ayat || [];
    if (!(a1 >= 1 && a2 >= a1 && a2 <= verses.length)) bad('bad "ayat" range');
    if (!Array.isArray(L.words) || L.words.length < 2) bad('needs at least 2 words');
    for (const w of L.words || []) {
      const v = verses[w.a - 1];
      if (!v || !fold(v).includes(fold(w.w))) bad(`word «${w.w}» is not in verse ${s}:${w.a}`);
      if (!w.m || !story.includes(fold(w.m))) bad(`meaning of «${w.w}» is not quoted word for word in the story: ${w.m}`);
    }
    if (!Array.isArray(L.events) || L.events.length < 4 || L.events.length > 7) bad('events: 4 to 7 in order');
    if (!L.discuss || !L.discuss.q || !L.discuss.reveal) bad('missing discuss.q / discuss.reveal');
    if (!L.close || !L.close.say || !L.close.ask) bad('missing close.say / close.ask');
    for (const q of L.qs || []) {
      if (!FIELDS.includes(q.f) || q.f === 'kw') bad(`question kind "${q.f}" (kw questions are made from the words)`);
      if (!Array.isArray(q.o) || q.o.length !== 4 || !(q.a >= 0 && q.a < 4) || !q.why) bad(`question needs 4 options, an answer and a why: ${q.q}`);
    }
    // Anything in «» that is long enough to be a quotation must be found in the story or the verses.
    const texts = JSON.stringify([L.story, L.latifa, L.discuss, L.close, L.qs]);
    for (const m of texts.matchAll(/«([^»]+)»/g)) if (m[1].split(' ').length >= 4 && !inSources(m[1])) bad(`quote not found in the story or the verses: «${m[1]}»`);
    const lesson = { ...L, name: '', verses: verses.slice(a1 - 1, a2), nv: verses.length, stories: mine.map(x => x.replace(/\.md$/, '').replace(/^\d+-/, '')) };
    files[s] = lesson;
    lessons.push({ s, line: L.line, about: L.about, nv: verses.length, nw: L.words.length, nq: (L.qs || []).length + L.words.length });
  }
  return { index: lessons, files, problems };
}

// The English edition (QISAS_LANG=en): content-en/teacher/<surah>.json, same shape, English text. The checks follow
// the English sources: the key moment and every «quote» of 4+ words must be in the English story (content-en/stories)
// or in Saheeh International for that surah; every inline ayah {{s:a|words}} must be a faithful piece of Saheeh;
// a word in brackets, like (Shaytan) or (ودّعك), may be left out of a quote. Each vocabulary word stays the Arabic Quran word and must still be in the Arabic verse it names (the mushaf text).
const foldEn = t => String(t).replace(/\{\{[0-9:,\- ]+\|/g, ' ').replace(/\([^()]*\)/g, ' ').replace(/\}\}/g, ' ').replace(/[’‘]/g, "'").replace(/[*_«»"“”.,;:!?()\[\]…]/g, ' ')
  .replace(/(^|\s)'|'(\s|$)/g, '$1 $2').replace(/-/g, ' ').toLowerCase().replace(/\s+/g, ' ').trim();
const ARABIC = /[\u0600-\u06FF]/;
function loadTeacherEn(root) {
  const dir = path.join(root, 'content-en/teacher');
  const quran = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  const sah = saheeh();
  const storyDir = path.join(root, 'content-en/stories');
  const storyFiles = fs.readdirSync(storyDir);
  const lessons = [], files = {}, problems = [];
  if (!fs.existsSync(dir)) return { index: [], files, problems };
  for (const f of fs.readdirSync(dir).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(b) - parseInt(a))) {
    const L = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    const bad = m => problems.push(`content-en/teacher/${f}: ${m}`);
    const s = L.s;
    if (s !== parseInt(f)) { bad('"s" must match the file name'); continue; }
    const verses = quran[String(s)];
    if (!verses || !sah[s]) { bad('unknown surah'); continue; }
    const mine = storyFiles.filter(x => x.startsWith(String(s).padStart(3, '0') + '-'));
    if (!mine.length) { bad('no story for this surah in content-en/stories'); continue; }
    const story = foldEn(mine.map(x => fs.readFileSync(path.join(storyDir, x), 'utf8')).join('\n'));
    const allS = foldEn(sah[s].join(' '));
    const inSources = q => story.includes(foldEn(q)) || allS.includes(foldEn(q));
    for (const k of ['line', 'about']) if (typeof L[k] !== 'string' || !L[k].trim()) bad(`missing "${k}"`);
    if (!L.hook || !L.hook.q) bad('missing hook.q');
    if (!L.story || !Array.isArray(L.story.text) || !L.story.text.length) bad('missing story.text');
    if (!L.story || !L.story.moment || !story.includes(foldEn(L.story.moment))) bad(`story.moment is not in the English story: ${L.story && L.story.moment}`);
    const [a1, a2] = L.ayat || [];
    if (!(a1 >= 1 && a2 >= a1 && a2 <= verses.length)) bad('bad "ayat" range');
    if (!Array.isArray(L.words) || L.words.length < 2) bad('needs at least 2 words');
    for (const w of L.words || []) {
      const v = verses[w.a - 1];
      if (!v || !fold(v).includes(fold(w.w))) bad(`word «${w.w}» is not in verse ${s}:${w.a}`);
      if (!w.m || ARABIC.test(w.m) || (w.ex && ARABIC.test(w.ex))) bad(`word «${w.w}»: its meaning and example must be English: ${w.m}`);
    }
    if (!Array.isArray(L.events) || L.events.length < 4 || L.events.length > 7) bad('events: 4 to 7 in order');
    if (!L.discuss || !L.discuss.q || !L.discuss.reveal) bad('missing discuss.q / discuss.reveal');
    if (!L.close || !L.close.say || !L.close.ask) bad('missing close.say / close.ask');
    for (const q of L.qs || []) {
      if (!FIELDS.includes(q.f) || q.f === 'kw') bad(`question kind "${q.f}" (kw questions are made from the words)`);
      if (!Array.isArray(q.o) || q.o.length !== 4 || !(q.a >= 0 && q.a < 4) || !q.why) bad(`question needs 4 options, an answer and a why: ${q.q}`);
    }
    const texts = JSON.stringify([L.story, L.latifa, L.discuss, L.close, L.qs]);
    for (const m of texts.matchAll(/«([^»]+)»/g)) if (m[1].split(' ').length >= 4 && !inSources(m[1])) bad(`quote not found in the English story or Saheeh: «${m[1]}»`);
    // Inline ayahs: Saheeh International only, copied exactly.
    for (const m of JSON.stringify(L).matchAll(/\{\{([0-9:,\- ]+)\|([^}]*)\}\}/g)) {
      const parts = m[1].split(',').map(r => /^\s*(\d+):(\d+)(?:-(\d+))?\s*$/.exec(r));
      const ok = parts.every(Boolean) && (parts.length === 1 ? checkPiece(+parts[0][1], +parts[0][2], +(parts[0][3] || parts[0][2]), m[2])
        : checkPiece(+parts[0][1], +parts[0][2], +(parts[0][3] || parts[0][2]), m[2].split(/\.\.\.|…/)[0]) || parts.some(p => checkPiece(+p[1], +p[2], +(p[3] || p[2]), m[2])));
      if (!ok) bad(`inline ayah is not Saheeh International word for word: {{${m[1]}|${m[2]}}}`);
    }
    // No Arabic left in the English text, except the Quran words themselves and a word in brackets after its transliteration.
    const scan = JSON.stringify({ ...L, words: (L.words || []).map(w => ({ ...w, w: '' })) }).replace(/\([^()]{1,30}\)/g, '');
    if (ARABIC.test(scan)) bad(`Arabic text left: ${(scan.match(/[^"]{0,30}[\u0600-\u06FF][^"]{0,30}/) || [''])[0]}`);
    const lesson = { ...L, name: '', verses: verses.slice(a1 - 1, a2), nv: verses.length, stories: mine.map(x => x.replace(/\.md$/, '').replace(/^\d+-/, '')) };
    files[s] = lesson;
    lessons.push({ s, line: L.line, about: L.about, nv: verses.length, nw: L.words.length, nq: (L.qs || []).length + L.words.length });
  }
  return { index: lessons, files, problems };
}
