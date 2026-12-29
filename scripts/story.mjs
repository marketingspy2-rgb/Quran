// Turns a story markdown file into the data and HTML the app shows.
// The markdown is the small format used in content/stories:
//   > مسودة...            (draft line, dropped: the app shows its own)
//   # Title               (title)
//   first paragraph       (subtitle)
//   paragraphs            (**verse of this surah**, *verse quoted from elsewhere*)
//   <details> ... - source lines ... </details>

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = s => s.replace(/[&<>"]/g, c => ESC[c]);

// Letters only, no tashkeel or punctuation, so "«ودّعك»" and "ودعك" compare equal.
export const norm = s =>
  s.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '')
   .replace(/[^\p{L}\p{N}]/gu, '');

// Surah names as the stories use them, by number.
export const SURAH_NAMES = [, 'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
  'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
  'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
  'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
  'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
  'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
  'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
  'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
  'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
  'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
  'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
  'المسد', 'الإخلاص', 'الفلق', 'الناس'];

export const ORD = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة'];

// The juz a story is filed under: the juz where its surah ENDS (a surah that spans two juz is told whole there).
const JUZ_END = [[1, 1], [2, 3], [3, 4], [4, 6], [5, 7], [6, 8], [7, 9], [8, 10], [10, 11], [11, 12], [14, 13], [16, 14], [17, 15], [20, 16],
  [22, 17], [24, 18], [26, 19], [28, 20], [32, 21], [35, 22], [38, 23], [40, 24], [45, 25], [50, 26], [57, 27], [66, 28], [77, 29], [114, 30]];
// Madinah mushaf: juz 1 is pages 1-21, then every juz is 20 pages (juz 30 runs to 604).
export const juzOfPage = pg => pg <= 21 ? 1 : Math.min(30, Math.floor((pg - 22) / 20) + 2);
export const juzOf = num => JUZ_END.find(([last]) => num <= last)[1];
// Surahs that begin and end inside a mushaf page opened by another surah, with that page (Madinah mushaf).
// They have no page of their own, so the page that holds them stands for them too.
export const INSIDE_PAGE = { 84: 589, 88: 592, 90: 594, 93: 596, 94: 596, 96: 597, 99: 599, 101: 600, 102: 600, 104: 601, 105: 601, 107: 602, 108: 602, 110: 603, 111: 603, 113: 604, 114: 604 };

const toAr = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const HARAKAT =/[ً-ْٰٓ]/; // tashkeel, maddah above (طسٓمٓ), dagger alef

export function parseStory(md, file) {
  const m = file.match(/^(\d{3})-([a-z-]+?)(?:-(\d{1,2}))?\.md$/);
  if (!m) throw new Error(`${file}: name must look like 093-ad-duha.md or 002-al-baqarah-12.md`);
  const num = +m[1], ep = m[3] ? +m[3] : 0;
  if (!SURAH_NAMES[num]) throw new Error(`${file}: no surah ${num}`);
  if (ep > 12) throw new Error(`${file}: episode ${ep} has no ordinal`);
  const slug = file.replace(/\.md$/, '').replace(/^\d{3}-/, '');
  const name = SURAH_NAMES[num];

  const det = md.indexOf('<details>');
  const body = det < 0 ? md : md.slice(0, det);
  const tail = det < 0 ? '' : md.slice(det);

  const blocks = body.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean)
    .filter(b => !b.startsWith('>'));
  const h = blocks.shift();
  if (!h || !h.startsWith('# ')) throw new Error(`${file}: missing "# title"`);
  const heading = h.slice(2).trim();
  // An episode title names its episode; it must agree with the file number.
  const said = heading.match(/الحلقة (الحادية عشرة|الثانية عشرة|[^\s):،]+)/);
  if (ep && said && ORD.indexOf(said[1]) !== ep) throw new Error(`${file}: title episode "${said[1]}" does not match file number ${ep}`);
  if (!ep && said) throw new Error(`${file}: title names an episode but the file has no episode number`);
  const title = ep ? `${name}: الحلقة ${ORD[ep]}` : name;

  // Subtitle: the title's own tagline after ":" ("سورة البقرة (الحلقة الأولى): هدى للمتقين"),
  // else a short first line under the title (the Juz Amma style).
  let sub = heading.includes(':') ? heading.slice(heading.indexOf(':') + 1).replace(/الحلقة (الحادية عشرة|الثانية عشرة|\S+)/, '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim() : '';
  if (!sub && blocks[0] && !/^[#\-(*]|\*\*/.test(blocks[0]) && !blocks[0].includes('\n') && blocks[0].length <= 140) sub = blocks.shift();
  // Last resort: the verse range the title gives ("(الآيات 1 إلى 29)").
  const range = heading.match(/\(الآيات (\d+) إلى (\d+)\)/);
  if (!sub && range) sub = `الآيات ${toAr(range[1])} إلى ${toAr(range[2])}`;

  const { paras, sources, words } = parseBlocks(blocks, tail, file);
  return { file, slug, num, ep, juz: juzOf(num), title, name, sub, paras, sources, words };
}

// English edition (content-en/stories, same file names): "# Ad-Duha" or "# Al-Baqarah: Episode 3: tagline".
// Ayahs are written as {{93:3|exact Saheeh International words}} (checked by the translation tools).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const SURAH_EN = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../content-en/surahs.json'), 'utf8'));
// Translated editions (English, and the languages built on it): `lang` (from i18n/langs.json) gives the word for
// "Episode", the "Ayahs X to Y" pattern of a heading, and the surah names (default: the English ones).
const EN_LANG = { episode: 'Episode', ayahs: 'Ayahs? (\\d+) to (\\d+)', ayahsText: 'Ayahs $1 to $2' };
export function parseStoryEn(md, file, lang = EN_LANG, names = SURAH_EN) {
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = file.match(/^(\d{3})-([a-z-]+?)(?:-(\d{1,2}))?\.md$/);
  if (!m) throw new Error(`${file}: name must look like 093-ad-duha.md or 002-al-baqarah-12.md`);
  const num = +m[1], ep = m[3] ? +m[3] : 0;
  if (!names[num]) throw new Error(`${file}: no surah ${num}`);
  const slug = file.replace(/\.md$/, '').replace(/^\d{3}-/, '');
  const name = names[num][0];
  const det = md.indexOf('<details>');
  const body = det < 0 ? md : md.slice(0, det), tail = det < 0 ? '' : md.slice(det);
  const blocks = body.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).filter(b => !b.startsWith('>'));
  const h = blocks.shift();
  if (!h || !h.startsWith('# ')) throw new Error(`${file}: missing "# title"`);
  const heading = h.slice(2).trim();
  const said = heading.match(new RegExp(reEsc(lang.episode) + ' (\\d+)'));
  if (ep && (!said || +said[1] !== ep)) throw new Error(`${file}: title must say "${lang.episode} ${ep}"`);
  if (!ep && said) throw new Error(`${file}: title names an episode but the file has no episode number`);
  const title = ep ? `${name}: ${lang.episode} ${ep}` : name;
  let sub = heading.replace(/^[^:]*:?/, '').replace(new RegExp('^\\s*' + reEsc(lang.episode) + ' \\d+\\s*:?'), '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  if (!sub && blocks[0] && !/^[#\-(*]|\*\*|\{\{/.test(blocks[0]) && !blocks[0].includes('\n') && blocks[0].length <= 160) sub = blocks.shift();
  const range = heading.match(new RegExp('\\(' + lang.ayahs + '\\)', 'i'));
  if (!sub && range) sub = lang.ayahsText.replace('$1', range[1]).replace('$2', range[2]);
  const { paras, sources, words } = parseBlocks(blocks, tail, file);
  return { file, slug, num, ep, juz: juzOf(num), title, name, sub, paras, sources, words, en: true };
}

// Paragraphs, lists, notes and the sources list of one story (or one mushaf page).
function parseBlocks(blocks, tail, file) {
  const paras = blocks.map((b, i) => {
    if (/^#{2,3} /.test(b)) return { k: 'h', segs: inline(b.replace(/^#+ /, ''), file) };
    const lines = b.split('\n').map(l => l.trim());
    if (lines.every(l => l.startsWith('- '))) return { k: 'ul', items: lines.map(l => inline(l.slice(2), file)) };
    if (lines.every(l => /^\d+\. /.test(l))) return { k: 'ol', items: lines.map(l => inline(l.replace(/^\d+\. /, ''), file)) };
    if (/^(#|-|\d+\.|<)/.test(b)) throw new Error(`${file}: unexpected block ${i}: ${b.slice(0, 40)}`);
    const one = b.replace(/\s*\n\s*/g, ' ');
    if (/^\(/.test(one) && /\)\.?$/.test(one)) return { k: 'note', segs: inline(one, file) };
    return { k: 'p', segs: inline(one, file) };
  });

  const sources = [...tail.matchAll(/^- (.+)$/gm)].map(x => x[1].trim());
  // The smooth narration's sources: "1. **point.** who said it: «their words»", numbered in the order the marks
  // appear, then plain paragraphs (pages it links to, the writer's own reflections, what was left out on purpose).
  const srcItems = [...tail.matchAll(/^(\d{1,3})\. (.+)$/gm)].map(x => ({ n: +x[1], s: x[2].trim() }));
  const srcNotes = srcItems.length ? tail.replace(/<\/?details>|<summary>.*?<\/summary>/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(b => b && !/^\d{1,3}\. /.test(b)) : [];
  if (tail && !sources.length && !srcItems.length) throw new Error(`${file}: sources block is empty`);
  srcItems.forEach((it, i) => { if (it.n !== i + 1) throw new Error(`${file}: source ${it.n} should be number ${i + 1}`); });

  const segs = paras.flatMap(p => p.items ? p.items.flat() : p.segs);
  const words = segs.reduce((n, s) => n + s.s.split(/\s+/).filter(Boolean).length, 0);
  for (const s of segs) if (s.m && !srcItems.some(it => it.n === s.m)) throw new Error(`${file}: mark {${s.m}} has no source ${s.m}`);

  return { paras, sources, words, srcItems, srcNotes };
}

const fromAr = t => +t.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

// A surah told page by page with the Madinah mushaf: content/pages/NNN-slug.md, one
// "## صفحة ٣٧٧: من الآية ١ إلى الآية ١٣" section per mushaf page, each with its own <details> sources.
// Every page becomes its own entry (slug "an-naml-p377"), so progress, notes and links work per page.
export function parsePages(md, file) {
  const m = file.match(/^(\d{3})-([a-z-]+)\.md$/);
  if (!m) throw new Error(`${file}: name must look like 027-an-naml.md`);
  const num = +m[1], name = SURAH_NAMES[num];
  if (!name) throw new Error(`${file}: no surah ${num}`);
  const parts = md.split(/^(?=## صفحة )/m);
  if (!/^\s*(>.*\n\s*)*# /.test(parts[0])) throw new Error(`${file}: missing "# title" before the first page`);
  const pages = parts.slice(1).map((sec, i) => {
    const nl = sec.indexOf('\n');
    const head = sec.slice(3, nl).trim();
    const hm = head.match(/^صفحة ([٠-٩]+)\s*:\s*(.+)$/);
    if (!hm) throw new Error(`${file}: page heading must look like "## صفحة ٣٧٧: من الآية ١ إلى الآية ١٣", got "${head}"`);
    const pg = fromAr(hm[1]);
    if (pg < 1 || pg > 604) throw new Error(`${file}: no mushaf page ${pg}`);
    const rest = sec.slice(nl + 1);
    const det = rest.indexOf('<details>');
    const body = det < 0 ? rest : rest.slice(0, det), tail = det < 0 ? '' : rest.slice(det);
    const blocks = body.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean).filter(b => !b.startsWith('>'));
    const { paras, sources, words, srcItems, srcNotes } = parseBlocks(blocks, tail, `${file} page ${pg}`);
    const slug = `${m[2]}-p${pg}`;
    return { file, slug, num, ep: i + 1, pg, pjuz: juzOfPage(pg), juz: juzOf(num), title: `${name}: صفحة ${toAr(pg)}`, name, sub: hm[2].trim(), paras, sources, srcItems, srcNotes, words, text: body.replace(/\[([^\[\]{}*]+)\]\{\d{1,3}\}/g, '$1') };
  });
  if (!pages.length) throw new Error(`${file}: no "## صفحة" sections`);
  pages.forEach((p, i) => { if (i && p.pg !== pages[i - 1].pg + 1) throw new Error(`${file}: page ${p.pg} does not follow page ${pages[i - 1].pg}`); });
  return pages;
}

// An English ayah quoted alone often opens a speech that a later ayah closes (Saheeh International: Say, "He is
// Allah, [who is] One,): close what this part opens, and open what it closes, so no quotation mark is left hanging.
export function closeQuotes(s) {
  const n = (s.match(/"/g) || []).length;
  if (n % 2 === 0) return s;
  // the first mark opens a speech when words lead into it (Say, "… / he said, "…), else the part began inside one
  const before = s.slice(0, s.indexOf('"')).trim();
  const opens = !before || /[,:]$/.test(before) || /\b(say|said|says|saying|ask|asked|call|called|cried|replied|answered)$/i.test(before);
  return opens ? s.replace(/\s*$/, '"') : '"' + s;
}

// Split one paragraph into text / verse (** with tashkeel) / bold (** without) / quote (*) segments.
// English: {{ref|text}} is a verse, *italic* a transliterated word, **bold** emphasis.
function inline(p, file) {
  const out = [];
  // [phrase]{n}: a phrase of the smooth narration that source n (the page's numbered «المصادر» list) supports.
  const re = /\{\{([0-9:,\-]+)\|([^{}]+)\}\}|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*|\[([^\[\]{}*]+)\]\{(\d{1,3})\}/g;
  let last = 0, x;
  while ((x = re.exec(p))) {
    if (x.index > last) out.push({ t: 'text', s: p.slice(last, x.index) });
    if (x[5] != null) out.push({ t: 'text', s: x[5], m: +x[6] });
    else if (x[1] != null) out.push({ t: 'verse', s: closeQuotes(x[2].trim()), r: x[1] });
    else if (x[3] != null && !HARAKAT.test(x[3])) out.push({ t: 'bold', s: x[3].trim() });
    else if (x[4] != null && /[A-Za-z]/.test(x[4])) out.push({ t: 'em', s: x[4].trim() });
    else if ((x[1] = x[3]) != null) {
      // A lone " * " inside a verse run separates two verses; show it the way the other stories do.
      out.push(HARAKAT.test(x[1]) ? { t: 'verse', s: x[1].trim().replace(/\s+\*\s+/g, '، ') } : { t: 'bold', s: x[1].trim() });
    } else out.push({ t: 'quote', s: x[4].trim() });
    last = re.lastIndex;
  }
  if (last < p.length) out.push({ t: 'text', s: p.slice(last) });
  if (out.some(s => s.t === 'text' && s.s.includes('*'))) throw new Error(`${file}: unbalanced * in: ${p.slice(0, 60)}`);
  return out;
}

// Longest common subsequence over normalized words. Returns map storyWordIndex -> narrationWordIndex.
function align(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  const L = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      L[i * w + j] = a[i] && a[i] === b[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  const map = new Map();
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] && a[i] === b[j]) { map.set(i, j); i++; j++; }
    else if (L[(i + 1) * w + j] >= L[i * w + j + 1]) i++;
    else j++;
  }
  return map;
}

// Word key for the glossary: letters only, with alef forms, ى and ة folded.
export const wordKey = s => norm(s).replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء');
// Rough stem for "does the prose already talk about this word": no و/ف/ال in front, no tanween alef at the end.
const stemKey = k => k.replace(/^(وال|فال|بال|لل|ال|و|ف)(?=.{3,})/, '').replace(/^ال(?=.{3,})/, '').replace(/(?<=.{3})ا$/, '');

// Which glossary words this story marks: words for this surah, minus any the story's own prose already
// mentions (it explains them there). Returns Map wordKey -> entry id.
function glossFor(story, glossary) {
  const map = new Map();
  if (!glossary) return map;
  const prose = wordKey(story.paras.flatMap(p => p.items ? p.items.flat() : p.segs).filter(s => s.t === 'text').map(s => s.s).join(''));
  for (const g of glossary) {
    if (g.surahs && !g.surahs.includes(story.num) && !(story.also || []).some(a => g.surahs.includes(a.num))) continue;
    for (const m of g.match) { const k = wordKey(m); if (!prose.includes(stemKey(k))) map.set(k, g.id); }
  }
  return map;
}

// Render the story body. With narration, every narrated word gets data-w (its index in
// the narration timing) and every recited verse gets data-v, so the player can light them.
// With a glossary, the first time a listed hard word appears in a verse it becomes tappable (data-g).

// Ayah numbers for a paragraph that is only a verse of the story's own surah: the verse is matched letter by letter
// (no tashkeel, one hamza/alif form) against content/words/quran.json. A whole ayah, a run of ayat, or part of one ayah.
let QK = null;
const akey = s => norm(s).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '');
function quranKeys() {
  if (!QK) QK = JSON.parse(fs.readFileSync(new URL('../content/words/quran.json', import.meta.url), 'utf8')).ayahs.map(a => a.map(akey));
  return QK;
}
// «مع المصحف»: a quote «…» in a page's explanation that is the Quran's own words gets class "qv" (its own colour in
// the ayah popup). Two words or more: anywhere in the Quran; one word: only when the page's surah has it, so a
// commentator's single word is not taken for a verse.
// The new pages (their sources close with the line OURS) speak of the page's own ayat, and tell what the Prophet ﷺ and his
// companions said: «الله أكبر» or «من هذا؟» in a story stays the speaker's. There a quote is a verse when the page's own
// ayat have it (a letter joined to its first word may be left out: «أولي الألباب» of «لأولي الألباب»), when it is four words
// or more of any ayah, or when content/pages-qv.tsv names it (page TAB words: a short verse of another page). With a dash
// before the words the line says the opposite: a speaker's words on that page that its ayat happen to have («لا», «الماء»).
const OURS = 'الأمثلة من حياتنا اليوم من عندنا، وليست منقولة عن المفسرين.';
let QW = null;
const qkey = t => t.split(/\s+/).map(akey).filter(Boolean);
function quranWords() {
  if (QW) return QW;
  const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const W = JSON.parse(read('content/words/quran.json')).ayahs.map(s => s.map(a => ` ${qkey(a).join(' ')} `));
  const range = JSON.parse(read('data/mushaf-pages-madinah.json')), named = {}, spoken = {};
  for (const l of read('content/pages-qv.tsv').split('\n')) { const [pg, t] = l.split('\t'), by = t && t[0] === '-' ? spoken : named; if (t) (by[pg] = by[pg] || new Set()).add(qkey(t.replace(/^-/, '')).join(' ')); }
  const page = pg => { const [[s1, a1], [s2, a2]] = range[pg]; let out = []; for (let s = s1; s <= s2; s++) out = out.concat(W[s - 1].slice(s === s1 ? a1 - 1 : 0, s === s2 ? a2 : undefined)); return out.join('|'); };
  return QW = { all: W.map(s => s.join('|')).join('|'), by: W.map(s => s.join('|')), page, named, spoken };
}
const JOINED = /(?:^| )(?:[وف]?(?:ال|لل|[بلك]ال|[بلك])?)$/;
export function markQuran(html, surah, pg) {
  const Q = quranWords(), own = pg && Q.page(pg);
  const onPage = k => { for (let i = own.indexOf(k + ' '); i >= 0; i = own.indexOf(k + ' ', i + 1)) if (JOINED.test(own.slice(Math.max(0, i - 5), i))) return true; return false; };
  return html.replace(/«([^«»<>]+)»/g, (m, q) => {
    const w = qkey(q), k = w.join(' ');
    if (!w.length || (Q.spoken[pg] && Q.spoken[pg].has(k))) return m;
    const hit = pg ? onPage(k) || (w.length > 3 && Q.all.includes(` ${k} `)) || !!(Q.named[pg] && Q.named[pg].has(k))
      : (w.length > 1 ? Q.all : Q.by[surah - 1] || '').includes(` ${k} `);
    return hit ? `<span class="qv">«${q}»</span>` : m;
  });
}
// Returns { from, to } (1-based ayah numbers) or null. `after` prefers the first match after the last one numbered,
// so a repeated ayah (فبأي آلاء ربكما تكذبان) gets the number of the place the story has reached.
export function findAyat(surah, text, after = 0) {
  const A = quranKeys()[surah - 1], t = akey(text);
  if (!A || t.length < 4) return null;
  const hits = [];
  for (let i = 0; i < A.length; i++) {
    let c = '';
    for (let j = i; j < A.length && c.length < t.length; j++) { c += A[j]; if (c === t) { hits.push({ from: i + 1, to: j + 1 }); break; } }
  }
  if (!hits.length) for (let i = 0; i < A.length; i++) if (t.length >= 8 && A[i].includes(t)) hits.push({ from: i + 1, to: i + 1, part: true });
  return hits.find(h => h.from > after) || hits[0] || null;
}
const ayahMark = n => `<span class="anum" aria-label="آية ${toAr(n)}">${toAr(n)}</span>`;

const COND = /^(وللي جاي من قصة|ولو كنت ماشي معنا بالترتيب|Coming from the story of |If you['’]re reading in order,)/;
// The writers' notes on the mushaf pages say, after each link or explanation that is not from the three tafsirs,
// where it comes from, and end with «ملاحظة تحريرية تحتاج مراجعة» (team words). The reader sees the note with a plain
// label instead: «تأمّل منّا» for a reflection or a link of ours, «من وين هذا؟» for the rest (a source detail).
const ED_TAIL = /\.?\s*ملاحظة تحريرية تحتاج مراجعة\s*\)/;
const TADABBUR = /من التدبر|تدبر|من الكاتب|تقريب|تمثيل|مثال|من عندنا|استنباط|ربط|تأمل/;
export function readerNote(p) {
  const fix = segs => {
    const all = segs.map(s => s.s).join('');
    if (!ED_TAIL.test(all)) return null;
    const out = segs.map(s => ({ ...s }));
    const first = out.find(s => s.t === 'text'), last = [...out].reverse().find(s => s.t === 'text');
    const head = first && first.s.match(/\(ملاحظة([^:]{0,60}):\s*/);
    if (!head || !last || !ED_TAIL.test(last.s)) return null;
    // «(ملاحظة تحذيرية: …» or «(ملاحظة، ملاحظة علمية حديثة…: …»: a warning to the reader
    const kind = head[1].trim() ? 'pv' : TADABBUR.test(all) ? 'tm' : 'pv';
    const label = head[1].trim() ? 'تنبيه: ' : kind === 'tm' ? 'تأمّل منّا: ' : 'من وين هذا؟ ';
    first.s = first.s.replace(head[0], p.k === 'note' ? label : '(' + label);
    last.s = last.s.replace(ED_TAIL, p.k === 'note' ? '.' : ')');
    return { segs: out, kind };
  };
  if (p.k !== 'note' && p.k !== 'p') return p;
  const r = fix(p.segs);
  return r ? { ...p, segs: r.segs, tm: p.k === 'note' ? r.kind : undefined } : p;
}

export function renderStory(story, narration, glossary, figures = []) {
  let wmap = null, vmap = null, wi = 0;
  const report = { words: 0, matched: 0, verses: 0, versesMatched: 0, glossed: [] };
  const gmap = glossFor(story, glossary), gused = new Set();
  const glossHTML = text => !gmap.size ? esc(text) : text.split(/(\s+)/).map(tok => {
    const id = gmap.get(wordKey(tok));
    if (!id || gused.has(id)) return esc(tok);
    gused.add(id); report.glossed.push(id);
    const lead = tok.match(/^[^\p{L}]*/u)[0], tail = tok.match(/[^\p{L}\p{M}]*$/u)[0];
    const core = tok.slice(lead.length, tok.length - tail.length);
    return `${esc(lead)}<span class="g" data-g="${id}" role="button" tabindex="0">${esc(core)}</span>${esc(tail)}`;
  }).join('');
  if (narration) {
    const storyWords = [];
    for (const p of story.paras) for (const s of (p.items ? p.items.flat() : p.segs)) if (s.t === 'text') for (const tok of s.s.split(/\s+/).filter(Boolean)) storyWords.push(norm(tok));
    wmap = align(storyWords, narration.words.map(w => norm(w[3])));
    report.words = narration.words.length; report.matched = wmap.size;
    const used = new Set();
    vmap = s => {
      const k = narration.verses.findIndex((v, i) => !used.has(i) && norm(v) === norm(s));
      if (k >= 0) used.add(k);
      return k;
    };
  }
  const segHTML = segs => segs.map(s => {
    if (s.t === 'bold') return `<strong>${esc(s.s)}</strong>`;
    if (s.t === 'em') return `<em>${esc(s.s)}</em>`;
    if (s.r) return `<span class="v" data-r="${s.r}" role="button" tabindex="0">${esc(s.s)}</span>`;
    if (s.t !== 'text') {
      const cls = s.t === 'verse' ? 'v' : 'v q';
      const k = vmap ? vmap(s.s) : -1;
      if (vmap) { report.verses++; if (k >= 0) report.versesMatched++; }
      return `<span class="${cls}"${k >= 0 ? ` data-v="${k}"` : ''}>${s.t === 'verse' ? glossHTML(s.s) : esc(s.s)}</span>`;
    }
    if (s.m) return `<a class="sm" href="#src-${s.m}" data-s="${s.m}">${esc(s.s)}</a>`;
    if (!wmap) return esc(s.s);
    return s.s.split(/(\s+)/).map(tok => {
      if (!tok || /^\s+$/.test(tok)) return tok;
      const j = wmap.get(wi++);
      return j == null ? esc(tok) : `<span class="w" data-w="${j}">${esc(tok)}</span>`;
    }).join('');
  }).join('');
  // A paragraph that is only a verse of this surah reads as one recited passage: its ayah number(s) follow the words,
  // and consecutive verse paragraphs are joined below into one passage.
  let lastAyah = 0;
  const ayahPara = p => {
    if (p.k !== 'p' || !p.segs || story.lang === 'en') return null;
    const v = p.segs.filter(x => x.t === 'verse' && !x.r);
    if (v.length !== 1 || p.segs.some(x => x.t !== 'verse' && (x.t !== 'text' || x.s.replace(/[.،:؛!؟«»"\s]/g, '')))) return null;
    const hit = findAyat(story.num, v[0].s, lastAyah);
    if (!hit) return null;
    lastAyah = hit.to;
    const seg = v[0];
    let inner;
    if (hit.to === hit.from) inner = segHTML([seg]) + '\u00A0' + ayahMark(hit.from);
    else {
      // Split the verse at each ayah's end so every number sits where its ayah ends.
      const toks = seg.s.split(/\s+/).filter(Boolean), keys = quranKeys()[story.num - 1];
      const parts = []; let cur = [], acc = '', a = hit.from, want = keys[a - 1];
      for (const tok of toks) {
        cur.push(tok); acc += akey(tok);
        if (acc === want && a <= hit.to) { parts.push({ s: cur.join(' ').replace(/[،,]$/, ''), n: a }); cur = []; acc = ''; a++; want = keys[a - 1]; }
      }
      if (cur.length || parts.length !== hit.to - hit.from + 1) inner = segHTML([seg]) + '\u00A0' + ayahMark(hit.to);
      else inner = parts.map(x => segHTML([{ ...seg, s: x.s }]) + '\u00A0' + ayahMark(x.n)).join(' ');
    }
    return `<p class="ayah">${inner}</p>`;
  };
  const ours = story.pg && (story.srcNotes || []).includes(OURS);
  const html = story.paras.map(p0 => {
    const p = readerNote(p0);
    if (p.k === 'h') return `<h2>${segHTML(p.segs)}</h2>`;
    const ap = ayahPara(p);
    if (ap) return ap;
    if (p.k === 'ul' || p.k === 'ol') return `<${p.k}>${p.items.map(it => `<li>${segHTML(it)}</li>`).join('')}</${p.k}>`;
    // «وللي جاي من قصة…»: a paragraph written for the reader who has just come from the story before this one.
    // The app shows it only to them (src/app.js); someone who opened this story from a link never sees it.
    const cond = p.k === 'p' && p.segs[0] && p.segs[0].t === 'text' && COND.test(p.segs[0].s.trimStart());
    const body = story.pg ? markQuran(segHTML(p.segs), story.num, ours && story.pg) : segHTML(p.segs);
    return `<p${p.k === 'note' ? ` class="note${p.tm ? ' ' + p.tm : ''}"` : cond ? ' class="cond"' : ''}>${body}</p>`;
  });
  // Illustrations (content/illustrations.json): each figure sits right after the paragraph it belongs to.
  for (const f of [...figures].sort((a, b) => b.at - a.at)) html.splice(f.at + 1, 0, figureHTML(f));
  // Consecutive verse paragraphs become one passage (the ayah numbers keep them apart).
  for (let i = html.length - 1; i > 0; i--)
    if (html[i].startsWith('<p class="ayah">') && html[i - 1].startsWith('<p class="ayah">'))
      html.splice(i - 1, 2, html[i - 1].slice(0, -4) + ' ' + html[i].slice('<p class="ayah">'.length));
  // The closing reflective question (last paragraph ending in "؟") reads as the story's last beat.
  for (let i = html.length - 1; i >= Math.max(0, html.length - 3); i--) {
    if (/[؟?]\s*<\/p>$|[؟?]<\/span><\/p>$/.test(html[i])) { html[i] = html[i].replace(/^<p>/, '<p class="end">'); break; }
  }
  return { html: html.join('\n'), report };
}

// One illustration. Width/height are given so the page never jumps while it loads.
export function figureHTML(f) {
  return `<figure class="art"><img src="${f.dir || 'illustrations/'}${esc(f.file)}" alt="${esc(f.alt)}" width="1280" height="720" loading="lazy" decoding="async">${f.caption ? `<figcaption>${esc(f.caption)}</figcaption>` : ''}</figure>`;
}

// Where each illustration of a story goes: "after" is a few words copied from the paragraph it follows
// (tashkeel and punctuation ignored). It must match exactly one paragraph, so a story edit can't silently move a picture.
export function placeFigures(story, list) {
  const texts = story.paras.map(p => norm((p.items ? p.items.flat() : p.segs).map(s => s.s).join(' ')));
  return list.map(f => {
    // "heading": the picture opens that section (exact heading text); "after": a few words of a paragraph.
    const key = norm(f.heading || f.after || '');
    const hits = key ? texts.map((t, i) => (f.heading ? story.paras[i].k === 'h' && t === key : t.includes(key)) ? i : -1).filter(i => i >= 0) : [];
    if (hits.length !== 1) throw new Error(`illustrations: ${f.file} in ${story.slug}: "${f.heading ? 'heading' : 'after'}" matches ${hits.length} paragraphs (needs exactly 1): ${f.heading || f.after}`);
    return { ...f, at: hits[0] };
  });
}

// lang: 'ar', or a translated edition's entry of i18n/langs.json (the English one by default for 'en').
const EN_SOURCES = { sourcesLabel: 'Sources', sourcesNote: 'English meanings of the ayahs: Saheeh International. Every other quotation (scholars, hadith) is our own translation of the Arabic.' };
export function renderSources(story, lang = 'ar') {
  if (story.srcItems && story.srcItems.length) {
    const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    return `<details class="sources"><summary>المصادر</summary><ol class="src-n">${story.srcItems.map(it => `<li id="src-${it.n}">${md(it.s)} <a class="src-back" href="#" data-s="${it.n}" aria-label="ارجع لمكانها في الصفحة">↩︎</a></li>`).join('')}</ol>${story.srcNotes.map(p => `<p class="src-x">${md(p)}</p>`).join('')}</details>`;
  }
  if (!story.sources.length) return '';
  const md = s => esc(s).replace(/\{\{[0-9:,\-]+\|([^{}]+)\}\}/g, '“$1”').replace(/\*([^*]+)\*/g, '<em>$1</em>');
  const L = lang === 'en' ? EN_SOURCES : lang && typeof lang === 'object' ? lang : null;
  // A translated edition says once, under every story, where the ayahs' meanings come from.
  const extra = L ? [L.sourcesNote] : [];
  return `<details class="sources"><summary>${L ? esc(L.sourcesLabel) : 'المصادر'}</summary><ul>${story.sources.concat(extra).map(s => `<li>${L ? md(s) : esc(s)}</li>`).join('')}</ul></details>`;
}
