// The seventh wave: «خطوات الشيطان». Our enemy as the Quran tells of him: who he is, his first round with Adam, his
// record with peoples and prophets, his tools («steps»), how the same game goes on today and tomorrow, the self's own
// whisper beside his, how to beat him, and the end of the story. The title is the Quran's own words, said four times:
// «لا تتبعوا خطوات الشيطان».
// content/extra/khutuwat.json: the explained entries. Each one (but the opening two) has alan («وين تشوفها اليوم»: the
// same step in today's life) and ilaj (two or three things that close the door). One entry of the nafs group has qarn,
// a table that sets the whisper of Satan beside the whisper of the self.
// content/extra/khutuwat-jard.json: the inventory, every passage of the mushaf that speaks of Satan (and the verses on
// the self's own whisper), with its side, its tag (the tool or the topic), who acts in it and a line on it.
// content/extra/khutuwat-skip.json: the verses the word search found that are not about him, with why.
// Sources are tafsir quotes, and quotes from the books of Ibn al-Qayyim, Ibn Taymiyya and Ibn al-Jawzi (with the page).
// Drawn by the second-wave engine (scripts/extra.mjs, src/extra.js) with its own home and screens in src/wave7.js.
// Arabic only: the English build leaves the section out until content-en/extra/khutuwat.json exists, and leaves
// the inventory (and the verses left out) out until content-en/extra/khutuwat-jard.json (and -skip.json) exist.
// The English labels below are read at call time (getters): build.mjs sets QISAS_LANG after the imports.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['fahm', 'قبل ما تبدأ', 38, 'ليش القرآن يعرّفك بعدوك، وكيف تقرأ هالقسم'],
  ['man', 'من هو عدوك؟', 12, 'اسمه، وأصله، وجنوده، ووش ما يقدر عليه'],
  ['adam', 'الجولة الأولى: مع آدم', 28, 'من أول رفض، لين أول توبة'],
  ['sijill', 'سجله مع الناس', 205, 'مع الأمم، ومع الأنبياء، ومع المؤمنين'],
  ['khutuwat', 'خطواته وأدواته', 350, 'كل أداة بالاسم اللي سماها القرآن'],
  ['zaman', 'نفس اللعبة اليوم وبكرة', 265, 'أساليبه ما تتغير، لأن الإنسان ما تغير'],
  ['nafs', 'الشيطان ولا نفسك؟', 180, 'وسوسة العدو، ووسوسة النفس، والفرق بينهما'],
  ['ghalaba', 'كيف تغلبه', 150, 'أسلحتك من القرآن، وكيف تستعملها صح'],
  ['nihaya', 'آخر القصة', 0, 'يوم يتبرأ من كل اللي تبعوه'],
];
const EN = () => process.env.QISAS_LANG === 'en';
const G_EN = {
  fahm: ['Before you start', 'Why the Qur\'an introduces you to your enemy, and how to read this section'],
  man: ['Who is your enemy?', 'His name, his origin, his soldiers, and what he cannot do'],
  adam: ['Round one: Adam', 'From the first refusal to the first repentance'],
  sijill: ['His record with people', 'With nations, with prophets, and with believers'],
  khutuwat: ['His steps and his tools', 'Each tool by the name the Qur\'an gave it'],
  zaman: ['The same game, today and tomorrow', 'His ways don\'t change, because people haven\'t changed'],
  nafs: ['Satan, or your own self?', 'The enemy\'s whisper, the self\'s whisper, and the difference'],
  ghalaba: ['How to beat him', 'Your weapons from the Qur\'an, and how to use them well'],
  nihaya: ['The end of the story', 'The day he disowns everyone who followed him'],
};
export const WAVE7 = [
  { id: 'khutuwat', get t() { return EN() ? 'The Footsteps of Satan' : 'خطوات الشيطان'; },
    get s() { return EN() ? 'Your enemy as the Qur\'an describes him: who he is, how he works, and how to beat him' : 'عدوك كما عرّفك به القرآن: من هو، وكيف يشتغل، وكيف تغلبه'; },
    art: 114, hue: 350, get unit() { return EN() ? 'entry' : 'مدخل'; },
    get groups() { return EN() ? G.map(([k, , h]) => [k, G_EN[k][0], h, G_EN[k][1]]) : G; }, arOnly: true },
];
export const KEEP7 = { khutuwat: ['alan', 'ilaj', 'qarn'] };
// The sides of the inventory (the groups a passage can belong to) and who acts in it.
export const SIDES7 = ['man', 'adam', 'sijill', 'khutuwat', 'ghalaba', 'nihaya', 'nafs'];
export const WHO7 = { iblis: 'إبليس', shaytan: 'الشيطان', shayatin: 'الشياطين', qarin: 'القرين', ins: 'شياطين الإنس', nafs: 'النفس والهوى' };
const WHO7_EN = { iblis: 'Iblees', shaytan: 'Satan', shayatin: 'The devils', qarin: 'The companion devil', ins: 'Devils among people', nafs: 'The self and its desires' };
// English text is checked for length with about 1.75 times the room of the Arabic, and may hold Latin letters.
const latin = t => !EN() && /[A-Za-z]/.test(t);
const room = b => EN() ? Math.round(b * 1.75) : b;
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= room(b);
// The English edition ships the inventory (or the verses left out) only once its file is translated.
const enHas = f => !EN() || fs.existsSync(new URL(`../content-en/extra/${f}.json`, import.meta.url));

export function checkWave7(id, e, q, all, err) {
  if (id !== 'khutuwat') return {};
  if (e.group === 'fahm') { if (e.alan !== undefined || e.ilaj !== undefined) err(`${e.id}: an opening entry has no alan or ilaj`); }
  else {
    if (!len(e.alan, 30, 260)) err(`${e.id}: alan is «وين تشوفها اليوم» in 30-260 chars`);
    if (!(Array.isArray(e.ilaj) && e.ilaj.length >= 2 && e.ilaj.length <= 3 && e.ilaj.every(x => len(x, 12, 170)))) err(`${e.id}: ilaj is 2-3 things to do, 12-170 chars each`);
  }
  if (e.qarn !== undefined && !(e.group === 'nafs' && Array.isArray(e.qarn) && e.qarn.length >= 4 && e.qarn.length <= 8 && e.qarn.every(r => Array.isArray(r) && r.length === 3 && r.every(c => len(c, 2, 90))))) err(`${e.id}: qarn is 4-8 rows of [side, Satan, the self] in a nafs entry`);
  if (latin([e.alan || '', ...(e.ilaj || []), ...(e.qarn || []).flat()].join(' '))) err(`${e.id}: Latin letters in reader text`);
  return {};
}

// After the items: the inventory with each passage's verses, the entry that explains it, the count, and the words.
export function finishWave7(root, sec, out, q, err, NAMES) {
  const files = {}, jf = path.join(root, 'content/extra', sec.id + '-jard.json'), sf = path.join(root, 'content/extra', sec.id + '-skip.json');
  // How often the Quran names him: the word شيطان (one and many) and the name إبليس, counted on the mushaf text.
  const words = { shaytan: 0, shayatin: 0, iblis: 0 };
  const bare = t => t.replace(/[ً-ْٰۖ-ۭـ]/g, '');
  for (const s in q) for (const t of q[s]) for (const w of bare(t).split(' ')) {
    if (/^(?:[وف]?(?:ب|ل|ك)?)(?:ال|ل)?شيطان/.test(w)) words.shaytan++;
    else if (/^(?:[وف]?(?:ب|ل|ك)?)(?:ال|ل)?شياطين/.test(w)) words.shayatin++;
    if (/إبليس/.test(w)) words.iblis++;
  }
  if (!fs.existsSync(jf) || !enHas(sec.id + '-jard')) return { files, extra: { words } };
  // Which entry explains a verse: the first entry (in reading order) that quotes it, preferring the passage's own side.
  const where = {};
  for (const x of out) for (const v of x.v) { const [a, b = a] = v.a.split('-').map(Number); for (let k = a; k <= b; k++) (where[v.s + ':' + k] ||= []).push(x); }
  const covered = new Set(), je = {};
  const stats = { n: 0, v: 0, surahs: 0, side: {}, who: {}, tags: {} };
  const items = JSON.parse(fs.readFileSync(jf, 'utf8')).map(j => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2], b = m && (m[3] ? +m[3] : +m[2]);
    if (!m || !q[s] || b > q[s].length || b < a || b - a > 9) err(`jard: bad ref ${j.ref}`);
    const hits = [];
    for (let k = a; k <= b; k++) { const r = s + ':' + k; if (covered.has(r)) err(`jard: verse ${r} is in two passages`); covered.add(r); hits.push(...(where[r] || [])); }
    if (!SIDES7.includes(j.side)) err(`jard: ${j.ref} has an unknown side ${j.side}`);
    if (!WHO7[j.who]) err(`jard: ${j.ref} has an unknown who ${j.who}`);
    if (!len(j.tag, 2, 24) || !len(j.note, 20, 240) || latin(j.tag + j.note)) err(`jard: ${j.ref} needs a tag and a note`);
    const e = hits.find(x => x.g === j.side) || hits[0];
    stats.n++; stats.side[j.side] = (stats.side[j.side] || 0) + 1; stats.who[j.who] = (stats.who[j.who] || 0) + 1;
    (stats.tags[j.side] ||= {})[j.tag] = (stats.tags[j.side][j.tag] || 0) + 1;
    const x = { s, a: a === b ? String(a) : `${a}-${b}`, t: q[s].slice(a - 1, b), g: j.side, tg: j.tag, w: j.who, d: j.note };
    if (e) { x.e = e.id; je[e.id] = (je[e.id] || 0) + 1; }
    return x;
  });
  items.sort((x, y) => x.s - y.s || parseInt(x.a) - parseInt(y.a));
  stats.v = covered.size; stats.surahs = new Set(items.map(x => x.s)).size;
  const skip = fs.existsSync(sf) && enHas(sec.id + '-skip') ? JSON.parse(fs.readFileSync(sf, 'utf8')).map(k => {
    const m = /^(\d{1,3}):(\d{1,3})$/.exec(k.ref || ''); if (!m || !q[+m[1]] || !q[+m[1]][+m[2] - 1] || !len(k.why, 8, 260) || latin(k.why)) err(`skip: ${k.ref} needs a verse and why`);
    if (covered.has(k.ref)) err(`skip: ${k.ref} is also in a passage`);
    return { s: +m[1], a: +m[2], d: k.why };
  }) : [];
  files[sec.id + '-jard'] = { names: NAMES, items, skip };
  return { files, extra: { stats, je, words, who: EN() ? WHO7_EN : WHO7 } };
}
