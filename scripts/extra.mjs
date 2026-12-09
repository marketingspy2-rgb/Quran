// The second wave of sections (بين الجنة والنار، دعوات القرآن، ...): one content file each in content/extra/<id>.json,
// made and checked by the writing tools in the project files (sections2/). This script checks what the app needs
// (every verse quote is exact mushaf text, every entry has a source) and writes one data file per section.
// Reviewer flags stay in the content files and are never shipped.
import fs from 'node:fs';
import path from 'node:path';
import { NAMES } from './lataif.mjs';
import { ULUM, ULUM_SHELVES, KEEP3, HURUF, checkUlum } from './ulum.mjs';
import { WAVE4, KEEP4, checkWave4, khatmaFiles } from './wave4.mjs';
const W4 = new Set(WAVE4.map(x => x.id));
import { WAVE5, KEEP5, checkWave5, finishWave5 } from './wave5.mjs';
const W5 = new Set(WAVE5.map(x => x.id));
import { WAVE6, KEEP6, checkWave6, finishWave6 } from './wave6.mjs';
const W6 = new Set(WAVE6.map(x => x.id));
import { WAVE7, KEEP7, checkWave7, finishWave7 } from './wave7.mjs';
const W7 = new Set(WAVE7.map(x => x.id));
import { WAVE8, KEEP8, checkWave8, finishWave8 } from './wave8.mjs';
const W8 = new Set(WAVE8.map(x => x.id));
import { INSAN, KEEP_INSAN, checkInsan, finishInsan } from './insan.mjs';
const WI = new Set(INSAN.map(x => x.id));
import { MATHAL, KEEPM, checkMathal, finishMathal } from './mathal.mjs';
const WM = new Set(MATHAL.map(x => x.id));
import { IJAZ, KEEP_IJAZ, checkIjaz, finishIjaz } from './ijaz.mjs';
const WJ = new Set(IJAZ.map(x => x.id));
import { WAVE9, KEEP9, checkWave9, finishWave9, hadith9, BOOKS9 } from './wave9.mjs';
const W9 = new Set(WAVE9.map(x => x.id));
import { ISR, KEEP_ISR, checkIsr, finishIsr } from './isr.mjs';
import { SAWA, KEEP_SAWA, checkSawa, finishSawa } from './sawa.mjs';
const WS = new Set(SAWA.map(x => x.id));
import { LIMADHA, KEEP_LIMADHA, checkLimadha, finishLimadha } from './limadha.mjs';
const WL = new Set(LIMADHA.map(x => x.id));
const WQ = new Set(ISR.map(x => x.id));

// What the hub and each section's home show. groups: [key, title, hue, line].
export const EXTRA = [
  { id: 'akhira', t: 'بين الجنة والنار', s: 'كل ما وصف القرآن من الجنة والنار', art: 56, hue: 160,
    groups: [['bayn', 'بين الرجاء والخوف', 38, 'ابدأ من هنا'], ['jannah', 'الجنة', 158, 'دار الرجاء'], ['nar', 'النار', 12, 'دار الخوف']] },
  { id: 'duas', t: 'دعوات القرآن', s: 'كل دعاء في القرآن، قصته ومتى تدعي فيه', art: 21, hue: 215, unit: 'دعاء', ask: 'وش تحتاج الحين؟',
    groups: [['tawba', 'التوبة والمغفرة', 200, ''], ['thabat', 'الهداية والثبات', 262, ''], ['karb', 'الضيق والكرب', 20, ''], ['usra', 'الأهل والذرية', 330, ''],
      ['khayr', 'الرزق وخير الدنيا', 140, ''], ['ilm', 'العلم وتيسير الأمر', 45, ''], ['nasr', 'الصبر والنصر', 0, ''], ['akhira', 'الآخرة والنجاة', 172, ''], ['shukr', 'الشكر وصلاح العمل', 100, '']] },
  { id: 'names', t: 'ليش سُمّيت السورة كذا؟', s: 'قصة اسم كل سورة من الـ١١٤', art: 2, hue: 28, unit: 'سورة', ask: 'اختر من وين تبدأ',
    groups: [['g1', 'من الفاتحة إلى التوبة', 28, ''], ['g2', 'من يونس إلى الفرقان', 200, ''], ['g3', 'من الشعراء إلى الحجرات', 262, ''], ['g4', 'من ق إلى المرسلات', 160, ''], ['g5', 'من النبأ إلى الناس', 330, '']] },
  { id: 'mawqif', t: 'آية لموقفك', s: 'وش تحس فيه الحين؟ آيات تكلمك أنت', art: 93, hue: 200, unit: 'موقف', ask: 'وش تحس فيه الحين؟',
    groups: [['qalb', 'هموم القلب', 215, ''], ['dhanb', 'الذنب والرجوع', 262, ''], ['nas', 'مع الناس', 20, ''], ['dunya', 'الرزق والعمل والقرار', 140, ''], ['bala', 'المرض والفقد والابتلاء', 330, ''], ['farah', 'الفرح والنعمة', 45, '']] },
  { id: 'gharib', kind: 'quiz', t: 'اختبار المفردات الصعبة', s: 'كلمات تقرأها كل يوم، تعرف معناها؟', art: 100, hue: 262, unit: 'كلمة', groups: [] },
  { id: 'people', t: 'شخصيات بلا أسماء', s: 'ناس حكى عنهم القرآن وما ذكر أسماءهم', art: 40, hue: 250, unit: 'شخصية',
    groups: [['rijal', 'رجال', 220, ''], ['nisa', 'نساء', 330, ''], ['jamaat', 'جماعات', 40, '']] },
  { id: 'animals', t: 'حيوانات القرآن', s: 'النملة والهدهد والحوت، وش علّمتنا', art: 27, hue: 95, unit: 'حيوان',
    groups: [['qisas', 'في القصص', 30, ''], ['amthal', 'في الأمثال', 262, ''], ['ayat', 'من آيات الله ونعمه', 140, '']] },
  { id: 'places', t: 'أماكن القرآن', s: 'من مكة إلى مدين وسبأ، على الخريطة', art: 34, hue: 190, unit: 'مكان',
    groups: [['haram', 'مكة وما حولها', 28, ''], ['arab', 'جزيرة العرب والعراق', 40, ''], ['sham', 'الشام ومصر وسيناء', 200, ''], ['ghayb', 'مواضع مختلف فيها', 262, '']] },
  // علوم القرآن: one card on the sections page opens the #ulum hub (no file of its own), then the fifteen sciences.
  { id: 'ulum', kind: 'hub', t: 'علوم القرآن', s: 'كيف نزل القرآن، وكيف وصلنا، وكيف نقرأه ونفهمه', art: 96, hue: 262, groups: [] },
  ...ULUM,
  // The fourth wave (scripts/wave4.mjs).
  ...WAVE4,
  // The fifth wave (scripts/wave5.mjs).
  ...WAVE5,
  // The sixth wave (scripts/wave6.mjs).
  ...WAVE6,
  // The seventh wave (scripts/wave7.mjs).
  ...WAVE7,
  // The eighth wave (scripts/wave8.mjs).
  ...WAVE8,
  // خُلِقَ الإنسان (scripts/insan.mjs).
  ...INSAN,
  // من كل مثل (scripts/mathal.mjs).
  ...MATHAL,
  // The ninth wave (scripts/wave9.mjs).
  ...WAVE9,
  // فأتوا بسورة (scripts/ijaz.mjs).
  ...IJAZ,
  // قد فعلتُ: خواتيم سورة البقرة (scripts/isr.mjs).
  ...ISR,
  // ليست سواء: the near-synonyms of the Quran (scripts/sawa.mjs).
  ...SAWA,
  // لماذا؟ أسئلة وأجوبتها: the «why this one?» questions (scripts/limadha.mjs).
  ...LIMADHA,
];
const BOOK = {
  tanwir: 'ابن عاشور، التحرير والتنوير', kashshaf: 'الزمخشري، الكشاف', razi: 'الرازي، مفاتيح الغيب', abusuud: 'أبو السعود، إرشاد العقل السليم',
  biqai: 'البقاعي، نظم الدرر', alusi: 'الآلوسي، روح المعاني', bahr: 'أبو حيان، البحر المحيط', saadi: 'السعدي، تيسير الكريم الرحمن',
  ibnkathir: 'ابن كثير، تفسير القرآن العظيم', baghawi: 'البغوي، معالم التنزيل', qurtubi: 'القرطبي، الجامع لأحكام القرآن', muyassar: 'التفسير الميسر',
  tabari: 'الطبري، جامع البيان', qawaid: 'ابن عثيمين، القواعد المثلى في صفات الله وأسمائه الحسنى', mukhtasar: 'المختصر في التفسير', adwa: 'الشنقيطي، أضواء البيان', uthaymeen: 'ابن عثيمين، تفسير القرآن الكريم',
  shawkani: 'الشوكاني، فتح القدير',
  // Books for «لماذا؟ أسئلة وأجوبتها»; a quote from them carries its page.
  fath: 'ابن حجر، فتح الباري شرح صحيح البخاري', miftah: 'ابن القيم، مفتاح دار السعادة', zad: 'ابن القيم، زاد المعاد',
  umda: 'العيني، عمدة القاري شرح صحيح البخاري', rawd: 'السهيلي، الروض الأنف في شرح السيرة النبوية', bidaya: 'ابن كثير، البداية والنهاية',
  tadhkira: 'القرطبي، التذكرة بأحوال الموتى وأمور الآخرة', halimi: 'الحليمي، المنهاج في شعب الإيمان',
  // Books of scholars besides tafsir (خطوات الشيطان): a quote from them carries its page (p: "volume/page").
  ighatha: 'ابن القيم، إغاثة اللهفان من مصايد الشيطان', jawab: 'ابن القيم، الجواب الكافي (الداء والدواء)', fawaid: 'ابن القيم، الفوائد',
  wabil: 'ابن القيم، الوابل الصيب', madarij: 'ابن القيم، مدارج السالكين', badai: 'ابن القيم، بدائع الفوائد',
  furqan: 'ابن تيمية، الفرقان بين أولياء الرحمن وأولياء الشيطان', fatawa: 'ابن تيمية، مجموع الفتاوى', talbis: 'ابن الجوزي، تلبيس إبليس',
  // Books written to answer doubts (الرد على الشبهات من القرآن).
  mushkil: 'ابن قتيبة، تأويل مشكل القرآن', jawabsahih: 'ابن تيمية، الجواب الصحيح لمن بدل دين المسيح', hidaya: 'ابن القيم، هداية الحيارى في أجوبة اليهود والنصارى',
  izhar: 'رحمت الله الهندي، إظهار الحق', shifa: 'ابن القيم، شفاء العليل في مسائل القضاء والقدر والحكمة والتعليل', mathoor: 'موسوعة التفسير المأثور', nashr: 'ابن الجزري، النشر في القراءات العشر', qiraat: 'الموسوعة القرآنية، القراءات',
  // Books on the parables of the Quran (من كل مثل); a quote from them carries its page too.
  amthalqayyim: 'ابن القيم، الأمثال في القرآن', ilam: 'ابن القيم، إعلام الموقعين', itqan: 'السيوطي، الإتقان في علوم القرآن', burhan: 'الزركشي، البرهان في علوم القرآن',
  // Books on the i'jaz of the Quran (فأتوا بسورة); a quote from them carries its page too.
  khattabi: 'الخطابي، بيان إعجاز القرآن', rummani: 'الرماني، النكت في إعجاز القرآن', baqillani: 'الباقلاني، إعجاز القرآن',
  dalail: 'عبد القاهر الجرجاني، دلائل الإعجاز', shifaiyad: 'القاضي عياض، الشفا بتعريف حقوق المصطفى', tanwirmuq: 'ابن عاشور، مقدمات التحرير والتنوير',
  mutarak: 'السيوطي، معترك الأقران في إعجاز القرآن', muwafaqat: 'الشاطبي، الموافقات', rafii: 'الرافعي، إعجاز القرآن والبلاغة النبوية',
  // The language books (ليست سواء): no page, the quote is checked against the whole book by the writing tools.
  askari: 'أبو هلال العسكري، الفروق اللغوية', mufradat: 'الراغب الأصفهاني، المفردات في غريب القرآن', maqayis: 'ابن فارس، مقاييس اللغة',
  mawardi: 'الماوردي، الأمثال والحكم', jamhara: 'أبو هلال العسكري، جمهرة الأمثال', thaalibi: 'الثعالبي، التمثيل والمحاضرة',
};
const HADITH = { bukhari: 'صحيح البخاري', muslim: 'صحيح مسلم' };
// The four Sunan are allowed only for the names of Allah that Ibn Uthaymeen gathered from the Sunna (أسماء الله الحسنى، من السنة).
const SUNAN = { abudawud: 'سنن أبي داود', tirmidhi: 'سنن الترمذي', nasai: 'سنن النسائي', ibnmajah: 'سنن ابن ماجه' };
// Fields each section may ship besides the common ones.
const KEEP = { ...KEEP3, ...KEEP4, ...KEEP5, ...KEEP6, ...KEEP7, ...KEEP8, ...KEEPM, ...KEEP9, ...KEEP_INSAN, ...KEEP_IJAZ, ...KEEP_ISR, ...KEEP_SAWA, ...KEEP_LIMADHA, mawqif: ['feel'], akhira: ['side', 'topic'], duas: ['who', 'when'], names: ['s', 'names'], people: ['known'], animals: ['animal'], places: ['lat', 'lon', 'cert', 'where'] };

// Mushaf text as the writing tools see it (Tanzil simple, waqf marks dropped, NFC).
let Q;
function quran(root) {
  if (Q) return Q;
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  Q = {};
  for (const s in raw) Q[s] = raw[s].map((t, i) => {
    if (i === 0 && s !== '1' && t.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ')) t = t.split(' ').slice(4).join(' ');
    return t.replace(/[ۖ-ۜ۞۩۝]/g, '').replace(/\s+/g, ' ').trim().normalize('NFC');
  });
  return Q;
}
export function parseRef(r) {
  const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(String(r || ''));
  return m ? { s: +m[1], a: +m[2], b: m[3] ? +m[3] : +m[2] } : null;
}
const TASH = /[ً-ْٰ]/;
// A page of a scholar's book, "2/267", as readers see it: «ج٢ ص٢٦٧».
const pageAr = p => { const d = n => String(n).replace(/\d/g, c => '٠١٢٣٤٥٦٧٨٩'[c]); const [v, pg] = String(p).split('/'); return +v ? `ج${d(v)} ص${d(pg)}` : `ص${d(pg)}`; };
// The English edition: a book with a page is named in English here («Ibn Taymiyya, al-Jawab al-Sahih, vol. 5, p. 428»),
// since the build's exact-text swap (i18n/en/data*.json) only knows the book's name alone.
let BOOK_EN = null;
const bookEn = n => { if (!BOOK_EN) { const dir = new URL('../i18n/en/', import.meta.url); BOOK_EN = Object.assign({}, ...fs.readdirSync(dir).filter(f => /^data.*\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')))); } return BOOK_EN[n] || n; };
const pageEn = p => { const [v, pg] = String(p).split('/'); return +v ? `vol. ${v}, p. ${pg}` : `p. ${pg}`; };
const bookPage = s => process.env.QISAS_LANG === 'en' && s.p ? bookEn(BOOK[s.b]) + ', ' + pageEn(s.p) : BOOK[s.b] + (s.p ? '، ' + pageAr(s.p) : '');

// Returns { hub: [...], files: { id: data } } and throws on anything malformed.
export function loadExtra(root) {
  const q = quran(root);
  const all = Object.values(q).flat().join(' \n ');
  const hub = [], files = {};
  for (const sec of EXTRA) {
    if (sec.kind === 'hub') { hub.push({ id: sec.id, t: sec.t, s: sec.s, art: sec.art, hue: sec.hue, kind: 'hub', n: 0 }); continue; }
    const file = path.join(root, 'content/extra', sec.id + '.json');
    // a section ships only with its content file (so a build can leave a section out by leaving its file out)
    if (!fs.existsSync(file)) continue;
    // a section not translated yet (no content-en/extra/<id>.json) stays out of the English edition
    if (sec.arOnly && process.env.QISAS_LANG === 'en' && !fs.existsSync(new URL(`../content-en/extra/${sec.id}.json`, import.meta.url))) continue;
    const err = m => { throw new Error(`content/extra/${sec.id}.json: ${m}`); };
    const items = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
    const ids = new Set(), groups = new Set(sec.groups.map(g => g[0]));
    if (sec.kind === 'quiz') { // اختبار المفردات الصعبة: a bank of words, each with its verse, the right meaning and three wrong ones
      const bank = items.map(e => {
        if (!/^[a-z0-9-]+$/.test(e.id || '') || ids.has(e.id)) err(`bad or duplicate id ${e.id}`); ids.add(e.id);
        const r = parseRef(e.ref); if (!r || r.a !== r.b || !q[r.s] || !q[r.s][r.a - 1]) err(`${e.id}: bad ref ${e.ref}`);
        const quote = String(e.quote).normalize('NFC'), w = String(e.w).normalize('NFC');
        if (!q[r.s][r.a - 1].includes(quote)) err(`${e.id}: quote is not exact text of ${e.ref}`);
        if (!quote.includes(w)) err(`${e.id}: the word is not in its quote`);
        if (!e.right || !Array.isArray(e.wrong) || e.wrong.length !== 3 || !e.note) err(`${e.id}: needs right, three wrong and a note`);
        if (!Array.isArray(e.src) || !e.src.length || e.src.some(s => !BOOK[s.b] || !s.q)) err(`${e.id}: every word needs a source with a quote`);
        return { id: e.id, s: r.s, a: r.a, w, q: quote, r: e.right, x: e.wrong, d: e.note, l: e.level || 1, src: e.src.map(s => ({ n: BOOK[s.b], q: s.q })) };
      });
      files[sec.id] = { names: NAMES, groups: [], items: bank, quiz: true };
      hub.push({ id: sec.id, t: sec.t, s: sec.s, art: sec.art, hue: sec.hue, unit: sec.unit, kind: 'quiz', n: bank.length });
      continue;
    }
    const out = items.map(e => {
      if (!/^[a-z0-9-]+$/.test(e.id || '') || ids.has(e.id)) err(`bad or duplicate id ${e.id}`); ids.add(e.id);
      if (!groups.has(e.group)) err(`${e.id}: unknown group ${e.group}`);
      for (const k of ['title', 'body']) if (typeof e[k] !== 'string' || !e[k].trim()) err(`${e.id}: missing ${k}`);
      const verses = (e.verses || []).map(v => {
        const r = parseRef(v.ref); if (!r || !q[r.s] || r.b > q[r.s].length) err(`${e.id}: bad ref ${v.ref}`);
        const text = q[r.s].slice(r.a - 1, r.b).join(' ');
        if (!text.includes(String(v.quote).normalize('NFC'))) err(`${e.id}: quote is not exact text of ${v.ref}: ${v.quote}`);
        return { s: r.s, a: r.a === r.b ? String(r.a) : `${r.a}-${r.b}`, q: v.quote };
      });
      for (const m of (e.body + ' ' + e.title).matchAll(/«([^»]*)»/g)) if (TASH.test(m[1]) && !all.includes(m[1].trim().normalize('NFC'))) err(`${e.id}: «${m[1].slice(0, 30)}» has tashkeel but is not mushaf text`);
      const src = e.src || [], hd = W9.has(sec.id) ? hadith9(root, e, err) : e.h || [];
      if (!Array.isArray(src) || src.some(s => !BOOK[s.b] || !s.q)) err(`${e.id}: a source without a known book or a quote`);
      const HB = W9.has(sec.id) ? BOOKS9 : sec.id === 'asma' && e.group === 'sunna' ? { ...HADITH, ...SUNAN } : HADITH;
      if (hd.some(h => !HB[h.b] || !h.q || !h.k)) err(`${e.id}: a hadith needs its book (bukhari or muslim), its كتاب and its words`);
      if (!src.length && !hd.length) err(`${e.id}: every entry needs a source with a quote`);
      const x = { id: e.id, g: e.group, t: e.title, h: e.hook || '', v: verses, b: e.body, src: src.map(s => ({ n: bookPage(s), q: s.q })) };
      if (hd.length) x.hd = hd.map(h => ({ n: HB[h.b], k: h.k, q: h.q, ...(h.g && !HADITH[h.b] ? { g: h.g + (h.num ? `، رقم ${h.num}` : '') } : {}) }));
      for (const k of KEEP[sec.id] || []) if (e[k] !== undefined) x[k] = e[k];
      if (sec.ulum) {
        Object.assign(x, checkUlum(sec.id, e, q, err));
        if (x.faces) x.faces.forEach(f => { if (f.src) f.src = { n: BOOK[f.src.b] || err(`${e.id}: unknown book in faces`), q: f.src.q }; });
        for (const t of [...(x.do || []), ...(x.qr || []).map(r => r.m), ...(x.faces || []).map(f => f.d)]) if (process.env.QISAS_LANG !== 'en' && /[A-Za-z]/.test(t)) err(`${e.id}: Latin letters in reader text`);
      }
      if (W4.has(sec.id)) Object.assign(x, checkWave4(sec.id, e, q, all, err));
      if (W5.has(sec.id)) Object.assign(x, checkWave5(sec.id, e, q, all, err));
      if (W6.has(sec.id)) Object.assign(x, checkWave6(sec.id, e, q, all, err));
      if (W7.has(sec.id)) Object.assign(x, checkWave7(sec.id, e, q, all, err));
      if (W8.has(sec.id)) Object.assign(x, checkWave8(sec.id, e, q, all, err, root));
      if (WI.has(sec.id)) Object.assign(x, checkInsan(sec.id, e, q, all, err, root));
      if (WM.has(sec.id)) Object.assign(x, checkMathal(sec.id, e, q, all, err, BOOK));
      if (W9.has(sec.id)) Object.assign(x, checkWave9(sec.id, e, q, all, err));
      if (WJ.has(sec.id)) Object.assign(x, checkIjaz(sec.id, e, q, all, err, root));
      if (WQ.has(sec.id)) Object.assign(x, checkIsr(sec.id, e, q, all, err));
      if (WS.has(sec.id)) Object.assign(x, checkSawa(sec.id, e, q, all, err, parseRef));
      if (WL.has(sec.id)) Object.assign(x, checkLimadha(sec.id, e, q, all, err, root));
      return x; // e.flag (for the reviewer) is left out on purpose
    });
    // An optional verse index (content/extra/<id>-index.json: [{ref, side}]) ships as extra/<id>-ayat.json,
    // each verse with its text and the entry that explains it, if any.
    const ixFile = path.join(root, 'content/extra', sec.id + '-index.json');
    let ayat = 0;
    if (fs.existsSync(ixFile)) {
      // Every entry that explains each verse, in order; the index prefers one from the verse's own side (topic).
      const where = {};
      for (const x of out) for (const v of x.v) { const [a, b = a] = v.a.split('-').map(Number); for (let k = a; k <= b; k++) (where[v.s + ':' + k] ??= []).push(x); }
      const list = JSON.parse(fs.readFileSync(ixFile, 'utf8')).map(({ ref, side }) => {
        const r = parseRef(ref); if (!r || r.a !== r.b || !q[r.s] || !q[r.s][r.a - 1]) err(`index: bad ref ${ref}`);
        if (!groups.has(side)) err(`index: unknown side ${side} at ${ref}`);
        return { s: r.s, a: r.a, g: side, t: q[r.s][r.a - 1], e: ((where[ref] || []).find(x => x.g === side) || (where[ref] || [])[0] || {}).id || '' };
      });
      files[sec.id + '-ayat'] = { names: NAMES, items: list };
      ayat = list.length;
    }
    files[sec.id] = { names: NAMES, groups: sec.groups, items: out, ayat };
    // أسئلة تدبّرية: its steps in order, its shelves, and the verse inventories of some questions in a file of their own.
    if (W5.has(sec.id)) { const w = finishWave5(root, sec, out, q, err, NAMES); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // الوعود الربانية: the inventory of every promise in a file of its own, the count, and the root و ع د accounted for.
    if (W6.has(sec.id)) { const w = finishWave6(root, sec, out, q, err, NAMES); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // خطوات الشيطان: every passage on him in a file of its own, the entry that explains each, and the count.
    if (W7.has(sec.id)) { const w = finishWave7(root, sec, out, q, err, NAMES); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // الرد على الشبهات: every doubt gathered, with the entry that answers it here or in another section.
    if (W8.has(sec.id)) { const w = finishWave8(root, sec, out, q, err, NAMES); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // خُلِقَ الإنسان: the films, and every verse on human nature with its trait, kind and entry.
    if (WI.has(sec.id)) { const w = finishInsan(root, sec, out, q, err, NAMES, all); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // من كل مثل: the inventory of the stated parables in a file of its own, the count, and the surahs that hold them.
    let hubMore = {};
    if (WM.has(sec.id)) { const w = finishMathal(root, sec, out, q, err, NAMES, BOOK); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); hubMore = w.hub; }
    // ذو الفضل العظيم: the films, every passage on His bounty in a file of its own, the count, and the five roots accounted for.
    // فأتوا بسورة: how many entries each door has, and how many wonders it links.
    if (WJ.has(sec.id)) { const w = finishIjaz(root, sec, out); Object.assign(files[sec.id], w.extra); }
    if (W9.has(sec.id)) { const w = finishWave9(root, sec, out, q, err, NAMES, all); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // قد فعلتُ: the two verses as a path, and the moving scenes.
    // ليست سواء: rel and kalimat checked, and the count of each grade.
    if (WS.has(sec.id)) { const w = finishSawa(root, sec, out, err); Object.assign(files[sec.id], w.extra); }
    // لماذا؟: the count of each grade.
    if (WL.has(sec.id)) { const w = finishLimadha(root, sec, out); Object.assign(files[sec.id], w.extra); }
    if (WQ.has(sec.id)) { const w = finishIsr(root, sec, out, q, err); Object.assign(files, w.files); Object.assign(files[sec.id], w.extra); }
    // المكي والمدني and رحلة النزول draw all 114 surahs (Meccan or Medinan, and the common revelation order);
    // الحروف المقطعة its 29 openings; مناهج المفسرين its «عدسات» (one verse through several books).
    if (sec.id === 'makki' || sec.id === 'nuzul') files[sec.id].meta = JSON.parse(fs.readFileSync(path.join(root, 'data/surah-meta.json'), 'utf8'));
    if (sec.id === 'huruf') files[sec.id].huruf = HURUF;
    // رحلة ختمة: the page index (and each juz's first page) inside its file, the text of the pages in files of twenty.
    if (sec.kind === 'khatma') { const k = khatmaFiles(root, q); files[sec.id].mushaf = k.index; for (const [c, pg] of Object.entries(k.chunks)) files[`khatma-t${c}`] = pg; }
    // السيرة: its events sit on the map of أماكن القرآن.
    if (sec.id === 'sira') {
      const pl = path.join(root, 'content/extra/places.json'), mp = path.join(root, 'content/extra/places-map.json');
      const places = Object.fromEntries(JSON.parse(fs.readFileSync(pl, 'utf8')).map(p => [p.id, { t: p.title.split(':')[0], lat: p.lat, lon: p.lon }]));
      for (const x of out) if (x.place && !places[x.place]) err(`${x.id}: unknown place ${x.place}`);
      files[sec.id].places = places; files[sec.id].map = JSON.parse(fs.readFileSync(mp, 'utf8'));
    }
    const lensFile = path.join(root, 'content/extra', sec.id + '-lens.json');
    if (fs.existsSync(lensFile)) files[sec.id].lens = JSON.parse(fs.readFileSync(lensFile, 'utf8')).map(l => {
      const r = parseRef(l.ref); if (!r || !q[r.s].slice(r.a - 1, r.b).join(' ').includes(String(l.quote).normalize('NFC'))) err(`lens: bad verse ${l.ref}`);
      return { s: r.s, a: r.a === r.b ? String(r.a) : `${r.a}-${r.b}`, q: l.quote, note: l.note, items: l.items.map(i => ({ n: BOOK[i.b] || err(`lens: unknown book ${i.b}`), b: i.b, q: i.q, say: i.say })) };
    });
    // أماكن القرآن ships its offline base map (made by the writing tools from Natural Earth, see places-map.json "src").
    const mapFile = path.join(root, 'content/extra', sec.id + '-map.json');
    if (fs.existsSync(mapFile)) files[sec.id].map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
    hub.push({ id: sec.id, t: sec.t, s: sec.s, art: sec.art, hue: sec.hue, unit: sec.unit, ask: sec.ask, n: out.length, ...(sec.ulum ? { ulum: 1 } : {}), ...(sec.kind ? { kind: sec.kind } : {}), ...hubMore });
  }
  // The #ulum hub shows only the sciences that have content.
  const u = hub.find(x => x.id === 'ulum');
  if (u) { u.shelves = ULUM_SHELVES.map(([t, line, ids]) => [t, line, ids.filter(id => hub.some(x => x.id === id))]).filter(s => s[2].length); u.n = u.shelves.reduce((n, s) => n + s[2].length, 0); if (!u.n) hub.splice(hub.indexOf(u), 1); }
  return { hub, files };
}
