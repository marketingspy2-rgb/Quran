// Builds the app into dist/: one HTML shell, one fragment per story, the service worker.
// Usage: node scripts/build.mjs [--out dist]
import { kidsCards } from './skin-kids.mjs';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { parseStory, parsePages, parseStoryEn, renderStory, renderSources, placeFigures, SURAH_EN, SURAH_NAMES, INSIDE_PAGE, juzOf } from './story.mjs';
import { translateSource, leftovers } from './i18n.mjs';
import { buildWonders } from './wonders.mjs';
import { loadTadabbur } from './tadabbur.mjs';
import { makeLocator, annotateVerses } from './share.mjs';
import { buildProphets } from './prophets.mjs';
import { buildKids } from './kids.mjs';
import { buildWords } from './words.mjs';
import { loadLataif } from './lataif.mjs';
import { loadExtra } from './extra.mjs';
import { loadTeacher } from './teacher.mjs';
import { mushafMap, pageRekeyer, buildFront } from './front.mjs';
import { pageBlock, bootOf } from '../worker/page.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argOut = process.argv.indexOf('--out');
// --lang en builds the English edition into dist/en: same code, Arabic UI texts swapped (i18n/en), content from content-en.
const argLang = process.argv.indexOf('--lang');
const LANG = argLang > 0 ? process.argv[argLang + 1] : 'ar';
// Every edition is listed in i18n/langs.json. Any language but Arabic is built on the English edition (EN: same
// code paths); a language other than English (XL) then lays its own UI strings, content and ayah meanings over it.
const LANGS = JSON.parse(fs.readFileSync(path.join(root, 'i18n/langs.json'), 'utf8'));
if (!LANGS[LANG] || LANG.startsWith('_')) throw new Error(`--lang ${LANG}: not in i18n/langs.json`);
const L = LANGS[LANG];
const EN = LANG !== 'ar';
const XL = EN && LANG !== 'en';
const out = path.resolve(argOut > 0 ? process.argv[argOut + 1] : path.join(root, EN ? 'dist/' + LANG : 'dist'));
// The languages a reader can switch to: Arabic, English, and every other language once it has stories.
export const liveLangs = (r = root) => Object.keys(JSON.parse(fs.readFileSync(path.join(r, 'i18n/langs.json'), 'utf8')))
  .filter(k => !k.startsWith('_') && (k === 'ar' || k === 'en' || hasStories(r, k)));
function hasStories(r, k) { const d = path.join(r, `content-${k}/stories`); return fs.existsSync(d) && fs.readdirSync(d).some(f => f.endsWith('.md')); }
// src files (code): the English edition gets them with their Arabic texts swapped.
// Modules the English edition gets only once their UI is translated (i18n/en/<module>.js.json exists). Until then
// rihla and teacher are replaced by the stand-ins in i18n/en/stub-<module>.js, and the others are left out.
const OPT_MODS = ['mushaf', 'wave6', 'wave7', 'wave8', 'wave9', 'mathal', 'insan', 'ijaz', 'isr', 'sawa', 'limadha', 'rihla', 'teacher', 'classroom', 'kids', 'hawiya', 'share', 'carousel'];
const enOn = m => !EN || fs.existsSync(path.join(root, 'i18n/en', m + '.js.json'));
const stub = m => { const f = path.join(root, 'i18n/en', `stub-${m}.js`); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') + '\n' : ''; };
const rd = p => { const t = fs.readFileSync(path.join(root, p), 'utf8'); return EN && p.startsWith('src/') ? translateSource(root, p.slice(4), t, LANG) : t; };
// Content is read from croot: the repo for Arabic, a staging copy for English (see stageEn).
let croot = root;
const rc = p => fs.readFileSync(path.join(croot, p), 'utf8');

// The English content tree: the Arabic content (data files that are not prose: mushaf text, maps...) with every
// translated file of content-en laid over it. Stories come only from content-en (an untranslated story is left out),
// and the Arabic-only parts (word glossary inside Arabic verses, Arabic narration, mushaf pages) are dropped.
function stageEn() {
  // one staging folder per output folder, so two builds with different --out never share it
  const stage = path.join(os.tmpdir(), `qisas-stage-${LANG}-` + crypto.createHash('sha1').update(out).digest('hex').slice(0, 8));
  fs.rmSync(stage, { recursive: true, force: true });
  fs.cpSync(path.join(root, 'content'), path.join(stage, 'content'), { recursive: true });
  const en = path.join(root, 'content-en'), c = path.join(stage, 'content');
  for (const d of ['stories', 'narration', 'pages']) { fs.rmSync(path.join(c, d), { recursive: true, force: true }); fs.mkdirSync(path.join(c, d)); }
  fs.writeFileSync(path.join(c, 'glossary.json'), JSON.stringify({ words: [] }));
  // Story pictures are placed by paragraph text, so the English edition uses its own list (content-en/illustrations.json).
  fs.rmSync(path.join(c, 'illustrations.json'), { force: true });
  if (fs.existsSync(en)) fs.cpSync(en, c, { recursive: true });
  // Another language: its own content over the English one. Its stories, and only those, are the stories; the
  // English pictures list does not match its paragraphs (see loadIllustrations: they are placed by position).
  if (XL) {
    for (const d of ['stories']) { fs.rmSync(path.join(c, d), { recursive: true, force: true }); fs.mkdirSync(path.join(c, d)); }
    fs.renameSync(path.join(c, 'illustrations.json'), path.join(c, 'illustrations-en.json'));
    const x = path.join(root, `content-${LANG}`);
    if (fs.existsSync(x)) fs.cpSync(x, c, { recursive: true });
  }
  fs.symlinkSync(path.join(root, 'data'), path.join(stage, 'data'));
  return stage;
}
const WPM = L.wpm || 160; // calm reading pace for this kind of text (English reads faster per word)
// Surah names in a translated edition: content-<lang>/surahs.json, else the English ones (Urdu: the Arabic names).
const SURAH_X = !XL ? SURAH_EN : fs.existsSync(path.join(root, `content-${LANG}/surahs.json`)) ? JSON.parse(fs.readFileSync(path.join(root, `content-${LANG}/surahs.json`), 'utf8'))
  : L.script === 'arabic' ? SURAH_NAMES.map(n => n && [n]) : SURAH_EN;

export function loadStories(base = root, en = false) {
  const dir = path.join(base, 'content/stories');
  let stories = fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => en ? parseStoryEn(fs.readFileSync(path.join(dir, f), 'utf8'), f, XL ? L : undefined, XL ? SURAH_X : undefined) : parseStory(fs.readFileSync(path.join(dir, f), 'utf8'), f));
  // Reading order chosen for the project: from الناس back to الفاتحة, episodes in order.
  stories.sort((a, b) => b.num - a.num || a.ep - b.ep);
  const seen = new Set();
  for (const s of stories) { if (seen.has(s.slug)) throw new Error(`duplicate slug ${s.slug}`); seen.add(s.slug); }
  return stories;
}

// «مع المصحف»: the whole Quran read page by page with the Madinah mushaf (content/pages), a second way of reading
// beside the surah stories. One entry per mushaf page, in mushaf order (page 1 to 604). A surah that begins and ends
// inside a page opened by another surah (INSIDE_PAGE) is listed on that page (also).
export function loadPages(base = root) {
  const pdir = path.join(base, 'content/pages');
  const pages = fs.existsSync(pdir) ? fs.readdirSync(pdir).filter(f => f.endsWith('.md')).flatMap(f => parsePages(fs.readFileSync(path.join(pdir, f), 'utf8'), f)) : [];
  for (const [num, pg] of Object.entries(INSIDE_PAGE)) {
    const host = pages.find(p => p.pg === pg);
    if (host) (host.also = host.also || []).push({ num: +num, name: SURAH_NAMES[num], juz: juzOf(+num) });
  }
  pages.sort((a, b) => a.pg - b.pg);
  pages.forEach((p, i) => { if (i && p.pg === pages[i - 1].pg) throw new Error(`content/pages: page ${p.pg} is written twice`); });
  return pages;
}

// content/illustrations.json: pictures inside the stories. Each must name a real story, a file in
// public/illustrations, alt text, and the paragraph it follows. No people are ever drawn (project rule).
export function loadIllustrations(stories, base = root) {
  const f = path.join(base, 'content/illustrations.json');
  if (!fs.existsSync(f) && XL && fs.existsSync(path.join(base, 'content/illustrations-en.json'))) return illustrationsByPosition(stories, base);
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

// Another language with no pictures list of its own: each English picture goes after the same paragraph (by
// position) of the translated story, which keeps the Arabic's paragraphs one for one. A story whose paragraph
// count differs from the English one gets no pictures (and a warning), never a picture in the wrong place.
function illustrationsByPosition(stories, base) {
  const { images } = JSON.parse(fs.readFileSync(path.join(base, 'content/illustrations-en.json'), 'utf8'));
  const bySlug = Object.fromEntries(stories.map(s => [s.slug, s]));
  const out = {}, skipped = new Set();
  for (const [slug, list] of Object.entries(Object.groupBy(images.filter(im => bySlug[im.story]), im => im.story))) {
    const s = bySlug[slug], enFile = path.join(root, 'content-en/stories', s.file);
    const en = fs.existsSync(enFile) ? parseStoryEn(fs.readFileSync(enFile, 'utf8'), s.file) : null;
    if (!en || en.paras.length !== s.paras.length) { skipped.add(slug); continue; }
    out[slug] = placeFigures(en, list);
  }
  if (skipped.size) console.warn(`  WARNING illustrations: paragraphs differ from the English story, no pictures in: ${[...skipped].join(', ')}`);
  const n = Object.values(out).flat().length;
  if (n) console.log(`  illustrations: ${n} pictures in ${Object.keys(out).length} stories (placed as in English)`);
  return out;
}

function build() {
  if (EN) { croot = stageEn(); process.env.QISAS_LANG = 'en'; }
  const stories = loadStories(croot, EN);
  const pages = loadPages(croot);
  for (const p of pages) if (stories.some(s => s.slug === p.slug)) throw new Error(`duplicate slug ${p.slug} (a story and a mushaf page)`);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(out, 'stories'), { recursive: true });
  // The English edition has no narration, and shares the Arabic edition's picture files (../illustrations/, and the
  // link-preview pictures in /og/): its copy of public/ leaves them out.
  fs.cpSync(path.join(root, 'public'), out, { recursive: true, filter: src => !(EN && /[\\/]public[\\/](audio|illustrations|covers|pictures|og|mushaf)([\\/]|$)/.test(src)) });
  if (EN) {
    // Another language: its own manifest, or the English one in its language and direction.
    const own = path.join(root, 'i18n', LANG, 'manifest.webmanifest');
    if (XL && !fs.existsSync(own)) {
      const m = JSON.parse(fs.readFileSync(path.join(root, 'i18n/en/manifest.webmanifest'), 'utf8'));
      fs.writeFileSync(path.join(out, 'manifest.webmanifest'), JSON.stringify({ ...m, lang: LANG, dir: L.dir }, null, 2) + '\n');
    } else fs.copyFileSync(XL ? own : path.join(root, 'i18n/en/manifest.webmanifest'), path.join(out, 'manifest.webmanifest'));
    // Turkish, French... need letters (ğ ş İ œ) outside the font's Latin file: a Latin Extended file of the same font.
    if (L.latinExt) for (const f of fs.readdirSync(path.join(root, 'i18n/fonts')).filter(f => f.endsWith('.woff2'))) fs.copyFileSync(path.join(root, 'i18n/fonts', f), path.join(out, 'fonts', f));
  }

  const glossary = JSON.parse(rc('content/glossary.json')).words;
  const art = loadIllustrations(stories.concat(pages), croot);
  if (EN) for (const list of Object.values(art)) for (const f of list) f.dir = '../illustrations/';
  const glossUsed = {};
  const locate = EN ? null : makeLocator(JSON.parse(fs.readFileSync(path.join(root, 'content/words/quran.json'), 'utf8')).ayahs);
  let versesSeen = 0, versesFound = 0;
  // a mushaf page's verses are looked for in the page's own surahs first (the story's surah, then the one beginning on it)
  const pmapAll = JSON.parse(fs.readFileSync(path.join(root, 'data/mushaf-pages-madinah.json'), 'utf8'));
  const pageSurahs = s => { const [[s1], [s2]] = pmapAll[s.pg] || [[s.num], [s.num]]; const o = [s.num]; for (let x = s1; x <= s2; x++) if (!o.includes(x)) o.push(x); return o; };
  const index = [];
  const files = [];
  const mushaf = [];
  // Arabic: the front (scripts/front.mjs) opens an ayah's explanation by the ayah each verse line is keyed to
  const map = EN || !pages.length ? null : mushafMap(root), rekeyer = map && pageRekeyer(map);
  for (const s of stories.concat(pages)) {
    const narrFile = path.join(croot, 'content/narration', s.file.replace(/\.md$/, '.json'));
    const narration = fs.existsSync(narrFile) ? JSON.parse(fs.readFileSync(narrFile, 'utf8')) : null;
    const r0 = renderStory(s, narration, glossary, art[s.slug] || []), report = r0.report;
    // Share cards: each quoted verse points to its place in the mushaf (data-a), so a card prints the mushaf text.
    let html = r0.html;
    if (locate) { const a = annotateVerses(html, locate, s.pg ? pageSurahs(s) : s.num); html = a.html; versesSeen += a.seen; versesFound += a.found; }
    if (rekeyer && s.pg) html = rekeyer.rekey(s.pg, html);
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
    fs.writeFileSync(path.join(out, 'stories', `${s.slug}.html`), html + '\n' + renderSources(s, XL ? L : LANG));
    files.push(`stories/${s.slug}.html`);
    if (s.pg) mushaf.push({ slug: s.slug, name: s.name, sub: s.sub, num: s.num, pg: s.pg, juz: s.pjuz, ...(s.also ? { also: s.also } : {}), min: Math.max(2, Math.round(s.words / WPM)), m: 1 });
    else index.push({ slug: s.slug, title: s.title, name: s.name, sub: s.sub, num: s.num, ep: s.ep, lat: SURAH_EN[s.num] ? SURAH_EN[s.num].join(' ') : '', juz: s.juz, min: Math.max(2, Math.round(s.words / WPM)), audio: !!narration });
  }

  if (locate) {
    console.log(`  share cards: ${versesFound}/${versesSeen} quoted verses found in the mushaf`);
    if (versesFound < versesSeen * 0.98) throw new Error(`share cards: only ${versesFound}/${versesSeen} verses found in the mushaf text`);
  }
  if (rekeyer) console.log(`  mushaf: ${rekeyer.count.keyed} verse lines keyed to the ayah they quote, ${rekeyer.count.numbers} printed numbers corrected (${rekeyer.count.pages} pages)`);
  // Every glossary word must show up somewhere, or its match/surahs are wrong (or the story already explains it).
  const unused = glossary.filter(g => !glossUsed[g.id]).map(g => g.id);
  if (unused.length) throw new Error(`glossary words never marked: ${unused.join(', ')}. Fix "match"/"surahs", or drop the word if the story explains it.`);
  const gloss = Object.fromEntries(glossary.map(g => [g.id, { w: g.word, g: g.gloss, s: g.src, q: g.quote, r: g.ref }]));
  console.log(`  glossary: ${glossary.length} words marked in ${new Set(Object.values(glossUsed).flat()).size} stories`);

  // English edition: Saheeh International, one file per surah, for the ayah sheet (tap an ayah to see it whole).
  if (EN) {
    // (another language: its own published translation, content-<lang>/verses.json, in the same files)
    const sah = JSON.parse(fs.readFileSync(path.join(root, XL ? `content-${LANG}/${L.verses.file}` : 'content-en/saheeh.json'), 'utf8'));
    fs.mkdirSync(path.join(out, 'saheeh'), { recursive: true });
    sah.forEach((v, i) => { if (i) { fs.writeFileSync(path.join(out, 'saheeh', `${i}.json`), JSON.stringify(v)); files.push(`saheeh/${i}.json`); } });
  }

  // The word explorer (كلمات): its data files are fetched when the tab is first opened.
  files.push(...buildWords(croot, out));

  // قصص الأنبياء: its own files (prophets/, quran/) and its own script and styles.
  const surahSlug = {};
  for (const s of stories) if (!surahSlug[s.num] || s.ep < surahSlug[s.num].ep) surahSlug[s.num] = s;
  const pro = buildProphets(out, Object.fromEntries(Object.entries(surahSlug).map(([n, s]) => [n, s.slug])), croot);
  files.push(...pro.files);
  if (pro.stories.length) console.log(`  prophets: ${pro.stories.length} stories, ${pro.stories.reduce((n, s) => n + s.chapters.length, 0)} chapters, ${pro.stories.reduce((n, s) => n + s.words, 0)} words`);

  // ركن الصغار: kids/index.json and one file per story, fetched when the section is opened.
  const kids = enOn('kids') ? buildKids(out) : { files: [], list: [] }; // English edition: content-en/kids, once the kids UI is translated
  files.push(...kids.files);
  if (kids.list.length) console.log(`  kids: ${kids.list.length} stories, ${kids.list.reduce((n, k) => n + k.words, 0)} words`);

  // Daily tadabbur: a small index inside the shell, one file per journey fetched when opened.
  const tadabbur = loadTadabbur(croot);
  fs.mkdirSync(path.join(out, 'tadabbur'), { recursive: true });
  for (const [id, days] of Object.entries(tadabbur.files)) {
    fs.writeFileSync(path.join(out, 'tadabbur', `${id}.json`), JSON.stringify(days));
    files.push(`tadabbur/${id}.json`);
  }
  const tadabburData = JSON.stringify(tadabbur.index);
  console.log(`  tadabbur: ${tadabbur.total} days in ${tadabbur.index.journeys.length} journeys`);

  // «عجائب القرآن»: titles and teasers go in the page, the full texts in one file fetched when the section is opened.
  const won = buildWonders(croot, stories.map(s => ({ num: s.num, slug: s.slug, text: s.pg ? s.text : rc(`content/stories/${s.file}`) })));
  if (won.warnings.length) throw new Error(`content/wonders: ${won.warnings.length} verse spelling/tashkeel problems:\n  ${won.warnings.join('\n  ')}`);
  const wFull = {};
  for (const x of won.data.items) wFull[x.id] = { v: x.v, html: x.html, note: x.note, src: x.src };
  fs.writeFileSync(path.join(out, 'wonders.json'), JSON.stringify({ items: wFull }));
  files.push('wonders.json');
  const wonData = JSON.stringify({ cats: won.data.cats, levels: won.data.levels, film: won.data.film,
    items: won.data.items.map(x => ({ id: x.id, cat: x.cat, title: x.title, hook: x.hook, level: x.level, k: [...new Set(x.v.map(v => v.ref.replace(/ [^ ]+$/, '')))].join(' ') })) });
  console.log(`  wonders: ${won.data.items.length} entries in ${won.data.cats.length} categories`);

  // لطائف القرآن: a small summary inside the shell; the index and one file per surah are fetched when the section opens.
  const lataif = loadLataif(croot);
  fs.mkdirSync(path.join(out, 'lataif/s'), { recursive: true });
  fs.writeFileSync(path.join(out, 'lataif/index.json'), JSON.stringify(lataif.index));
  files.push('lataif/index.json');
  for (const [n, notes] of Object.entries(lataif.surahs)) { fs.writeFileSync(path.join(out, 'lataif/s', `${n}.json`), JSON.stringify(notes)); files.push(`lataif/s/${n}.json`); }
  const lataifData = JSON.stringify(lataif.data);
  console.log(`  lataif: ${lataif.data.total} notes on ${lataif.data.pages} mushaf pages`);

  // The second wave of sections: one data file each, fetched when the section opens; the hub list goes in the shell.
  const extra = loadExtra(croot);
  fs.mkdirSync(path.join(out, 'extra'), { recursive: true });
  for (const [id, d] of Object.entries(extra.files)) { fs.writeFileSync(path.join(out, 'extra', `${id}.json`), JSON.stringify(d)); files.push(`extra/${id}.json`); }
  const extraData = JSON.stringify(extra.hub);
  for (const x of extra.hub) console.log(`  ${x.id}: ${x.n} entries`);

  // One search for the whole app: titles of every entry in every section, fetched the first time the reader searches.
  // Rows are [title, line, link, section id]; the app names the section from its own hub, so English gets English names.
  // plain text: the English entries quote ayahs as {{2:286|text}} and italicise with *word*
  const cut = t => { t = String(t || '').replace(/\{\{[^|}]*\|([^}]*)\}\}/g, '“$1”').replace(/\{\{[^}]*\}\}/g, '').replace(/\*([^*]+)\*/g, '$1').replace(/\s+/g, ' ').trim(); return t.length > 110 ? t.slice(0, 108).replace(/\s\S*$/, '') + '…' : t; };
  const search = [];
  // The surah stories first, found by what they talk about (الحسد finds الفلق): the words that stand out in each story
  // (frequent in it, rare in the others), up to 30, as plain folded words. The app skips a story whose surah is already
  // in the results by its name.
  {
    const foldW = w => w.toLowerCase().replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ؤئ]/g, 'ء').replace(/^(وال|فال|بال|كال|لل|ال)/, '');
    const textOf = s => s.paras.flatMap(p => p.items ? p.items.flat() : p.segs).map(x => x.s).join(' ');
    const docs = stories.map(s => { const tf = new Map(); for (const w of textOf(s).split(/[^\p{L}]+/u)) { const f = foldW(w); if (f.length >= 3) tf.set(f, (tf.get(f) || 0) + 1); } return tf; });
    const df = new Map(); for (const tf of docs) for (const w of tf.keys()) df.set(w, (df.get(w) || 0) + 1);
    const N = docs.length, maxDf = Math.max(3, Math.round(N * 0.12));
    stories.forEach((s, i) => {
      const keys = [...docs[i]].filter(([w]) => df.get(w) <= maxDf && docs[i].get(w) >= 2).map(([w, n]) => [w, n * Math.log(N / df.get(w))]).sort((a, b) => b[1] - a[1]).slice(0, 30).map(x => x[0]);
      search.push([cut(s.title), cut(s.sub), '#' + s.slug, 'story', keys.join(' ')]);
    });
  }
  for (const p of pro.stories) search.push([cut(p.title || p.name), cut(p.tagline), '#p/' + p.id, 'prophets', p.id]); // the id (yusuf, musa) lets a Latin spelling find the prophet
  for (const x of extra.hub) { const d = extra.files[x.id]; if (d && Array.isArray(d.items)) for (const e of d.items) if (e.t) search.push([cut(e.t), cut(e.h), `#${x.id}/e/${e.id}`, x.id === 'shubuhat' && e.g === 'dakhil' ? 'dakhil' : x.id, ...(e.feel ? [cut(e.feel)] : [])]); } // feel: «آية لموقفك» is found by the feeling too (خايف من بكرة)
  for (const w of won.data.items) search.push([cut(w.title), cut(w.hook), '#wonders/' + w.id, 'wonders']);
  for (const e of lataif.index) search.push([cut(e[5]), '', '#lataif/l/' + e[0], 'lataif']);
  fs.writeFileSync(path.join(out, 'search.json'), JSON.stringify(search));
  files.push('search.json');
  console.log(`  search: ${search.length} entries`);

  // وضع المعلم: one lesson file per surah, checked against its story; the shell gets a small index.
  const teacher = loadTeacher(root);
  if (teacher.problems.length) throw new Error(`content/teacher: ${teacher.problems.length} problems:\n  ${teacher.problems.join('\n  ')}`);
  fs.mkdirSync(path.join(out, 'teacher'), { recursive: true });
  for (const [s, L] of Object.entries(teacher.files)) { fs.writeFileSync(path.join(out, 'teacher', `${s}.json`), JSON.stringify(L)); files.push(`teacher/${s}.json`); }
  const teacherData = JSON.stringify(teacher.index);
  console.log(`  teacher: ${teacher.index.length} lessons`);

  // The styles come in two files. The first (app.<version>.css, in the head) is what the first screen needs: the story
  // a visitor opens on is drawn with it alone. The rest (sections, languages...) is a second file named by its own
  // hash, linked at the end of the page just before the app's script: the story shows without waiting for it, and the
  // script (deferred) runs only once both are in, so the app itself never sees half its styles. Same order as one file.
  const cssHeadLen = rd('src/style.css').length;
  let css = rd('src/style.css') + '\n' + rd('src/tadabbur.css') + '\n' + rd('src/wonders.css') + '\n' + rd('src/prophets.css') + '\n' + rd('src/words.css') + '\n' + rd('src/lataif.css') + '\n' + rd('src/extra.css') + '\n' + rd('src/ulum.css') + '\n' + rd('src/wave4.css') + '\n' + rd('src/wave5.css') + '\n' + rd('src/rihla.css') + '\n' + rd('src/teacher.css') + '\n' + rd('src/classroom.css') + '\n' + rd('src/site.css') + '\n' + rd('src/platform.css') + ['mushaf', 'wave6', 'wave7', 'wave8', 'wave9', 'mathal', 'insan', 'ijaz', 'isr', 'sawa', 'limadha', 'kids', 'hawiya', 'share', 'carousel'].filter(m => enOn(m) || m === 'wave7' && enOn('wave9')).map(m => '\n' + rd(`src/${m}.css`)).join('') + '\n' + rd('src/desk.css');
  css += '\n' + rd('src/skin-kids.css') + '\n' + kidsCards(css);
  // Painted covers: every public/covers/<key>.webp is announced to art.js, which uses it instead of the drawn motif.
  const coverDir = path.join(root, 'public/covers');
  const covers = fs.existsSync(coverDir) ? fs.readdirSync(coverDir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort() : [];
  if (covers.length) console.log(`  covers: ${covers.length} painted covers`);
  const picDir = path.join(root, 'public/pictures');
  const pics = fs.existsSync(picDir) ? fs.readdirSync(picDir).filter(f => f.endsWith('.webp') && !f.startsWith('pc-')).map(f => f.slice(0, -5)).sort() : [];
  if (pics.length) console.log(`  pictures: ${pics.length} scene pictures`);
  const artJs = rd('src/art.js').replace('/*COVERS*/[]', () => JSON.stringify(covers)).replace('/*PICS*/[]', () => JSON.stringify(pics))
    .replace('src="covers/', () => EN ? 'src="../covers/' : 'src="covers/').replace('`pictures/${key}', () => EN ? '`../pictures/${key}' : '`pictures/${key}');
  const enJs = () => { const j = fs.readFileSync(path.join(root, 'i18n/en/en.js'), 'utf8'); return XL ? j.replace("'Saheeh International, '", () => JSON.stringify(L.verses.label + ', ')) : j; };
  const js = (EN ? enJs() + '\n' : '') + (XL ? `const LANG_OFF = ${JSON.stringify(langOff(rd('src/app.js'), extra.hub))};\n` : '') + artJs + '\n' + rd('src/count.js') + '\n' + rd('src/tadabbur.js') + '\n' + rd('src/wonders.js') + '\n' + rd('src/prophets.js') + '\n' + rd('src/words.js') + '\n' + rd('src/lataif.js') + '\n' + rd('src/extra.js') + '\n' + rd('src/ulum.js') + '\n' + rd('src/wave4.js') + '\n' + rd('src/wave5.js') + '\n' + OPT_MODS.map(m => enOn(m) ? (m === 'share' ? rd('src/vendor/qrcode.js') + '\n' : '') + rd(`src/${m}.js`) + '\n' : stub(m)).join('') + rd('src/site.js') + '\n' + rd('src/platform.js') + '\n' + rd('src/langs.js').replace('/*LANGS*/[]', () => JSON.stringify(langList())) + '\n' + rd('src/app.js') + '\n' + rd('src/desk.js');
  const cssLangAt = css.length; // what follows is the language's own styles (English and the others)
  if (EN) for (const f of fs.readdirSync(path.join(root, 'i18n/en')).filter(f => /^en.*\.css$/.test(f)).sort()) css += '\n' + fs.readFileSync(path.join(root, 'i18n/en', f), 'utf8');
  if (XL) {
    if (L.latinExt) css += '\n' + [400, 600, 700].map(w => `@font-face{font-family:"Vazirmatn";font-weight:${w};font-display:swap;src:url(fonts/vazirmatn-latinext-${w}.woff2) format("woff2");unicode-range:U+0100-024F,U+1E00-1EFF}`).join('\n');
    if (L.dir === 'rtl') css += '\n' + fs.readFileSync(path.join(root, 'i18n/rtl.css'), 'utf8');
    const own = path.join(root, 'i18n', LANG);
    if (fs.existsSync(own)) for (const f of fs.readdirSync(own).filter(f => f.endsWith('.css')).sort()) css += '\n' + fs.readFileSync(path.join(own, f), 'utf8');
  }
  // English edition: display texts that come from the build scripts themselves (section names, book names...) are
  // swapped by exact match from i18n/en/data.json, in every data file and in the data inside the page.
  let tadabburDataX = tadabburData, wonDataX = wonData, lataifDataX = lataifData, extraDataX = extraData;
  if (EN) {
    const dicts = dir => fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^data.*\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) : [];
    // another language: its own texts over the English ones (a text it has not translated yet stays English)
    const dict = Object.assign({}, ...dicts(path.join(root, 'i18n/en')), ...(XL ? dicts(path.join(root, 'i18n', LANG)) : []));
    // a scholar's book with its page ("ابن القيم، الفوائد، ج١ ص٣٠", see pageAr in scripts/extra.mjs): the book by the
    // dictionary, the page in Western digits
    const bookPage = v => { const m = /^(.+)، (?:ج([٠-٩]+) )?ص([٠-٩]+)$/.exec(v); if (!m || !Object.hasOwn(dict, m[1])) return v;
      const n = t => t.replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)); return `${dict[m[1]]}, ${m[2] ? `vol. ${n(m[2])}, ` : ''}p. ${n(m[3])}`; };
    const tr = v => typeof v === 'string' ? (Object.hasOwn(dict, v) ? dict[v] : bookPage(v)) : Array.isArray(v) ? v.map(tr) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tr(x)])) : v;
    const trJSON = t => JSON.stringify(tr(JSON.parse(t)));
    for (const f of files) if (f.endsWith('.json') && !/^(words|quran|saheeh)\//.test(f)) { const p = path.join(out, f); fs.writeFileSync(p, trJSON(fs.readFileSync(p, 'utf8'))); }
    tadabburDataX = trJSON(tadabburData); wonDataX = trJSON(wonData); lataifDataX = trJSON(lataifData); extraDataX = trJSON(extraData);
  }
  if (EN) { try { new vm.Script(js); } catch (e) { throw new Error(`${XL ? LANG : 'English'} edition: the page script does not compile after the i18n swaps (check quotes in i18n/${LANG}/*.js.json): ${e.message}`); } }
  const data = JSON.stringify(index);
  const mushafData = JSON.stringify(mushaf);
  // The page each surah begins on (Madinah mushaf), for the surah list of «مع المصحف».
  const pmap = JSON.parse(fs.readFileSync(path.join(root, 'data/mushaf-pages-madinah.json'), 'utf8'));
  const startData = JSON.stringify(mushaf.length ? Array.from({ length: 114 }, (_, i) => +Object.keys(pmap).find(pg => { const [[s1, a1], [s2]] = pmap[pg]; return (s1 === i + 1 && a1 === 1) || (s1 < i + 1 && s2 >= i + 1); })) : []);
  if (mushaf.length) console.log(`  mushaf: ${mushaf.length} pages read with the Madinah mushaf`);
  // The basic pages (about, sources, contact, privacy, terms): content/site.json, or content-en/site.json in English.
  const siteData = JSON.stringify(JSON.parse(rc('content/site.json')));
  const glossData = JSON.stringify(gloss);
  const version = crypto.createHash('sha256').update(css + js + data + mushafData + siteData + glossData + tadabburDataX + wonDataX + lataifDataX + extraDataX + teacherData + files.map(f => fs.readFileSync(path.join(out, f))).join('')).digest('hex').slice(0, 10);

  // og.json: what the Worker needs for a story's own address (/s/<slug>, see worker/page.js): its titles for the link
  // preview and the cover shown before the script loads. It is also the list of real slugs for the anonymous count.
  const P = L.page || LANGS.en.page;
  const toAr = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ogInfo = { site: P.site, storyOf: P.storyOf, first: index[0].slug, art: EN ? '../covers/' : 'covers/', covers: covers.filter(k => /^\d+$/.test(k)).map(Number),
    stories: Object.fromEntries(index.concat(mushaf).map(s => [s.slug, { n: s.num, t: s.title || s.name + ': صفحة ' + toAr(s.pg), h: s.pg ? (EN ? 'Page ' + s.pg : 'صفحة ' + toAr(s.pg)) : s.name, s: s.sub, ...(s.pg ? { pg: 1 } : {}) }])),
    // sections with an address of their own (/kids): the title, line and picture of their link preview
    pages: { ...(kids.list.length && P.kids ? { kids: { ...P.kids, img: 'kids' } } : {}) } };
  fs.writeFileSync(path.join(out, 'og.json'), JSON.stringify(ogInfo));
  // The app's own address opens a new visitor on the first story: its first lines are in the page from the start.
  const front = map ? buildFront({ root, out, map, stories: index, pages: mushaf, start: JSON.parse(startData), tadabbur: tadabbur.index, wonders: JSON.parse(wonData), lataif: lataif.data, hub: extra.hub,
    site: JSON.parse(siteData), gloss, covers, films: filmList(out, won.data.film), live: liveLangs().filter(k => k !== 'ar') }) : null;
  const page = pageBlock({ title: P.site, desc: P.desc, site: P.site, image: (EN ? '../' : '') + 'og/app.jpg',
    boot: bootOf(ogInfo, ogInfo.first, fs.readFileSync(path.join(out, 'stories', `${ogInfo.first}.html`), 'utf8')) });

  // The app's script and styles are files of their own, named by version (app.<version>.js / .css): the browser keeps
  // them until the next version, the page itself stays small, and the page's script policy (worker/csp.js) can allow
  // only scripts from the app's own address plus the few small scripts written in the page.
  const assets = EN ? `/${LANG}/` : '/';
  let appJs = `const STORIES = ${data};\nconst MUSHAF = ${mushafData};\nconst MUSHAF_START = ${startData};\nconst GLOSS = ${glossData};\n` +
    `const TADABBUR_DATA = ${tadabburDataX};\nconst WONDERS = ${wonDataX};\nconst LATAIF_DATA = ${lataifDataX};\nconst EXTRA_DATA = ${extraDataX};\n` +
    `const TEACHER_DATA = ${teacherData};\nconst SITE_DATA = ${siteData};\nconst VERSION = ${JSON.stringify(version)};\n// a shared link opens the app itself, also from classic.html\nconst PAGE_PATH = location.pathname.replace(/classic\\.html$/, '');\n` + js;
  // the language's own styles are in both: in the head for the first screen (a back arrow turned the other way...),
  // and again at their place in the second file, so that they still come after the sections' styles as before
  const cssHead = css.slice(0, cssHeadLen) + css.slice(cssLangAt), cssLate = css.slice(cssHeadLen);
  const lateName = `app.${crypto.createHash('sha256').update(cssLate).digest('hex').slice(0, 10)}.css`;
  let shell = rd('src/index.html')
    .replace('<!--page--><!--/page-->', () => page)
    .replaceAll('__ASSETS__', assets)
    .replace('__LATECSS__', () => lateName)
    .replaceAll('__VERSION__', version)
    .replace('/*LIVE*/["en"]', () => JSON.stringify(liveLangs().filter(k => k !== 'ar')));
  if (EN && !XL) {
    // Every UI text must be English: list what is left (code only; story and section data are checked by their own tools).
    const left = ['index.html', 'art.js', 'count.js', 'tadabbur.js', 'wonders.js', 'prophets.js', 'words.js', 'lataif.js', 'extra.js', 'ulum.js', 'wave4.js', 'wave5.js', 'app.js', 'site.js', 'platform.js', 'sw.js'].concat(OPT_MODS.filter(enOn).map(m => m + '.js'))
      .flatMap(f => leftovers(root, f, rd('src/' + f)));
    if (left.length) {
      fs.writeFileSync(path.join(croot, 'ui-arabic-left.txt'), left.map(l => l.join(':')).join('\n'));
      const msg = `English UI: ${left.length} code lines still hold Arabic (list in ${path.join(croot, 'ui-arabic-left.txt')})`;
      if (process.argv.includes('--strict')) throw new Error(msg); else console.warn('  WARNING ' + msg);
    }
  }
  if (XL) {
    // Another language: its language and direction on the page, and its own saved progress and settings
    // (the English edition prefixes every stored key with "en:"; this one with its own code).
    const fix = [['<html lang="en" dir="ltr">', `<html lang="${LANG}" dir="${L.dir}">`], ["return x==='qisas-lang'?x:'en:'+x", `return x==='qisas-lang'?x:'${LANG}:'+x`],
      ["$('gSrc').textContent = 'Saheeh International'", `$('gSrc').textContent = ${JSON.stringify(L.verses.label)}`]];
    // right to left: the ayah reference (93:1-2) after an Arabic-script surah name keeps its order
    if (L.dir === 'rtl') fix.push(["$('gRef').textContent = `${name(keys[0][0])} ${el.dataset.r}`", "$('gRef').textContent = `${name(keys[0][0])} \u2066${el.dataset.r}\u2069`"]);
    for (const [a, b] of fix) {
      if (!shell.includes(a) && !appJs.includes(a)) throw new Error(`${LANG} edition: "${a}" not found in the English shell; update the fix list in build.mjs`);
      shell = shell.split(a).join(b); appJs = appJs.split(a).join(b);
    }
    // Sections not translated yet: their files are left out (the page already switches them off, see LANG_OFF).
    const gone = new Set(langOff(rd('src/app.js'), extra.hub).flatMap(id => SECTION_FILES[id] || []));
    // extra/<id>.json and its parts (extra/<id>-*.json) belong to section <id>
    const keepExtra = f => L.sections === 'all' || L.sections.some(s => f === `extra/${s}.json` || f.startsWith(`extra/${s}-`));
    const drop = f => [...gone].some(g => g.endsWith('/') ? f.startsWith(g) : f === g) || (f.startsWith('extra/') && !keepExtra(f));
    for (const f of files.filter(drop)) fs.rmSync(path.join(out, f), { force: true });
    for (let i = files.length - 1; i >= 0; i--) if (drop(files[i])) files.splice(i, 1);
    for (const d of fs.readdirSync(out)) { const p = path.join(out, d); if (fs.statSync(p).isDirectory() && !fs.readdirSync(p, { recursive: true }).some(f => fs.statSync(path.join(p, f)).isFile())) fs.rmSync(p, { recursive: true }); }
    // the search lists only entries of sections; the ones switched off would only be hidden again by the page
    const sp = path.join(out, 'search.json');
    if (L.sections !== 'all') fs.writeFileSync(sp, JSON.stringify(JSON.parse(fs.readFileSync(sp, 'utf8')).filter(r => L.sections.includes(r[3]))));
    const n = translationGaps(LANG);
    if (n) console.log(`  ${LANG}: ${n} UI texts not translated yet (shown in English); list: node scripts/langs.mjs gaps ${LANG}`);
  }
  for (const f of fs.readdirSync(out)) if (/^app\.[0-9a-f]+\.(js|css)$/.test(f)) fs.rmSync(path.join(out, f));
  fs.writeFileSync(path.join(out, `app.${version}.js`), appJs);
  fs.writeFileSync(path.join(out, `app.${version}.css`), cssHead);
  fs.writeFileSync(path.join(out, lateName), cssLate);
  // The Arabic edition opens on the front; the app before it stays beside it as classic.html, for what the front shows
  // from it (the moving scenes, in a frame) or still leaves to it (ركن الصغار, وضع المعلم, #edit).
  if (front) {
    const FILM_CSS = 'html[data-film],html[data-film] body{height:auto;min-height:0;margin:0;padding:0;overflow:hidden;background:transparent}html[data-film] body *:not([data-stage],[data-stage-in],[data-stage] *){display:none!important}html[data-film] [data-stage-in]{display:block!important;margin:0!important;padding:0!important;max-width:none!important;width:auto!important;min-height:0!important;border:0!important;box-shadow:none!important;background:none!important;transform:none!important;animation:none!important}html[data-film] [data-stage]{margin:0 auto!important;border-radius:0!important;max-height:none!important}html[data-film] :is(.sn-shr,.sn-end-shr){display:none!important}';
    fs.writeFileSync(path.join(out, 'classic.html'), shell.replace('<!--/page-->', () => `<!--/page-->\n<script>${rd('src/classic.js').trim()}</script>\n<style>${FILM_CSS}</style>`));
    shell = front.shell.replace('<!--page--><!--/page-->', () => pageBlock({ title: P.site, desc: P.desc, site: P.site, image: 'og/app.jpg' }));
    console.log(`  front: ${front.files.length} data files, script ${front.kb.js} KB (index ${front.kb.meta} KB), styles ${front.kb.css} KB`);
  }
  fs.writeFileSync(path.join(out, 'index.html'), shell);
  // catalog.json: what the admin control panel (qisas-admin /control) lists: the doors and sections as the app shows
  // them, and every surah with its story slugs. Arabic edition only; the panel reads it from the live files.
  if (!EN) fs.writeFileSync(path.join(out, 'catalog.json'), JSON.stringify(catalog(rd('src/app.js'), extra.hub, stories)));

  // Offline from the first visit: the shell plus Juz Amma (where reading starts). Other stories, and each section's data
  // (wonders, prophets, lataif, tadabbur: about 1.3 MB a reader who came for one story may never open), are cached the
  // first time they are opened (src/sw.js).
  const first = new Set(stories.filter(s => s.juz === 30).map(s => s.slug));
  const shellFiles = front ? [front.jsName, front.cssName, 'front/amiri-quran.woff2', 'front/search.json', 'mushaf/names.woff2', 'mushaf/bsml.woff2', 'mushaf/l/j01.json', 'mushaf/f/001.woff2', 'mushaf/f/002.woff2', 'stories/al-fatiha-p1.html', 'stories/al-baqarah-p2.html'] : [`app.${version}.js`, `app.${version}.css`, lateName];
  const precache = ['./', ...shellFiles, 'manifest.webmanifest', ...fs.readdirSync(path.join(out, 'fonts')).filter(f => f.endsWith('.woff2') && !f.startsWith('baloo')).map(f => `fonts/${f}`),
    ...fs.readdirSync(path.join(out, 'icons')).map(f => `icons/${f}`), ...files.filter(f => first.has((f.split('/')[1] || '').replace(/\.(audio\.json|html)$/, '')))];
  // (a file a language left out is not precached)
  for (let i = precache.length - 1; i > 0; i--) if (!fs.existsSync(path.join(out, precache[i]))) precache.splice(i, 1);
  fs.writeFileSync(path.join(out, 'sw.js'), rd('src/sw.js').replace('__VERSION__', front ? version + front.jsName.slice(10, 14) + front.cssName.slice(10, 14) : version).replace('"__PRECACHE__"', JSON.stringify(precache)));

  const kb = f => Math.round(fs.statSync(path.join(out, f)).size / 1024);
  console.log(`built ${stories.length} stories${pages.length ? ` and ${pages.length} mushaf pages` : ''} into ${path.relative(root, out) || out} (shell ${kb('index.html')} KB, script ${kb(`app.${version}.js`)} KB, styles ${kb(`app.${version}.css`)} + ${kb(lateName)} KB, version ${version})`);
}

// The moving scenes, by section: [scene id, its title, the entry it belongs to ('' for none), its address in classic.html].
// Scenes of mathal and ijaz are drawn by the section's own script (FILMS), the others are listed in the section's data.
function filmList(dir, azwaj) {
  const o = {}, data = id => JSON.parse(fs.readFileSync(path.join(dir, 'extra', id + '.json'), 'utf8'));
  for (const id of ['fadl', 'insan', 'qadfaalt']) { const d = data(id); o[id] = d.films.map(f => { const e = d.items.find(i => i.id === f.e) || d.items.find(i => i.film === f.id); return [f.id, f.t, e ? e.id : '', `${id}/f/${f.id}`]; }); }
  for (const id of ['mathal', 'ijaz']) {
    const js = fs.readFileSync(path.join(root, `src/${id}.js`), 'utf8'), ids = new Set([...js.matchAll(/^\s*(?:FILMS\.|FILMS\[')([\w-]+)(?:'\])? = \{|^film\('([\w-]+)'/gm)].map(m => m[1] || m[2]));
    o[id] = data(id).items.filter(i => ids.has(i.film || i.id)).map(i => [i.film || i.id, i.t, i.id, `${id}/e/${i.id}`]);
    const got = new Set(o[id].map(x => x[0])); for (const x of ids) if (!got.has(x)) throw new Error(`src/${id}.js: scene ${x} belongs to no entry`);
  }
  if (azwaj) o.wonders = [[azwaj.id, azwaj.title, '', 'wonders/' + azwaj.id]];
  return o;
}

// The files each section owns (fetched only when it is opened), for an edition where the section is switched off.
const SECTION_FILES = { prophets: ['prophets/'], kids: ['kids/'], tadabbur: ['tadabbur/'], wonders: ['wonders.json'], lataif: ['lataif/'], teacher: ['teacher/'] };
// Another language: every section of the app that its "sections" (i18n/langs.json) does not name is switched off.
function langOff(appSrc, extraHub) {
  if (!XL || L.sections === 'all') return [];
  const ids = catalog(appSrc, extraHub, []).sections.map(s => s.id);
  return ids.filter(id => !L.sections.includes(id));
}
// The language switch: every live edition, with its link from this one.
function langList() {
  const here = LANG === 'ar' ? '' : '../';
  return liveLangs().map(k => ({ id: k, name: LANGS[k].native, dir: LANGS[k].dir, href: k === 'ar' ? (here || './') : `${here}${k}/index.html`, cur: k === LANG }));
}
// UI texts of i18n/en that this language has not translated yet.
export function translationGaps(lang, r = root) {
  let n = 0;
  for (const f of fs.readdirSync(path.join(r, 'i18n/en')).filter(f => /\.json$/.test(f) && !f.startsWith('_'))) {
    const en = JSON.parse(fs.readFileSync(path.join(r, 'i18n/en', f), 'utf8')), fx = path.join(r, 'i18n', lang, f);
    const own = fs.existsSync(fx) ? JSON.parse(fs.readFileSync(fx, 'utf8')) : Array.isArray(en) ? [] : {};
    if (Array.isArray(en)) { const have = new Set(own.map(p => p[0])); n += en.filter(p => !have.has(p[0])).length; }
    else n += Object.keys(en).filter(k => !Object.hasOwn(own, k)).length;
  }
  return n;
}

// The sections list and the doors are plain literals in src/app.js; they are read from there so the panel never
// drifts from the app.
export function catalog(appSrc, extraHub, stories) {
  const lit = name => {
    const a = appSrc.indexOf(`const ${name} = [`), b = appSrc.indexOf('\n];', a);
    if (a < 0 || b < 0) throw new Error(`catalog: const ${name} not found in src/app.js`);
    return appSrc.slice(a + `const ${name} = `.length, b + 2);
  };
  const hub = vm.runInNewContext(lit('HUB'), { EXTRA: { hub: extraHub } });
  const doors = vm.runInNewContext(lit('DOORS'), {});
  const used = new Set(doors.flatMap(d => d[3]));
  const ulumDoor = doors.find(d => d[0] === 'ulum');
  if (ulumDoor) ulumDoor[3].push(...hub.filter(x => !used.has(x.h)).map(x => x.h));
  const surahs = [];
  for (const s of stories) {
    let g = surahs.find(x => x.num === s.num);
    if (!g) surahs.push(g = { num: s.num, name: s.name, juz: s.juz, slugs: [], pages: !!s.pg });
    g.slugs.push(s.slug);
  }
  return {
    at: new Date().toISOString(),
    doors: doors.map(([id, t, s, list]) => ({ id, t, s, sections: list.filter(h => hub.some(x => x.h === h)) })),
    sections: hub.map(x => ({ id: x.h, t: x.t, s: x.s })),
    // every section file's own title (extra/<id>.json), for the panel's «تعديل النصوص»
    extra: Object.fromEntries((extraHub || []).map(x => [x.id, x.t])),
    surahs: surahs.sort((a, b) => a.num - b.num),
  };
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
