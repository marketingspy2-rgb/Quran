// «قد فعلتُ: خواتيم سورة البقرة». The last two verses of al-Baqarah (2:285-286) read phrase by phrase, with a long stop
// at «ولا تحمل علينا إصرا كما حملته على الذين من قبلنا»: what الإصر is, and fourteen cards of what was on the nations
// before us and what became ours («كان عليهم، وصار لنا»). The name is the answer in Muslim: after each request, «قد فعلت».
// content/extra/qadfaalt.json: the entries. jumal entries carry phrase (their words of 2:285-286, exact), qabl entries
// carry kan and sar ({t, d, tag}: what the claim rests on: quran, sahih (a sound hadith), athar (a companion's saying)),
// and every entry amal («وأنت؟»). Hadith come only from a vetted bank (Bukhari and Muslim, cut verbatim).
// content/extra/qadfaalt-films.json: the moving scenes (مشهد متحرك), drawn by src/isr.js.
// Arabic only: the English build leaves the section out until it is translated.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['layla', 'قصة نزولها', 38, 'من آية خوّفت الصحابة إلى «قد فعلت»'],
  ['jumal', 'جملة جملة', 215, 'نمشي مع الآيتين كلمة كلمة'],
  ['isr', 'وش هو الإصر؟', 28, 'الكلمة، وليش كان على اللي قبلنا ثقيل'],
  ['qabl', 'كان عليهم، وصار لنا', 160, 'أربع عشرة بطاقة: وش خفّف الله عن هالأمة'],
  ['hadiya', 'هدية من فوق', 262, 'فضل الآيتين، الثابت منه فقط'],
  ['khatm', 'الختام', 330, 'كيف تعيش بالآيتين'],
];
export const ISR = [
  { id: 'qadfaalt', t: 'قد فعلتُ: خواتيم سورة البقرة', s: 'آخر آيتين في البقرة، والإصر اللي رفعه الله عنا', art: 21, hue: 38, unit: 'مدخل', groups: G, arOnly: true },
];
export const KEEP_ISR = { qadfaalt: ['amal', 'kan', 'sar', 'phrase'] };
const TAGS = { quran: 'من القرآن', sahih: 'حديث صحيح', athar: 'قول صحابي' };
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= b;

export function checkIsr(id, e, q, all, err) {
  const x = {};
  if (!len(e.amal, 20, 260)) err(`${e.id}: amal («وأنت؟») in 20-260 chars`);
  if (e.group === 'qabl') { for (const k of ['kan', 'sar']) { const c = e[k]; if (!c || !len(c.t, 4, 60) || !len(c.d, 15, 200) || !TAGS[c.tag]) err(`${e.id}: ${k} needs t, d and a tag (${Object.keys(TAGS).join(', ')})`); } }
  else if (e.kan || e.sar) err(`${e.id}: only «كان عليهم، وصار لنا» cards have kan and sar`);
  if (e.group === 'jumal') { if (!e.phrase || !q[2].slice(284, 286).join(' ').includes(String(e.phrase).normalize('NFC'))) err(`${e.id}: phrase is not exact text of 2:285-286`); }
  else if (e.phrase) err(`${e.id}: only «جملة جملة» entries have a phrase`);
  if (/[A-Za-z]/.test([e.amal, e.kan && e.kan.t, e.kan && e.kan.d, e.sar && e.sar.t, e.sar && e.sar.d].filter(Boolean).join(' '))) err(`${e.id}: Latin letters in reader text`);
  return x;
}

// The two verses (to draw them as a path of phrases), the scenes, and the tags of the cards.
export function finishIsr(root, sec, out, q, err) {
  const ids = new Set(out.map(e => e.id));
  const ff = path.join(root, 'content/extra', sec.id + '-films.json');
  const films = fs.existsSync(ff) ? JSON.parse(fs.readFileSync(ff, 'utf8')) : [];
  for (const F of films) {
    if (!/^[a-z0-9-]+$/.test(F.id || '') || !Array.isArray(F.s) || !F.s.length || !F.end) err(`films: ${F.id} needs id, scenes and an end`);
    if (F.e && !ids.has(F.e)) err(`films: ${F.id} points to ${F.e}, not an entry`);
    for (const c of F.s) if (!len(c.c, 2, 140) || !(c.d >= 2 && c.d <= 12)) err(`films: ${F.id} a scene needs a caption (2-140) and 2-12 seconds`);
    for (const v of F.end.v || []) { const [s, a] = String(v.n).split(':'); if (!q[s] || !q[s][a - 1] || !q[s][a - 1].includes(String(v.q).normalize('NFC'))) err(`films: ${F.id} end verse ${v.n} is not exact`); }
    for (const v of F.s) for (const m of `${v.c} ${v.sub || ''} ${v.big || ''}`.matchAll(/﴿([^﴾]*)﴾/g)) if (!Object.values(q).flat().join(' ').includes(m[1].trim().normalize('NFC'))) err(`films: ${F.id} «${m[1].slice(0, 30)}» is not mushaf text`);
  }
  return { files: {}, extra: { films, tags: TAGS, two: [q[2][284], q[2][285]] } };
}
