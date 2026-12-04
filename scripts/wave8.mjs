// The eighth wave: «ذو الفضل العظيم». Allah's bounty as the Quran and the Sunna tell of it: what فضل means, the
// measures that make a small deed's reward easier to picture (with a short film for each), the multiplying, His
// bounty in this life and in the hereafter, the guidance, the treasures that never lessen, and how people meet it.
// The title is the Quran's own words, said again and again: «والله ذو الفضل العظيم».
// content/extra/fadl.json: the explained entries. Each may carry amal / ajr (the deed and what Allah gives for it,
// for the share card), takhayyal («تخيّل»: a scene to picture), miqyas (worldly numbers only: the mountain, the sea,
// the days; never a size or a weight for the reward itself) and film (one of the films below).
// Hadith come only from the vetted bank content/extra/fadl-hadith.json (words cut verbatim from the corpus by the
// writing tools; the Sunan with their standard number and grade). An entry names a bank key and may shorten the words.
// content/extra/fadl-films.json: the films. Each scene has a caption, and the layers of its picture that are on;
// a caption in «» must be words of the scene's bank hadith, one in ﴿﴾ exact mushaf text.
// content/extra/fadl-jard.json: the inventory, every passage of the mushaf about His bounty, with its side, tag, who
// receives, the deed, the bounty, a line on it, this life or the next, and whether the passage names it in a word
// of the roots ف ض ل، ض ع ف، ن ع م، م ن ن، ع ط و (content/extra/fadl-root.json, every such word of the mushaf).
// content/extra/fadl-lex.json: the root words that are not about His bounty, with why.
// Arabic only: the English build leaves the section out until it is translated.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['fahm', 'قبل ما تبدأ', 42, 'وش يعني «فضل»؟ وليش هو عظيم؟'],
  ['maqayees', 'مقاييس الفضل', 28, 'عمل صغير، وأجر بحجم الجبال: نقرّبه بأرقام الدنيا'],
  ['mudaafa', 'يضاعف لمن يشاء', 140, 'الحسنة بعشر، والحبة بسبعمئة، وبغير حساب'],
  ['dunya', 'فضله عليك اليوم', 190, 'الرزق والنعم اللي ما تنعد، ولولا فضل الله'],
  ['huda', 'أعظم الفضل', 215, 'الهداية، والقرآن، والرسول صلى الله عليه وسلم'],
  ['akhira', 'فضله في الآخرة', 160, 'ما لا عين رأت، والزيادة فوق الجنة'],
  ['khazain', 'خزائن لا تنفد', 262, 'يد الله ملأى، وما عنده ما ينقص'],
  ['mawqif', 'وش تسوي بالفضل؟', 330, 'الشكر، والسؤال، والفرح، وإياك والبخل والحسد'],
];
export const WAVE8 = [
  { id: 'fadl', t: 'ذو الفضل العظيم', s: 'عطاء الله في القرآن والسنة: عمل صغير وأجر عظيم، ونعم ما تنعد', art: 36, hue: 38, unit: 'مدخل', groups: G, arOnly: true },
];
export const KEEP8 = { fadl: ['amal', 'ajr', 'takhayyal', 'miqyas', 'film'] };
// The sides of the inventory and the groups their passages open (sifa → khazain, lawla and tafdil → dunya / huda).
export const SIDES8 = { sifa: 'صفة الله في الفضل', mudaafa: 'المضاعفة والزيادة', akhira: 'فضله في الآخرة', dunya: 'فضله في الدنيا', lawla: 'لولا فضل الله', huda: 'فضل الهداية والدين', tafdil: 'تفضيل من شاء من خلقه', mawqif: 'كيف يقابل الناس الفضل' };
export const ROOTS8 = { 'فضل': 'ف ض ل', 'ضعف': 'ض ع ف', 'نعم': 'ن ع م', 'منن': 'م ن ن', 'عطو': 'ع ط و' };
const SUNAN = { abudawud: 'سنن أبي داود', tirmidhi: 'سنن الترمذي', nasai: 'سنن النسائي', ibnmajah: 'سنن ابن ماجه' };
const BOOKS = { bukhari: 'صحيح البخاري', muslim: 'صحيح مسلم', ...SUNAN };
const latin = t => /[A-Za-z]/.test(t);
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= b;
const bare = t => String(t).replace(/[ً-ٰٟۖ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي ]+/g, ' ').replace(/\s+/g, ' ').trim();
let BANK;
const bank = root => BANK ||= Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'content/extra/fadl-hadith.json'), 'utf8')).map(h => [h.k, h]));

// The hadith of an entry, from the bank: [{b, k (كتاب), q, g (grade), num}].
export function hadith8(root, e, err) {
  const B = bank(root);
  return (e.h || []).map(h => {
    const x = h && B[h.bank];
    if (!x || !BOOKS[x.b]) { err(`${e.id}: hadith "${h && h.bank}" is not in the bank`); return null; }
    const q = h.q === undefined ? x.q : h.q;
    if (bare(q).split(' ').length < 4 || !bare(x.q).includes(bare(q))) err(`${e.id}: hadith words are not a piece of bank "${h.bank}"`);
    return { b: x.b, k: x.kitab, q, g: x.g, ...(x.num ? { num: x.num } : {}) };
  }).filter(Boolean);
}
export const BOOKS8 = BOOKS;

export function checkWave8(id, e, q, all, err) {
  if (id !== 'fadl') return {};
  const maq = e.group === 'maqayees';
  if ((e.amal === undefined) !== (e.ajr === undefined)) err(`${e.id}: amal and ajr come together`);
  if (e.amal !== undefined && !(len(e.amal, 4, 60) && len(e.ajr, 4, 80))) err(`${e.id}: amal 4-60 chars, ajr 4-80`);
  if (e.takhayyal !== undefined && !len(e.takhayyal, 40, 320)) err(`${e.id}: takhayyal 40-320 chars`);
  if (e.miqyas !== undefined && !(maq && Array.isArray(e.miqyas) && e.miqyas.length >= 2 && e.miqyas.length <= 6 && e.miqyas.every(m => m && len(m.n, 1, 24) && len(m.t, 4, 90)))) err(`${e.id}: miqyas is 2-6 rows {n, t} in a maqayees entry`);
  if (maq && (e.amal === undefined || e.takhayyal === undefined || !(e.h && e.h.length))) err(`${e.id}: a maqayees entry needs amal, ajr, takhayyal and a hadith`);
  if (latin([e.amal || '', e.ajr || '', e.takhayyal || '', ...(e.miqyas || []).flatMap(m => [m.n, m.t])].join(' '))) err(`${e.id}: Latin letters in reader text`);
  return {};
}

// The films: checked here, shipped inside the section's file.
function films(root, q, err, items, all) {
  const f = path.join(root, 'content/extra/fadl-films.json'); if (!fs.existsSync(f)) return [];
  const B = bank(root), ids = new Set(), text = (s, a) => q[s] && q[s][a - 1] || '';
  const list = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const F of list) {
    const E = m => err(`film ${F.id}: ${m}`);
    if (!/^[a-z0-9]+$/.test(F.id || '') || ids.has(F.id)) E('needs a unique latin id'); ids.add(F.id);
    if (!len(F.t, 4, 40) || !len(F.k, 3, 40)) E('t (title) 4-40 chars and k (the deed) 3-40');
    if (!Array.isArray(F.s) || F.s.length < 5 || F.s.length > 14) E('5-14 scenes');
    (F.s || []).forEach((s, i) => {
      if (!(s.d >= 3 && s.d <= 8)) E(`scene ${i + 1}: d is 3-8 seconds`);
      if (!len(s.c, 2, 120) || (s.sub !== undefined && !len(s.sub, 2, 140)) || (s.big !== undefined && !len(s.big, 1, 16))) E(`scene ${i + 1}: c 2-120 chars, sub 2-140, big 1-16`);
      const t = [s.c, s.sub || '', s.big || ''].join(' ');
      if (latin(t)) E(`scene ${i + 1}: Latin letters`);
      if (s.on !== undefined && !(Array.isArray(s.on) && s.on.every(x => /^[a-z0-9]+$/.test(x)))) E(`scene ${i + 1}: on is a list of layer names`);
      for (const m of t.matchAll(/«([^»]+)»/g)) {
        const h = s.bank && B[s.bank];
        if (!h) E(`scene ${i + 1}: «${m[1].slice(0, 20)}» needs the scene's bank hadith`);
        else if (/[ًٌٍَُِّْ]/.test(m[1]) && !bare(h.q).includes(bare(m[1]))) E(`scene ${i + 1}: «${m[1].slice(0, 30)}» is not words of bank "${s.bank}"`);
        else if (/[ًٌٍَُِّْ]/.test(m[1]) && !h.q.normalize('NFC').includes(m[1].normalize('NFC').replace(/ـ/g, ''))) E(`scene ${i + 1}: «${m[1].slice(0, 30)}» must keep the bank's exact letters and marks`);
      }
      if (s.bank && !B[s.bank]) E(`scene ${i + 1}: bank "${s.bank}" is unknown`);
      for (const m of t.matchAll(/﴿([^﴾]+)﴾/g)) if (!all.includes(m[1].trim().normalize('NFC'))) E(`scene ${i + 1}: ﴿${m[1].slice(0, 20)}﴾ is not mushaf text`);
    });
    const end = F.end || {};
    if (!Array.isArray(end.v) || !end.v.length || end.v.some(v => { const m = /^(\d+):(\d+)$/.exec(v.ref || ''); return !m || !text(+m[1], +m[2]).includes(String(v.q).normalize('NFC')); })) E('end.v: verses with ref "s:a" and exact words');
    if (!len(end.say, 6, 90)) E('end.say 6-90 chars');
    F.end.v = end.v.map(v => ({ ...v, n: v.ref }));
    // The hadith the film stands on, shown in full under it with its book.
    F.hd = [...new Set(F.s.map(s => s.bank).filter(Boolean))].map(k => ({ n: BOOKS[B[k].b], k: B[k].kitab, q: B[k].q, g: B[k].g }));
    const by = items.filter(x => x.film === F.id); if (by.length > 1) E('more than one entry uses this film'); if (by[0]) F.e = by[0].id;
  }
  return list;
}

// After the items: the films, the inventory with the entry that explains each passage, the count, and the words.
export function finishWave8(root, sec, out, q, err, NAMES, all) {
  const files = {}, jf = path.join(root, 'content/extra', sec.id + '-jard.json'), lf = path.join(root, 'content/extra', sec.id + '-lex.json');
  const fl = films(root, q, err, out, all);
  for (const x of out) if (x.film && !fl.some(F => F.id === x.film)) err(`${x.id}: film "${x.film}" is not in fadl-films.json`);
  // Every word of the five roots in the mushaf (the writing tools made the list from the mushaf's morphology).
  const roots = JSON.parse(fs.readFileSync(path.join(root, 'content/extra/fadl-root.json'), 'utf8'));
  const words = { all: roots.length, verses: new Set(roots.map(w => w.ref)).size, root: {} };
  for (const w of roots) words.root[w.root] = (words.root[w.root] || 0) + 1;
  if (!fs.existsSync(jf)) return { files, extra: { films: fl, words, roots: ROOTS8 } };
  const where = {};
  for (const x of out) for (const v of x.v) { const [a, b = a] = v.a.split('-').map(Number); for (let k = a; k <= b; k++) (where[v.s + ':' + k] ||= []).push(x); }
  const GROUP = { sifa: 'khazain', lawla: 'dunya', tafdil: 'huda' };
  const covered = new Set(), je = {};
  const stats = { n: 0, v: 0, surahs: 0, side: {}, dar: { d: 0, a: 0, da: 0 }, tags: {}, lafz: 0 };
  const items = JSON.parse(fs.readFileSync(jf, 'utf8')).map(j => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2], b = m && (m[3] ? +m[3] : +m[2]);
    if (!m || !q[s] || b > q[s].length || b < a || b - a > 4) err(`jard: bad ref ${j.ref}`);
    const hits = [];
    for (let k = a; k <= b; k++) { const r = s + ':' + k; if (covered.has(r)) err(`jard: verse ${r} is in two passages`); covered.add(r); hits.push(...(where[r] || [])); }
    if (!SIDES8[j.side]) err(`jard: ${j.ref} has an unknown side ${j.side}`);
    if (!len(j.tag, 2, 24) || !len(j.note, 20, 240) || !len(j.who, 2, 50) || !len(j.fadl, 4, 80) || typeof j.amal !== 'string' || !['d', 'a', 'da'].includes(j.dar) || typeof j.lafz !== 'boolean') err(`jard: ${j.ref} needs tag, who, amal, fadl, note, dar and lafz`);
    if (latin(j.tag + j.note + j.who + j.amal + j.fadl)) err(`jard: ${j.ref} has Latin letters`);
    if (j.lafz && !roots.some(w => { const [ws, wa] = w.ref.split(':').map(Number); return ws === s && wa >= a && wa <= b; })) err(`jard: ${j.ref} says lafz but holds no root word`);
    const g = GROUP[j.side] || j.side, e = hits.find(x => x.g === g) || hits[0];
    stats.n++; stats.side[j.side] = (stats.side[j.side] || 0) + 1; stats.dar[j.dar]++; if (j.lafz) stats.lafz++;
    (stats.tags[j.side] ||= {})[j.tag] = (stats.tags[j.side][j.tag] || 0) + 1;
    const x = { s, a: a === b ? String(a) : `${a}-${b}`, t: q[s].slice(a - 1, b), g: j.side, tg: j.tag, w: j.who, m: j.amal, f: j.fadl, d: j.note, r: j.dar };
    if (j.lafz) x.l = 1;
    if (j.also) x.al = j.also;
    if (e) { x.e = e.id; je[e.id] = (je[e.id] || 0) + 1; }
    return x;
  });
  items.sort((x, y) => x.s - y.s || parseInt(x.a) - parseInt(y.a));
  stats.v = covered.size; stats.surahs = new Set(items.map(x => x.s)).size;
  // Every root word is inside a passage that names it, or in the lex file with why.
  const lex = fs.existsSync(lf) ? JSON.parse(fs.readFileSync(lf, 'utf8')) : [];
  const lexed = new Set(lex.map(l => l.ref));
  for (const w of roots) if (!lexed.has(w.ref) && !items.some(x => x.l && x.s === +w.ref.split(':')[0] && (() => { const [a, b = a] = x.a.split('-').map(Number), v = +w.ref.split(':')[1]; return v >= a && v <= b; })())) err(`lex: root word ${w.word} at ${w.ref} is not accounted for`);
  const skip = lex.map(k => {
    const m = /^(\d{1,3}):(\d{1,3})$/.exec(k.ref || ''); if (!m || !q[+m[1]] || !q[+m[1]][+m[2] - 1] || !len(k.why, 4, 260) || latin(k.why)) err(`lex: ${k.ref} needs a verse and why`);
    if (covered.has(k.ref)) err(`lex: ${k.ref} is also in a passage`);
    return { s: +m[1], a: +m[2], d: k.why, w: roots.filter(w => w.ref === k.ref).map(w => w.word) };
  });
  files[sec.id + '-jard'] = { names: NAMES, items, skip };
  return { files, extra: { films: fl, stats, je, words, roots: ROOTS8, sides: SIDES8 } };
}
