// «ليست سواء»: words we take for one meaning, and how the Quran keeps them apart (سنة وعام، جاء وأتى، أب ووالد...).
// content/extra/sawa.json: one entry per group of near-synonyms. Besides the common fields each has words (every word of
// the group and its meaning in one line), the word as written inside each verse quote (vw, to light it), swap («جرّب
// تبدّلها»: one verse, its word, the other word and what would be lost; the app never shows an altered verse), tard
// («هل الفرق يطّرد؟»: does the difference hold in every place, and where it fails), daraja (qawi / mashhur / khilaf),
// rel (other groups) and kalimat (the short version of the same difference in «كلمات القرآن», linked, not copied).
// The two opening entries (group fahm) have none of these. Occurrence counts are left out on purpose: the corpus lemmas
// mix senses (حميم the friend and the hot water, أيد the noun and the verb), so a typed or a counted number would mislead.
// Drawn by the second-wave engine (scripts/extra.mjs, src/extra.js) with its own home and screens in src/sawa.js.
// The English edition (QISAS_LANG=en, set by the build after imports, so read at call time) gets its labels from
// the English tables below and its prose from content-en/extra/sawa.json; the words compared (words[].w, swap.w/to,
// verses[].w) stay Arabic, taken from the Arabic file. Until content-en/extra/sawa.json exists the English build
// leaves the section out.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['fahm', 'قبل ما تبدأ', 38, 'هل في القرآن كلمتين بنفس المعنى بالضبط؟'],
  ['allah', 'الله وأفعاله', 262, 'خلق وجعل، أنزل ونزّل، شاء وأراد'],
  ['zaman', 'الزمن', 205, 'سنة وعام، دهر وعصر، حين ووقت'],
  ['nas', 'الناس والقرابة', 20, 'أب ووالد، امرأة وزوج، إخوة وإخوان'],
  ['jasad', 'الجسد والنفس', 330, 'قلب وفؤاد، نفس وروح، عين وبصر'],
  ['haraka', 'الحركة والأفعال', 140, 'جاء وأتى، رأى ونظر، رجع وعاد'],
  ['kalam', 'الكلام والعلم', 225, 'قال وتكلّم، علم وعرف، نبأ وخبر'],
  ['mashair', 'المشاعر', 345, 'خوف وخشية، حزن وبث، حب وود'],
  ['ibada', 'الإيمان والعبادة', 160, 'إسلام وإيمان، حمد وشكر، توبة وإنابة'],
  ['dhunub', 'الذنوب والانحراف', 0, 'ذنب وإثم، كفر وشرك، مكر وكيد'],
  ['akhira', 'الآخرة والجزاء', 28, 'بعث وحشر، جنة وفردوس، ثواب وأجر'],
  ['kawn', 'الكون والطبيعة', 190, 'ريح ورياح، مطر وغيث، بحر ويمّ'],
  ['ashya', 'البيوت والأشياء', 40, 'بيت ودار، قصر وصرح، كأس وكوب'],
  ['hal', 'الحال: الضر والفقر', 15, 'فقير ومسكين، مرض وسقم، ضر وبأساء'],
  ['quwwa', 'القوة والغلبة', 300, 'قوة وبطش، عز وسلطان، كبير وعظيم'],
  ['siyagh', 'صيغتان من كلمة وحدة', 110, 'استطاع واسطاع، أنجى ونجّى، شاهد وشهيد'],
];
const EN = () => process.env.QISAS_LANG === 'en';
// English: [title, line]; the Arabic words in a line stay Arabic, a left-to-right mark after each one keeps the
// list in order inside the English line.
const G_EN = {
  fahm: ['Before you start', 'Does the Qur\'an have two words with exactly the same meaning?'],
  allah: ['Allah and His acts', 'خلق and جعل, أنزل and نزّل, شاء and أراد'],
  zaman: ['Time', 'سنة and عام, دهر and عصر, حين and وقت'],
  nas: ['People and family', 'أب and والد, امرأة and زوج, إخوة and إخوان'],
  jasad: ['Body and soul', 'قلب and فؤاد, نفس and روح, عين and بصر'],
  haraka: ['Movement and deeds', 'جاء and أتى, رأى and نظر, رجع and عاد'],
  kalam: ['Speech and knowledge', 'قال and تكلّم, علم and عرف, نبأ and خبر'],
  mashair: ['Feelings', 'خوف and خشية, حزن and بث, حب and ود'],
  ibada: ['Faith and worship', 'إسلام and إيمان, حمد and شكر, توبة and إنابة'],
  dhunub: ['Sins and going astray', 'ذنب and إثم, كفر and شرك, مكر and كيد'],
  akhira: ['The Hereafter and reward', 'بعث and حشر, جنة and فردوس, ثواب and أجر'],
  kawn: ['The universe and nature', 'ريح and رياح, مطر and غيث, بحر and يمّ'],
  ashya: ['Homes and things', 'بيت and دار, قصر and صرح, كأس and كوب'],
  hal: ['Hardship and need', 'فقير and مسكين, مرض and سقم, ضر and بأساء'],
  quwwa: ['Strength and might', 'قوة and بطش, عز and سلطان, كبير and عظيم'],
  siyagh: ['Two forms of one word', 'استطاع and اسطاع, أنجى and نجّى, شاهد and شهيد'],
};
const ltr = t => t.replace(/([\u0600-\u06FF])(?=[ ,])/g, '$1\u200E');
const GE = G.map(([k, t, h, line]) => [k, G_EN[k][0], h, ltr(G_EN[k][1])]);
export const SAWA = [
  { id: 'sawa', get t() { return EN() ? 'Not Alike' : 'ليست سواء'; }, get s() { return EN() ? 'Words we take as one meaning, and the Qur\'an keeps apart' : 'كلمات نحسبها بمعنى واحد، والقرآن يفرّق بينها'; },
    art: 96, hue: 170, get unit() { return EN() ? 'difference' : 'فرق'; }, get groups() { return EN() ? GE : G; }, arOnly: true },
];
export const KEEP_SAWA = { sawa: ['words', 'swap', 'tard', 'daraja', 'rel', 'kalimat'] };
const DARAJA = { qawi: 'فرق قوي', mashhur: 'فرق مشهور', khilaf: 'فيه خلاف' };
const DARAJA_EN = { qawi: 'Strong difference', mashhur: 'Well-known difference', khilaf: 'Debated' };
const TASH = /[ً-ْٰ]/;
const latin = t => !EN() && /[A-Za-z]/.test(t);
// English runs longer than Arabic: its length limits are about 1.75 times the Arabic ones.
const len = (v, a, b) => { const r = EN() ? 1.75 : 1; return typeof v === 'string' && v.trim().length >= a && v.trim().length <= Math.round(b * r); };
// The Arabic entries by id (English edition: the words compared are taken from them).
let AR_BY_ID;
const arById = () => AR_BY_ID ||= new Map(JSON.parse(fs.readFileSync(new URL('../content/extra/sawa.json', import.meta.url), 'utf8')).map(e => [e.id, e]));

export function checkSawa(id, e, q, all, err, parseRef) {
  if (id !== 'sawa') return {};
  const x = {};
  if (EN() && e.group !== 'fahm') {
    // the words compared are Arabic in every edition: whatever the translation holds, they come from the Arabic file
    const a = arById().get(e.id);
    if (!a || (a.words || []).length !== (e.words || []).length || !a.swap !== !e.swap) err(`${e.id}: not the same words and swap as the Arabic entry`);
    else {
      e.words.forEach((w, k) => { w.w = a.words[k].w; });
      if (e.swap) { e.swap.w = a.swap.w; e.swap.to = a.swap.to; }
      (e.verses || []).forEach((v, k) => { const av = (a.verses || [])[k]; if (av && av.ref === v.ref && av.w) v.w = av.w; });
    }
  }
  if (e.group === 'fahm') {
    for (const k of ['words', 'swap', 'tard', 'daraja']) if (e[k] !== undefined) err(`${e.id}: an opening entry has no ${k}`);
    return x;
  }
  if (!Array.isArray(e.words) || e.words.length < 2 || e.words.length > 8 || e.words.some(w => !len(w.w, 1, 24) || !len(w.m, 6, 110))) err(`${e.id}: words is 2-8 of {w, m}`);
  if (!DARAJA[e.daraja]) err(`${e.id}: daraja is qawi, mashhur or khilaf`);
  if (!len(e.tard, 40, 600)) err(`${e.id}: tard in 40-600 chars`);
  if (!Array.isArray(e.verses) || e.verses.length < 2) err(`${e.id}: at least two verses`);
  // The word as written inside each quote, to light it in the verse.
  x.vw = (e.verses || []).map(v => { const w = String(v.w || '').normalize('NFC'); if (!w || !String(v.quote).normalize('NFC').includes(w)) err(`${e.id}: verse ${v.ref} has no word w inside its quote`); return w; });
  if (e.swap) {
    const s = e.swap, r = parseRef(s.ref);
    if (!r || r.a !== r.b || !q[r.s] || !q[r.s][r.a - 1].includes(String(s.quote).normalize('NFC'))) err(`${e.id}: swap quote is not exact text of ${s.ref}`);
    if (!s.w || !String(s.quote).normalize('NFC').includes(String(s.w).normalize('NFC'))) err(`${e.id}: swap word is not inside its quote`);
    if (!len(s.to, 1, 24) || TASH.test(s.to)) err(`${e.id}: swap.to is a plain word without tashkeel (it is not mushaf text)`);
    if (!len(s.why, 40, 450)) err(`${e.id}: swap.why in 40-450 chars`);
    for (const m of s.why.matchAll(/«([^»]*)»/g)) if (TASH.test(m[1]) && !all.includes(m[1].trim().normalize('NFC'))) err(`${e.id}: «${m[1].slice(0, 30)}» in swap has tashkeel but is not mushaf text`);
    x.swap = { s: r.s, a: r.a, q: String(s.quote).normalize('NFC'), w: String(s.w).normalize('NFC'), to: s.to, why: s.why };
  }
  if (latin([e.tard, e.swap && e.swap.why, ...(e.words || []).flatMap(w => [w.w, w.m])].filter(Boolean).join(' '))) err(`${e.id}: Latin letters in reader text`);
  return x;
}

// After the items: rel and kalimat point at real things; the count of each daraja for the home.
export function finishSawa(root, sec, out, err) {
  const ids = new Set(out.map(x => x.id));
  const fq = path.join(root, 'content/words/furuq.json');
  const furuq = fs.existsSync(fq) ? Object.fromEntries(JSON.parse(fs.readFileSync(fq, 'utf8')).entries.map(f => [f.id, f.title])) : {};
  const stats = { qawi: 0, mashhur: 0, khilaf: 0, swap: 0 };
  for (const x of out) {
    for (const r of x.rel || []) if (!ids.has(r)) err(`${x.id}: rel ${r} is not an entry`);
    if (x.kalimat && !furuq[x.kalimat]) err(`${x.id}: kalimat ${x.kalimat} is not in content/words/furuq.json`);
    if (x.kalimat) x.kalimat = { id: x.kalimat, t: furuq[x.kalimat] };
    if (x.daraja) stats[x.daraja]++;
    if (x.swap) stats.swap++;
  }
  return { extra: { stats, daraja: EN() ? DARAJA_EN : DARAJA } };
}
