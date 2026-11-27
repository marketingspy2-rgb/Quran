// وضع المعلم: ready lessons for Juz Amma. content/teacher/<surah>.json holds one lesson per surah, written from
// that surah's story (content/stories). The build checks each lesson against its sources so nothing new slips in:
// - every word must be in the verse it names, and its meaning must be the exact wording the story quotes (from الميسر);
// - the story's key line and any «quote» longer than a few words must appear word for word in the story or the verses;
// - the verses shown in class come from data/quran-simple.json, never typed by hand.
// Output: dist/teacher/<surah>.json (the lesson plus its verses) and a small index for the shell.
import fs from 'node:fs';
import path from 'node:path';

const fold = t => String(t).replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[«»"“”.,،:؛!؟?()\-]/g, ' ').replace(/\s+/g, ' ').trim();
const FIELDS = ['kw', 'fh', 'td'];

export function loadTeacher(root) {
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
