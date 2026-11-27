// Builds the app into dist/: one HTML shell, one fragment per story, the service worker.
// Usage: node scripts/build.mjs [--out dist]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseStory, parsePages, renderStory, renderSources, placeFigures } from './story.mjs';
import { buildWonders } from './wonders.mjs';
import { loadTadabbur } from './tadabbur.mjs';
import { buildProphets } from './prophets.mjs';
import { buildWords } from './words.mjs';
import { loadLataif } from './lataif.mjs';
import { loadExtra } from './extra.mjs';
import { loadTeacher } from './teacher.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argOut = process.argv.indexOf('--out');
const out = path.resolve(argOut > 0 ? process.argv[argOut + 1] : path.join(root, 'dist'));
const rd = p => fs.readFileSync(path.join(root, p), 'utf8');
const WPM = 160; // calm reading pace for this kind of text

export function loadStories() {
  const dir = path.join(root, 'content/stories');
  let stories = fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => parseStory(fs.readFileSync(path.join(dir, f), 'utf8'), f));
  // A surah rewritten page by page (content/pages) replaces its old episodes.
  const pdir = path.join(root, 'content/pages');
  const paged = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter(f => f.endsWith('.md')).flatMap(f => parsePages(fs.readFileSync(path.join(pdir, f), 'utf8'), f)) : [];
  const pagedNums = new Set(paged.map(p => p.num));
  stories = stories.filter(s => !pagedNums.has(s.num)).concat(paged);
  // Reading order chosen for the project: from الناس back to الفاتحة, episodes in order.
  stories.sort((a, b) => b.num - a.num || a.ep - b.ep);
  const seen = new Set();
  for (const s of stories) { if (seen.has(s.slug)) throw new Error(`duplicate slug ${s.slug}`); seen.add(s.slug); }
  return stories;
}

// content/illustrations.json: pictures inside the stories. Each must name a real story, a file in
// public/illustrations, alt text, and the paragraph it follows. No people are ever drawn (project rule).
export function loadIllustrations(stories) {
  const f = path.join(root, 'content/illustrations.json');
  if (!fs.existsSync(f)) return {};
  const { images } = JSON.parse(fs.readFileSync(f, 'utf8'));
  const bySlug = Object.fromEntries(stories.map(s => [s.slug, s]));
  const out = {};
  for (const im of images) {
    const s = bySlug[im.story];
    if (!s) throw new Error(`illustrations: no story "${im.story}"`);
    if (!im.alt) throw new Error(`illustrations: ${im.file} needs alt text`);
    if (!fs.existsSync(path.join(root, 'public/illustrations', im.file))) throw new Error(`illustrations: missing public/illustrations/${im.file}`);
    (out[im.story] = out[im.story] || []).push(im);
  }
  for (const k of Object.keys(out)) out[k] = placeFigures(bySlug[k], out[k]);
  const n = images.length;
  if (n) console.log(`  illustrations: ${n} pictures in ${Object.keys(out).length} stories`);
  return out;
}

function build() {
  const stories = loadStories();
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'stories'), { recursive: true });
  fs.cpSync(path.join(root, 'public'), out, { recursive: true });

  const glossary = JSON.parse(rd('content/glossary.json')).words;
  const art = loadIllustrations(stories);
  const glossUsed = {};
  const index = [];
  const files = [];
  for (const s of stories) {
    const narrFile = path.join(root, 'content/narration', s.file.replace(/\.md$/, '.json'));
    const narration = fs.existsSync(narrFile) ? JSON.parse(fs.readFileSync(narrFile, 'utf8')) : null;
    const { html, report } = renderStory(s, narration, glossary, art[s.slug] || []);
    for (const id of report.glossed) (glossUsed[id] = glossUsed[id] || []).push(s.slug);
    if (narration) {
      const ratio = report.matched / report.words;
      if (ratio < 0.97 || report.versesMatched !== narration.verses.length)
        throw new Error(`${s.file}: narration no longer matches the text (words ${report.matched}/${report.words}, verses ${report.versesMatched}/${narration.verses.length}). Re-record or update content/narration.`);
      console.log(`  ${s.file}: narration aligned ${report.matched}/${report.words} words, ${report.versesMatched} verses`);
      // Reciter file per verse: audio/ayah/SSSAAA.mp3, or SSSAAA-part.mp3 when only part of the verse is quoted.
      const ayah = narration.refs.map(r => {
        const code = r.split(':').map(x => x.padStart(3, '0')).join('');
        const name = [`${code}.mp3`, `${code}-part.mp3`].find(f => fs.existsSync(path.join(root, 'public/audio/ayah', f)));
        if (!name) throw new Error(`${s.file}: no reciter audio for ${r} in public/audio/ayah`);
        return `audio/ayah/${name}`;
      });
      for (const st of narration.steps) if (st.n && !fs.existsSync(path.join(root, 'public/audio', st.n))) throw new Error(`${s.file}: missing public/audio/${st.n}`);
      const audio = { steps: narration.steps, refs: narration.refs, ayah, words: narration.words.map(w => [w[0], w[1], w[2]]) };
      fs.writeFileSync(path.join(out, 'stories', `${s.slug}.audio.json`), JSON.stringify(audio));
      files.push(`stories/${s.slug}.audio.json`);
    }
    fs.writeFileSync(path.join(out, 'stories', `${s.slug}.html`), html + '\n' + renderSources(s));
    files.push(`stories/${s.slug}.html`);
    index.push({ slug: s.slug, title: s.title, name: s.name, sub: s.sub, num: s.num, ep: s.ep, ...(s.pg ? { pg: s.pg } : {}), juz: s.juz, min: Math.max(2, Math.round(s.words / WPM)), audio: !!narration });
  }

  // Every glossary word must show up somewhere, or its match/surahs are wrong (or the story already explains it).
  const unused = glossary.filter(g => !glossUsed[g.id]).map(g => g.id);
  if (unused.length) throw new Error(`glossary words never marked: ${unused.join(', ')}. Fix "match"/"surahs", or drop the word if the story explains it.`);
  const gloss = Object.fromEntries(glossary.map(g => [g.id, { w: g.word, g: g.gloss, s: g.src, q: g.quote, r: g.ref }]));
  console.log(`  glossary: ${glossary.length} words marked in ${new Set(Object.values(glossUsed).flat()).size} stories`);

  // The word explorer (كلمات): its data files are fetched when the tab is first opened.
  files.push(...buildWords(root, out));

  // قصص الأنبياء: its own files (prophets/, quran/) and its own script and styles.
  const surahSlug = {};
  for (const s of stories) if (!surahSlug[s.num] || s.ep < surahSlug[s.num].ep) surahSlug[s.num] = s;
  const pro = buildProphets(out, Object.fromEntries(Object.entries(surahSlug).map(([n, s]) => [n, s.slug])));
  files.push(...pro.files);
  if (pro.stories.length) console.log(`  prophets: ${pro.stories.length} stories, ${pro.stories.reduce((n, s) => n + s.chapters.length, 0)} chapters, ${pro.stories.reduce((n, s) => n + s.words, 0)} words`);

  // Daily tadabbur: a small index inside the shell, one file per journey fetched when opened.
  const tadabbur = loadTadabbur(root);
  fs.mkdirSync(path.join(out, 'tadabbur'), { recursive: true });
  for (const [id, days] of Object.entries(tadabbur.files)) {
    fs.writeFileSync(path.join(out, 'tadabbur', `${id}.json`), JSON.stringify(days));
    files.push(`tadabbur/${id}.json`);
  }
  const tadabburData = JSON.stringify(tadabbur.index);
  console.log(`  tadabbur: ${tadabbur.total} days in ${tadabbur.index.journeys.length} journeys`);

  // «عجائب القرآن»: titles and teasers go in the page, the full texts in one file fetched when the section is opened.
  const won = buildWonders(root, stories.map(s => ({ num: s.num, slug: s.slug, text: s.pg ? s.text : rd(`content/stories/${s.file}`) })));
  if (won.warnings.length) throw new Error(`content/wonders: ${won.warnings.length} verse spelling/tashkeel problems:\n  ${won.warnings.join('\n  ')}`);
  const wFull = {};
  for (const x of won.data.items) wFull[x.id] = { v: x.v, html: x.html, note: x.note, src: x.src, quiz: x.quiz };
  fs.writeFileSync(path.join(out, 'wonders.json'), JSON.stringify({ items: wFull }));
  files.push('wonders.json');
  const wonData = JSON.stringify({ cats: won.data.cats, levels: won.data.levels,
    items: won.data.items.map(x => ({ id: x.id, cat: x.cat, title: x.title, hook: x.hook, level: x.level, k: [...new Set(x.v.map(v => v.ref.replace(/ [^ ]+$/, '')))].join(' ') })) });
  console.log(`  wonders: ${won.data.items.length} entries in ${won.data.cats.length} categories`);

  // لطائف القرآن: a small summary inside the shell; the index and one file per surah are fetched when the section opens.
  const lataif = loadLataif(root);
  fs.mkdirSync(path.join(out, 'lataif/s'), { recursive: true });
  fs.writeFileSync(path.join(out, 'lataif/index.json'), JSON.stringify(lataif.index));
  files.push('lataif/index.json');
  for (const [n, notes] of Object.entries(lataif.surahs)) { fs.writeFileSync(path.join(out, 'lataif/s', `${n}.json`), JSON.stringify(notes)); files.push(`lataif/s/${n}.json`); }
  const lataifData = JSON.stringify(lataif.data);
  console.log(`  lataif: ${lataif.data.total} notes on ${lataif.data.pages} mushaf pages`);

  // The second wave of sections: one data file each, fetched when the section opens; the hub list goes in the shell.
  const extra = loadExtra(root);
  fs.mkdirSync(path.join(out, 'extra'), { recursive: true });
  for (const [id, d] of Object.entries(extra.files)) { fs.writeFileSync(path.join(out, 'extra', `${id}.json`), JSON.stringify(d)); files.push(`extra/${id}.json`); }
  const extraData = JSON.stringify(extra.hub);
  for (const x of extra.hub) console.log(`  ${x.id}: ${x.n} entries`);

  // وضع المعلم: one lesson file per surah, checked against its story; the shell gets a small index.
  const teacher = loadTeacher(root);
  if (teacher.problems.length) throw new Error(`content/teacher: ${teacher.problems.length} problems:\n  ${teacher.problems.join('\n  ')}`);
  fs.mkdirSync(path.join(out, 'teacher'), { recursive: true });
  for (const [s, L] of Object.entries(teacher.files)) { fs.writeFileSync(path.join(out, 'teacher', `${s}.json`), JSON.stringify(L)); files.push(`teacher/${s}.json`); }
  const teacherData = JSON.stringify(teacher.index);
  console.log(`  teacher: ${teacher.index.length} lessons`);

  const css = rd('src/style.css') + '\n' + rd('src/tadabbur.css') + '\n' + rd('src/wonders.css') + '\n' + rd('src/prophets.css') + '\n' + rd('src/words.css') + '\n' + rd('src/lataif.css') + '\n' + rd('src/extra.css') + '\n' + rd('src/ulum.css') + '\n' + rd('src/wave4.css') + '\n' + rd('src/wave5.css') + '\n' + rd('src/rihla.css') + '\n' + rd('src/teacher.css') + '\n' + rd('src/classroom.css');
  const js = rd('src/art.js') + '\n' + rd('src/tadabbur.js') + '\n' + rd('src/wonders.js') + '\n' + rd('src/prophets.js') + '\n' + rd('src/words.js') + '\n' + rd('src/lataif.js') + '\n' + rd('src/extra.js') + '\n' + rd('src/ulum.js') + '\n' + rd('src/wave4.js') + '\n' + rd('src/wave5.js') + '\n' + rd('src/rihla.js') + '\n' + rd('src/teacher.js') + '\n' + rd('src/classroom.js') + '\n' + rd('src/app.js');
  const data = JSON.stringify(index);
  const glossData = JSON.stringify(gloss);
  const version = crypto.createHash('sha256').update(css + js + data + glossData + tadabburData + wonData + lataifData + extraData + teacherData + files.map(f => fs.readFileSync(path.join(out, f))).join('')).digest('hex').slice(0, 10);

  const shell = rd('src/index.html')
    .replace('/*CSS*/', () => css)
    .replace('/*JS*/', () => js)
    .replace('"__DATA__"', () => data)
    .replace('"__GLOSS__"', () => glossData)
    .replace('"__TADABBUR__"', () => tadabburData)
    .replace('"__WONDERS__"', () => wonData)
    .replace('"__LATAIF__"', () => lataifData)
    .replace('"__EXTRA__"', () => extraData)
    .replace('"__TEACHER__"', () => teacherData)
    .replace('__VERSION__', version);
  fs.writeFileSync(path.join(out, 'index.html'), shell);

  // Offline from the first visit: the shell plus Juz Amma (where reading starts). Other stories are cached the first time they are opened.
  const first = new Set(stories.filter(s => s.juz === 30).map(s => s.slug));
  const precache = ['./', 'manifest.webmanifest', ...fs.readdirSync(path.join(out, 'fonts')).filter(f => f.endsWith('.woff2')).map(f => `fonts/${f}`),
    ...fs.readdirSync(path.join(out, 'icons')).map(f => `icons/${f}`), ...files.filter(f => f === 'wonders.json' || first.has((f.split('/')[1] || '').replace(/\.(audio\.json|html)$/, ''))), `tadabbur/${tadabbur.index.journeys[0].id}.json`, ...files.filter(f => f === 'prophets/index.json'), 'lataif/index.json'];
  fs.writeFileSync(path.join(out, 'sw.js'), rd('src/sw.js').replace('__VERSION__', version).replace('"__PRECACHE__"', JSON.stringify(precache)));

  const kb = Math.round(fs.statSync(path.join(out, 'index.html')).size / 1024);
  console.log(`built ${stories.length} stories into ${path.relative(root, out) || out} (shell ${kb} KB, version ${version})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // The old Cloudflare Git build of worker "kalima" still runs on every push to main. Stop it here so it never
  // replaces the old app or publishes this one without its password. This app is deployed with scripts/deploy-app.mjs.
  if (process.env.WORKERS_CI) {
    console.error('This repo is deployed with scripts/deploy-app.mjs to worker "qisas-app", not by the "kalima" Git build. Stopping on purpose.');
    process.exit(1);
  }
  build();
}
