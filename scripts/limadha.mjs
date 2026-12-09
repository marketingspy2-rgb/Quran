// «لماذا؟ أسئلة وأجوبتها»: the «why this one?» questions a reader meets in the Quran and the Sira (why is it Isa who
// comes down at the end of time? why is Maryam the only woman named?), each answered from the text and the scholars.
// content/extra/limadha.json: every entry (but the opening one) carries
//   grade: th (ثابت بالنص: the answer is in a verse or a sound hadith), ij (اجتهاد العلماء: scholars' reflection, shown
//          as such) or md (ما ندري: no sound answer, and the entry says why the silence is itself an answer);
//   tier:  new, gate (the app already tells it somewhere: the entry is short and go points there) or opt;
//   fakkir («فكّر قبل ما تكمل»), jawab («الجواب باختصار»), go (stories, prophets, lataif or entries that tell more).
// Hadith carry their standard numbers (Bukhari: Fath al-Bari; Muslim: Abd al-Baqi). Drawn by src/limadha.js.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['fahm', 'قبل ما تسأل', 38, 'ثلاث درجات للجواب، وكيف تقرأها'],
  ['asma', 'ليش انذكر باسمه؟ وليش لا؟', 200, 'مريم، وزيد، وأبو لهب، والدجال، وإخوة يوسف'],
  ['huwa', 'ليش هو بالذات؟', 25, 'عيسى ينزل، وموسى يراجع، وإبراهيم أول من يكسى'],
  ['nabi', 'ليش النبي صلى الله عليه وسلم كذا؟', 150, 'اقرأ، وغار حراء، ولعمرك، وكما صليت على إبراهيم'],
  ['ghayb', 'الغيب والسنن', 265, 'ليلة القدر المخفية، والشمس من مغربها، والموت كبش'],
  ['ahdath', 'ليالي وأحداث', 330, 'الإسراء والمعراج، وبدر، ويوم الجمعة'],
  ['ajab', 'القرآن جاوب بنفسه', 95, 'أسئلة جوابها في الآية نفسها'],
  ['manadri', 'ما ندري، وهذا جواب', 0, 'أسئلة ما لها جواب ثابت، وليش هذا مريح'],
];
export const LIMADHA = [
  { id: 'limadha', t: 'لماذا؟ أسئلة وأجوبتها', s: 'أسئلة «ليش هذا بالذات؟» في القرآن والسيرة، وأجوبتها من النص وكلام العلماء',
    art: 19, hue: 200, unit: 'سؤال', groups: G, arOnly: true },
];
export const KEEP_LIMADHA = { limadha: ['grade', 'tier', 'fakkir', 'jawab'] };
export const GRADES = { th: 'ثابت بالنص', ij: 'اجتهاد العلماء', md: 'ما ندري' };
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= b;

// The place a «go» link opens, and its title; null when it is not in the app.
const T = {};
function target(root, g) {
  const C = path.join(root, 'content');
  try {
    if (g.k === 'story') { const f = path.join(C, 'stories', g.id + '.md'); if (!/^[a-z0-9-]+$/.test(g.id) || !fs.existsSync(f)) return null;
      const m = fs.readFileSync(f, 'utf8').match(/^# (.+)$/m); return { h: g.id, t: m ? m[1].trim() : g.id, w: 'قصص السور' }; }
    if (g.k === 'p') { const f = path.join(C, 'prophets', g.id + '.md'); if (!/^[a-z0-9-]+$/.test(g.id) || !fs.existsSync(f)) return null;
      const m = fs.readFileSync(f, 'utf8').match(/"title": "([^"]+)"/); return { h: 'p/' + g.id, t: m ? m[1] : g.id, w: 'الأنبياء' }; }
    if (g.k === 'lataif') { T.lataif ||= Object.fromEntries(JSON.parse(fs.readFileSync(path.join(C, 'lataif/lataif.json'), 'utf8')).items.map(x => [x.id, x.title]));
      return T.lataif[g.id] ? { h: 'lataif/l/' + g.id, t: T.lataif[g.id], w: 'لطائف القرآن' } : null; }
    if (g.k === 'x') { if (!/^[a-z0-9-]+$/.test(g.sec || '')) return null;
      T[g.sec] ||= Object.fromEntries(JSON.parse(fs.readFileSync(path.join(C, 'extra', g.sec + '.json'), 'utf8')).map(e => [e.id, e.title]));
      return T[g.sec][g.id] ? { h: g.sec + '/e/' + g.id, t: T[g.sec][g.id], x: g.sec } : null; }
  } catch { return null; }
  return null;
}

export function checkLimadha(id, e, q, all, err, root) {
  if (id !== 'limadha') return {};
  const x = {};
  if (e.group === 'fahm') { for (const k of ['grade', 'tier', 'fakkir', 'jawab']) if (e[k] !== undefined) err(`${e.id}: the opening entry has no ${k}`); }
  else {
    if (!GRADES[e.grade]) err(`${e.id}: grade is th, ij or md`);
    if (!['new', 'gate', 'opt'].includes(e.tier)) err(`${e.id}: tier is new, gate or opt`);
    if (!len(e.fakkir, 20, 240)) err(`${e.id}: fakkir is one question in 20-240 chars`);
    if (!len(e.jawab, 60, 480)) err(`${e.id}: jawab is the short answer in 60-480 chars`);
    if (e.tier === 'gate' && !(e.go || []).length) err(`${e.id}: a gateway entry needs go`);
  }
  if (/[A-Za-z]/.test([e.fakkir || '', e.jawab || ''].join(' '))) err(`${e.id}: Latin letters in reader text`);
  if (e.go !== undefined) x.go = (Array.isArray(e.go) ? e.go : []).map(g => { const t = g && target(root, g); if (!t) err(`${e.id}: go ${JSON.stringify(g)} is not in the app`); return t; }).filter(Boolean);
  return x;
}

export function finishLimadha(root, sec, out) {
  const grades = {}; for (const e of out) if (e.grade) grades[e.grade] = (grades[e.grade] || 0) + 1;
  return { extra: { grades, gn: GRADES } };
}
