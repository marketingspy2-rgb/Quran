// The fourth wave of sections: التفسير الموضوعي، أسماء الله الحسنى، خواتيم الآيات، أخلاق القرآن والأسرة، السيرة من خلال
// القرآن، and رحلة ختمة (a reading and memorising planner with a few short entries on reading). Drawn by the same engine as
// the second wave (scripts/extra.mjs, src/extra.js), with their own homes and pieces in src/wave4.js. Content in
// content/extra/<id>.json, written and checked by the writing tools in the project files (sections4/).
// The wave also adds entries to two existing sciences (القراءات and آيات الأحكام): those go into their own files.
import fs from 'node:fs';
import path from 'node:path';

// Same shape as EXTRA in extra.mjs. groups: [key, title, hue, line].
export const WAVE4 = [
  { id: 'khatma', kind: 'khatma', t: 'رحلة ختمة', s: 'خطة تختم فيها القرآن أو تحفظه، ووردك كل يوم', art: 73, hue: 168, unit: 'وقفة',
    groups: [['adab', 'قبل ما تقرأ', 168, 'وقفات قصيرة مع وردك']] },
  { id: 'mawdui', t: 'التفسير الموضوعي', s: 'اختر موضوع، وامشِ معه في القرآن كله محطة محطة', art: 20, hue: 205, unit: 'محطة', ask: 'وش الموضوع اللي يشغلك؟',
    groups: [['qalb', 'القلب', 350, 'وش يحييه ووش يقسّيه'], ['nafs', 'النفس', 280, 'الأمّارة واللوّامة والمطمئنة'], ['aql', 'العقل والتفكر', 205, 'أفلا تعقلون؟'],
      ['zulm', 'الظلم', 10, 'من ظلم النفس إلى ظلم الناس'], ['kibr', 'الكبر', 30, 'أول ذنب عُصي الله به'], ['maa', 'الماء', 195, 'منه كل شي حي'],
      ['dunya', 'الدنيا', 45, 'متاع، ولا مزرعة؟'], ['mawt', 'الموت', 250, 'الحقيقة اللي ما أحد ينكرها'], ['shaytan', 'الشيطان وكيده', 0, 'عدو تعرف خطته'],
      ['hidaya', 'الهداية', 140, 'اهدنا الصراط المستقيم'], ['ilm', 'العلم', 225, 'من اقرأ إلى رب زدني علمًا'], ['layl', 'الليل والنهار', 235, 'آيتان تمرّ عليك كل يوم']] },
  { id: 'asma', t: 'أسماء الله الحسنى', s: 'تسعة وتسعين اسم من القرآن والسنة، ووش أثر كل اسم عليك', art: 59, hue: 42, unit: 'بطاقة', ask: 'من وين تبدأ؟',
    groups: [['kamal', 'الكمال والجلال', 42, ''], ['rahma', 'الرحمة والمغفرة', 330, ''], ['ilm', 'العلم والحكمة', 205, ''], ['qudra', 'القوة والعزة', 12, ''],
      ['mulk', 'الملك والتدبير', 262, ''], ['ata', 'العطاء والخلق', 140, ''], ['qurb', 'القرب والولاية', 175, ''],
      ['sunna', 'أسماء من السنة', 95, 'جمعها ابن عثيمين من الأحاديث']] },
  { id: 'khawatim', t: 'خواتيم الآيات', s: 'ليش «غفور رحيم» هنا و«عزيز حكيم» هناك؟ خمّن', art: 55, hue: 300, unit: 'ختام', ask: 'من وين تبدأ؟',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['asma', 'ختام باسمين', 300, ''], ['afala', 'ختام يخاطب عقلك', 205, ''], ['siyaq', 'ختام يربط الحكاية', 30, '']] },
  { id: 'akhlaq', t: 'أخلاق القرآن والأسرة', s: 'كيف تكون مع نفسك وأهلك والناس', art: 68, hue: 22, unit: 'موضوع', ask: 'وش تبي تشتغل عليه؟',
    groups: [['khuluq', 'أخلاقك', 22, 'خُلق خُلق'], ['bayt', 'بيتك', 330, 'حسب دورك في البيت'], ['nas', 'الناس من حولك', 160, 'الجار والقريب والمحتاج']] },
  { id: 'sira', t: 'السيرة من خلال القرآن', s: 'من الغار إلى حجة الوداع، على خط زمني وخريطة', art: 48, hue: 30, unit: 'حدث',
    groups: [['makka', 'في مكة', 30, ''], ['hijra', 'الهجرة', 190, ''], ['madina', 'في المدينة', 150, '']] },
];
// Fields each section ships besides the common ones.
export const KEEP4 = { asma: ['nm', 'mean', 'athar', 'pair'], akhlaq: ['role', 'do'], sira: ['yr', 'when', 'place'], khatma: ['tip'] };

// Checks a section's own fields against the mushaf text. q: surah -> verse texts; all: the whole text; err throws.
export function checkWave4(id, e, q, all, err) {
  const piece = (v, name) => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(String(v && v.ref || ''));
    if (!m || !q[+m[1]] || (m[3] ? +m[3] : +m[2]) > q[+m[1]].length) err(`${e.id}: bad ref in ${name}`);
    const text = q[+m[1]].slice(+m[2] - 1, m[3] ? +m[3] : +m[2]).join(' ');
    if (!text.includes(String(v.quote).normalize('NFC'))) err(`${e.id}: ${name} quote is not exact text of ${v.ref}`);
    return { s: +m[1], a: m[3] && m[3] !== m[2] ? `${m[2]}-${m[3]}` : m[2], q: v.quote };
  };
  const x = {};
  const inText = (w, name) => { if (typeof w !== 'string' || !all.includes(w.normalize('NFC'))) err(`${e.id}: ${name} is not mushaf text`); return w; };
  // a station's number ships as st: the engine numbers every entry n by its place in the file
  if (id === 'mawdui') { if (!(Number.isInteger(e.n) && e.n >= 1)) err(`${e.id}: a station needs its number n`); x.st = e.n; }
  if (id === 'asma') {
    if (!Array.isArray(e.nm) || !e.nm.length) err(`${e.id}: a name entry needs nm`);
    // a name from the Sunna is checked against its hadith by the writing tools, not against the mushaf
    if (e.group !== 'sunna') e.nm.forEach((w, k) => inText(w, `nm[${k}]`)); (e.pair || []).forEach((w, k) => inText(w, `pair[${k}]`));
    if (!Array.isArray(e.athar) || e.athar.length < 2) err(`${e.id}: needs athar`);
    if (e.dua) x.dua = piece(e.dua, 'dua');
  }
  if (id === 'khawatim' && e.end) {
    const m = /^(\d{1,3}):(\d{1,3})$/.exec(e.end.ref || ''); const t = m && q[+m[1]] && q[+m[1]][+m[2] - 1];
    if (!t || !t.endsWith(e.end.end) || !t.includes(e.end.lead + ' ' + e.end.end)) err(`${e.id}: end is not the exact ending of ${e.end.ref}`);
    if (!Array.isArray(e.end.alt) || e.end.alt.length !== 2) err(`${e.id}: end needs two other endings`);
    e.end.alt.forEach((a, k) => { inText(a, `end.alt[${k}]`); if (a === e.end.end) err(`${e.id}: end.alt[${k}] is the right ending`); });
    x.end = { s: +m[1], a: m[2], lead: e.end.lead, end: e.end.end, alt: e.end.alt };
  }
  if (id === 'akhlaq' && e.scene) x.scene = piece(e.scene, 'scene');
  if (id === 'sira' && typeof e.yr !== 'number') err(`${e.id}: an event needs yr`);
  for (const t of [...(e.athar || []), ...(e.do || []), e.mean || '', e.tip || '', e.role || '', e.when || '']) if (process.env.QISAS_LANG !== 'en' && /[A-Za-z]/.test(t)) err(`${e.id}: Latin letters in reader text`);
  return x;
}

// رحلة ختمة reads the day's portion inside the app: the mushaf text page by page (Madinah mushaf pages), in files of
// twenty pages, fetched when a portion opens. Also the start of each juz and page, for plans and labels.
export function khatmaFiles(root, q) {
  const pages = JSON.parse(fs.readFileSync(path.join(root, 'data/mushaf-pages-madinah.json'), 'utf8'));
  const JUZ = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];
  const n = Object.keys(pages).length; if (n !== 604) throw new Error('mushaf pages: expected 604, got ' + n);
  const idx = [], chunks = {};
  for (let p = 1; p <= 604; p++) {
    const [[s1, a1], [s2, a2]] = pages[p]; idx.push([s1, a1, s2, a2]);
    const vs = [];
    for (let s = s1; s <= s2; s++) for (let a = s === s1 ? a1 : 1; a <= (s === s2 ? a2 : q[s].length); a++) { if (!q[s][a - 1]) throw new Error(`mushaf pages: no verse ${s}:${a}`); vs.push([s, a, q[s][a - 1]]); }
    (chunks[Math.ceil(p / 20)] ||= {})[p] = vs;
  }
  // a juz starts on the page holding its first verse
  const juz = JUZ.map(([s, a]) => idx.findIndex(([s1, a1, s2, a2]) => (s > s1 || s === s1 && a >= a1) && (s < s2 || s === s2 && a <= a2)) + 1);
  if (juz.some(p => p < 1)) throw new Error('mushaf pages: a juz start was not found');
  return { index: { pages: idx, juz }, chunks };
}
