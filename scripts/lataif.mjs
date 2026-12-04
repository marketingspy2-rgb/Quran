// لطائف القرآن: reads content/lataif/lataif.json and prepares what the app ships.
// The content file is made by the writing tools (see content/lataif/README.md); reviewer flags stay in it and are never shipped.
import fs from 'node:fs';
import path from 'node:path';
import { checkPiece } from './saheeh.mjs';

export const TYPES = [
  { k: 'kalima', t: 'سر الكلمة', d: 'ليش هالكلمة بالذات وما جات غيرها', h: 18 },
  { k: 'taqdim', t: 'تقديم وتأخير', d: 'ليش تقدّم هذا وتأخّر ذاك', h: 262 },
  { k: 'khitam', t: 'ختام الآية', d: 'ليش ختمت الآية بهالكلمات', h: 205 },
  { k: 'mutashabih', t: 'آيتان متشابهتان', d: 'آيتين شبه بعض، وش سر الفرق', h: 172 },
  { k: 'sabab', t: 'سبب النزول', d: 'الموقف اللي نزلت فيه الآية', h: 38 },
  { k: 'nahw', t: 'لمسة نحوية', d: 'حرف أو تركيب صغير يغيّر المعنى', h: 330 },
  { k: 'hadhf', t: 'ذكر وحذف', d: 'ليش انحذفت كلمة أو انذكرت', h: 125 },
  { k: 'siyaq', t: 'سياق ومناسبة', d: 'ليش جت الآية في مكانها', h: 230 },
  // the second wave (themed): a type shows in the app once it has notes
  { k: 'amthal', t: 'أمثال القرآن', d: 'مثل يقرّب لك المعنى كأنك تشوفه', h: 95 },
  { k: 'asila', t: 'أسئلة القرآن', d: 'سؤال في الآية، وش سرّه وجوابه', h: 280 },
  { k: 'nida', t: 'نداءات القرآن', d: 'مين نادى مين، وبأي كلمة', h: 350 },
  { k: 'ifrad', t: 'الإفراد والجمع', d: 'ليش جت مفردة هنا وجمع هناك', h: 55 },
  { k: 'iltifat', t: 'الالتفات', d: 'الكلام يتحوّل فجأة من غائب لمخاطب', h: 190 },
  { k: 'arqam', t: 'الأرقام في القرآن', d: 'وراء كل رقم في الآية معنى', h: 150 },
  { k: 'hawass', t: 'الألوان والحواس', d: 'لون أو صوت أو لمسة في الآية', h: 310 },
  { k: 'hiwar', t: 'حوارات القرآن', d: 'حوار ينقلك للموقف كأنك حاضر', h: 245 },
  { k: 'qasam', t: 'قسم الله', d: 'بوش أقسم الله، وعلى وش', h: 8 },
  { k: 'taswir', t: 'التصوير الفني', d: 'مشهد ترسمه الآية قدامك', h: 65 },
];
export const NAMES = ['الفاتحة','البقرة','آل عمران','النساء','المائدة','الأنعام','الأعراف','الأنفال','التوبة','يونس','هود','يوسف','الرعد','إبراهيم','الحجر','النحل','الإسراء','الكهف','مريم','طه','الأنبياء','الحج','المؤمنون','النور','الفرقان','الشعراء','النمل','القصص','العنكبوت','الروم','لقمان','السجدة','الأحزاب','سبأ','فاطر','يس','الصافات','ص','الزمر','غافر','فصلت','الشورى','الزخرف','الدخان','الجاثية','الأحقاف','محمد','الفتح','الحجرات','ق','الذاريات','الطور','النجم','القمر','الرحمن','الواقعة','الحديد','المجادلة','الحشر','الممتحنة','الصف','الجمعة','المنافقون','التغابن','الطلاق','التحريم','الملك','القلم','الحاقة','المعارج','نوح','الجن','المزمل','المدثر','القيامة','الإنسان','المرسلات','النبأ','النازعات','عبس','التكوير','الانفطار','المطففين','الانشقاق','البروج','الطارق','الأعلى','الغاشية','الفجر','البلد','الشمس','الليل','الضحى','الشرح','التين','العلق','القدر','البينة','الزلزلة','العاديات','القارعة','التكاثر','العصر','الهمزة','الفيل','قريش','الماعون','الكوثر','الكافرون','النصر','المسد','الإخلاص','الفلق','الناس'];
const TI = Object.fromEntries(TYPES.map((t, i) => [t.k, i]));
const TASH = /[ً-ْٰ]/;

// Returns { data (small, goes in the shell), index (rows), surahs: {n: {id: note}} } and throws on anything malformed.
const EN = () => process.env.QISAS_LANG === 'en'; // read at call time: build.mjs sets the language after imports
export function loadLataif(root) {
  const file = path.join(root, 'content/lataif/lataif.json');
  const { items } = JSON.parse(fs.readFileSync(file, 'utf8'));
  const err = m => { throw new Error(`content/lataif/lataif.json: ${m}`); };
  const ids = new Set(); const pages = new Set(); let last = 0;
  const index = []; const surahs = {}; const perSurah = Array(114).fill(0);
  for (const e of items) {
    const tag = e.id || JSON.stringify(e).slice(0, 60);
    if (!/^\d{1,3}-\d{1,3}-[a-z]+(-\d+)?$/.test(e.id || '')) err(`bad id ${tag}`);
    if (ids.has(e.id)) err(`duplicate id ${e.id}`); ids.add(e.id);
    if (!(e.s >= 1 && e.s <= 114) || !/^\d{1,3}(-\d{1,3})?$/.test(String(e.a))) err(`${tag}: bad surah/ayah`);
    if (!(e.p >= 1 && e.p <= 604)) err(`${tag}: bad page`);
    if (e.pe !== undefined && !(e.pe > e.p && e.pe <= 604)) err(`${tag}: bad end page`);
    if (!(e.type in TI)) err(`${tag}: unknown type ${e.type}`);
    for (const k of ['title', 'quote', 'body']) if (typeof e[k] !== 'string' || !e[k].trim()) err(`${tag}: missing ${k}`);
    if (!TASH.test(e.quote)) err(`${tag}: quote has no tashkeel (must be verse text)`);
    if (!Array.isArray(e.src) || !e.src.length || e.src.some(s => !s.n || !s.q)) err(`${tag}: every note needs a source with a quote`);
    if (e.type === 'mutashabih' && !(e.pair && e.pair.quote)) err(`${tag}: a comparison needs its pair verse`);
    const order = e.s * 1000 + parseInt(e.a, 10);
    if (order < last) err(`${tag}: notes must be in mushaf order`); last = order;
    for (let p = e.p; p <= (e.pe || e.p); p++) pages.add(p); // a verse range can run onto the next page
    perSurah[e.s - 1]++;
    index.push([e.id, e.s, e.a, e.p, TI[e.type], e.title, e.quote, e.pe || e.p]);
    if (EN()) { // English edition: Saheeh tokens checked; *italics* dropped (the app shows these fields escaped)
      for (const t of [e.title, e.body, ...e.src.map(s => s.q)]) for (const m of String(t).matchAll(/\{\{(\d+):(\d+)(?:-(\d+))?\|([^{}]+)\}\}/g))
        if (!checkPiece(+m[1], +m[2], +(m[3] || m[2]), m[4])) err(`${tag}: {{${m[1]}:${m[2]}|${m[4].slice(0, 50)}}} is not Saheeh International's wording`);
      const pl = t => String(t).replace(/\*([^*\s][^*]*?)\*/g, '$1');
      e.title = pl(e.title); e.body = pl(e.body); e.src = e.src.map(s => ({ ...s, q: pl(s.q) }));
      index[index.length - 1][5] = e.title;
    }
    const note = { title: e.title, quote: e.quote, body: e.body, src: e.src.map(s => ({ n: s.n, q: s.q })) };
    if (e.pair) note.pair = { s: e.pair.s, a: e.pair.a, quote: e.pair.quote };
    (surahs[e.s] = surahs[e.s] || {})[e.id] = note; // e.flag (for the reviewer) is left out on purpose
  }
  const data = { total: items.length, pages: pages.size, types: TYPES, surahs: perSurah, names: NAMES };
  return { data, index, surahs };
}
