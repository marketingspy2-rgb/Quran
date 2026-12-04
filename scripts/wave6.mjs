// The sixth wave: «الوعود الربانية». Every promise Allah made in the Quran, counted by one stated method (the whole
// mushaf read verse by verse; a promise = Allah telling of a good He will give, in the words of وعد, as a condition and
// its reward, as an assured statement, or as glad tidings), then each kind of promise explained as one entry.
// content/extra/wuud.json: the explained promises (with the condition, the promise, who it is for, and small things to do).
// content/extra/wuud-jard.json: the inventory, one item per «موضع وعد» (up to five verses), linked to its entry (e).
// content/extra/wuud-lex.json: the verses of the root و ع د that are not a promise of Allah (Satan's, people's...), with why.
// Drawn by the second-wave engine (scripts/extra.mjs, src/extra.js) with its own home and screens in src/wave6.js.
// Arabic only for now: the English build leaves the section out until it is translated.
import fs from 'node:fs';
import path from 'node:path';

// The sides: what is promised. [key, title, hue, line]. The first group (fahm) explains promises and the count.
export const SIDES6 = [
  ['jannah', 'الجنة ونعيمها', 150, 'الدار اللي وعد الله بها عباده'],
  ['maghfira', 'المغفرة والتوبة', 200, 'ذنبك مو آخر القصة'],
  ['ajr', 'الأجر والجزاء', 45, 'ولا عمل يضيع عنده'],
  ['najat', 'الأمن يوم القيامة', 175, 'لا خوف عليهم ولا هم يحزنون'],
  ['hidaya', 'الهداية والنور', 262, 'لما تحتار وش الطريق'],
  ['qalb', 'الطمأنينة والحياة الطيبة', 215, 'راحة القلب قبل كل شي'],
  ['rizq', 'الرزق والبركة', 120, 'من وين يجيك الخير'],
  ['faraj', 'المخرج واليسر', 28, 'لما تضيق'],
  ['nasr', 'النصر والتمكين', 0, 'لمن يقف مع الحق'],
  ['hifz', 'المعية والحفظ', 230, 'ما أنت لحالك'],
  ['ijaba', 'الإجابة والقرب', 290, 'ادعني أستجب لك'],
  ['hubb', 'محبة الله ورضاه', 330, 'أغلى وعد'],
  ['anbiya', 'وعود للأنبياء', 20, 'وكيف تحققت'],
  ['din', 'حفظ القرآن وظهور الدين', 250, 'وعد للأمة كلها'],
  ['yawm', 'وعد اليوم الآخر', 300, 'الموعد اللي ما يتأخر'],
  ['waid', 'عذاب سمّاه القرآن وعدًا', 8, 'ليش جا بلفظ الوعد'],
];
const G = [['fahm', 'افهم الوعد', 38, 'قبل ما تبدأ: وش يعني إن الله يعد، وكيف عددنا'], ...SIDES6];
export const SHELVES6 = [
  ['في قلبك وطريقك', 'هداية وطمأنينة، والله معك ويحبك ويسمعك', ['hidaya', 'qalb', 'hubb', 'ijaba', 'hifz']],
  ['في دنياك', 'رزق ومخرج ونصر', ['rizq', 'faraj', 'nasr']],
  ['في آخرتك', 'مغفرة وأجر وأمان وجنة', ['maghfira', 'ajr', 'najat', 'jannah']],
  ['وعود خاصة وعامة', 'للأنبياء، وللأمة، وعن اليوم الآخر', ['anbiya', 'din', 'yawm', 'waid']],
];
export const WAVE6 = [
  { id: 'wuud', t: 'الوعود الربانية', s: 'كل وعد وعده الله في القرآن، وشرطه، وكيف تعيش به', art: 65, hue: 38, unit: 'وعد', ask: 'وش تحتاج الحين؟', groups: G, arOnly: true },
];
export const KEEP6 = { wuud: ['shart', 'wad', 'who', 'amal'] };
const FORMS = ['wad', 'shart', 'khabar', 'bushra'], DAR = ['d', 'a', 'da'];
const SIDE = new Set(SIDES6.map(x => x[0]));
const latin = t => process.env.QISAS_LANG !== 'en' && /[A-Za-z]/.test(t);
// English runs longer than Arabic: the English edition allows 1.75 times the length.
const room = b => process.env.QISAS_LANG === 'en' ? Math.round(b * 1.75) : b;
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= room(b);

export function checkWave6(id, e, q, all, err) {
  if (id !== 'wuud') return {};
  if (typeof e.shart !== 'string' || e.shart.length > room(90)) err(`${e.id}: shart is the condition in 0-90 chars ("" when there is none)`);
  if (!len(e.wad, 4, 80)) err(`${e.id}: wad is the promise in 4-80 chars`);
  if (!len(e.who, 2, 60)) err(`${e.id}: who is who the promise is for, 2-60 chars`);
  if (e.group !== 'fahm' && !(Array.isArray(e.amal) && e.amal.length >= 2 && e.amal.length <= 3 && e.amal.every(x => len(x, 10, 160)))) err(`${e.id}: amal is 2-3 small things to do (10-160 chars each)`);
  if (latin([e.shart, e.wad, e.who, ...(e.amal || [])].join(' '))) err(`${e.id}: Latin letters in reader text`);
  return {};
}

// After the items: the inventory (each passage with its verses' text), the count, and the root و ع د accounted for.
export function finishWave6(root, sec, out, q, err, NAMES) {
  const files = {}, ids = new Set(out.map(e => e.id));
  const jf = path.join(root, 'content/extra', sec.id + '-jard.json'), lf = path.join(root, 'content/extra', sec.id + '-lex.json');
  if (!fs.existsSync(jf)) return { files, extra: {} };
  const covered = new Set(), je = {};
  const stats = { n: 0, v: 0, lafz: 0, surahs: 0, side: {}, form: {}, dar: {} };
  const items = JSON.parse(fs.readFileSync(jf, 'utf8')).map(j => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2], b = m && (m[3] ? +m[3] : +m[2]);
    if (!m || !q[s] || b > q[s].length || b < a || b - a > 4) err(`jard: bad ref ${j.ref}`);
    for (let k = a; k <= b; k++) { if (covered.has(s + ':' + k)) err(`jard: verse ${s}:${k} is in two entries`); covered.add(s + ':' + k); }
    if (!SIDE.has(j.side) || (j.also || []).some(x => !SIDE.has(x) || x === j.side)) err(`jard: ${j.ref} has an unknown side`);
    if (!FORMS.includes(j.form) || !DAR.includes(j.dar) || typeof j.lafz !== 'boolean') err(`jard: ${j.ref} needs form, dar and lafz`);
    if (!len(j.who, 2, 60) || !len(j.wad, 4, 80) || typeof j.shart !== 'string' || !len(j.note, 20, 260)) err(`jard: ${j.ref} needs who, shart, wad and a note`);
    if (latin([j.who, j.shart, j.wad, j.note].join(' '))) err(`jard: ${j.ref}: Latin letters in reader text`);
    if (j.side === 'waid' && !j.lafz) err(`jard: ${j.ref}: waid is only for punishment the verse itself calls وعد`);
    if (j.e !== undefined && !ids.has(j.e)) err(`jard: ${j.ref} points to entry ${j.e}, which does not exist`);
    if (j.e) je[j.e] = (je[j.e] || 0) + 1;
    stats.n++; stats.side[j.side] = (stats.side[j.side] || 0) + 1; stats.form[j.form] = (stats.form[j.form] || 0) + 1; stats.dar[j.dar] = (stats.dar[j.dar] || 0) + 1; if (j.lafz) stats.lafz++;
    const x = { s, a: a === b ? String(a) : `${a}-${b}`, t: q[s].slice(a - 1, b), g: j.side, w: j.who, sh: j.shart, wd: j.wad, d: j.note, f: j.form, dr: j.dar };
    if (j.also && j.also.length) x.al = j.also;
    if (j.lafz) x.l = 1;
    if (j.e) x.e = j.e;
    return x;
  });
  items.sort((x, y) => x.s - y.s || parseInt(x.a) - parseInt(y.a));
  stats.v = covered.size; stats.surahs = new Set(items.map(x => x.s)).size;
  files[sec.id + '-jard'] = { names: NAMES, items };
  // The root و ع د: every verse with one of its words is either a passage of the inventory with lafz, or in the lex file.
  const lex = fs.existsSync(lf) ? JSON.parse(fs.readFileSync(lf, 'utf8')) : null;
  let root6 = null;
  if (lex) {
    for (const l of lex) if (!/^\d{1,3}:\d{1,3}$/.test(l.ref) || !len(l.who, 2, 60) || !len(l.why, 4, 220) || latin(l.who + l.why)) err(`lex: ${l.ref} needs who and why`);
    const lexed = new Set(lex.map(l => l.ref));
    const wordsOf = rootWords(root), inJ = new Set();
    for (const x of items) if (x.l) { const [f, t = f] = x.a.split('-').map(Number); for (let k = f; k <= t; k++) inJ.add(x.s + ':' + k); }
    const vs = [...new Set(wordsOf.map(w => w.ref))];
    for (const r of vs) if (!inJ.has(r) && !lexed.has(r)) err(`root و ع د at ${r} is neither in the inventory (with lafz) nor in wuud-lex.json`);
    root6 = { occ: wordsOf.length, verses: vs.length, inJ: vs.filter(r => inJ.has(r)).length, other: lex.map(l => { const [s, a] = l.ref.split(':').map(Number); return { s, a, w: l.who, d: l.why }; }) };
  }
  return { files, extra: { shelves: SHELVES6.map(([t, line, ks]) => [t, line, ks.filter(k => out.some(e => e.g === k))]).filter(s => s[2].length), stats, je, root: root6 } };
}
// Every occurrence of the root و ع د, from the app's own morphology corpus (content/words/corpus.json).
function rootWords(root) {
  const c = JSON.parse(fs.readFileSync(path.join(root, 'content/words/corpus.json'), 'utf8'));
  const qj = JSON.parse(fs.readFileSync(path.join(root, 'content/words/quran.json'), 'utf8'));
  const r = c.roots.find(x => x.r === 'وعد'); if (!r) throw new Error('corpus: no root وعد');
  const starts = []; let n = 0; for (const a of qj.ayahs) { starts.push(n); n += a.length; }
  const out = [];
  for (const l of r.lem) for (let i = 0; i < l.occ.length; i += 2) { const vi = l.occ[i]; let s = starts.length - 1; while (starts[s] > vi) s--; out.push({ ref: `${s + 1}:${vi - starts[s] + 1}`, lemma: l.l }); }
  return out;
}
