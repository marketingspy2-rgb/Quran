// «خُلِقَ الإنسان»: the traits the Quran gives الإنسان (عجول، هلوع، كفور، قتور، أكثر شيء جدلا...), each told so the reader
// understands their own nature: a scene from today's life, why it is in us (the tafsir), how to hold it, and how to be
// gentle with it in others. The idea that holds the section (Ibn Ashur at 70:19): the trait explains, it never excuses.
// content/extra/insan.json: the entries. Every entry but the opening ones has mawqif («موقف تعرفه»), imsak («كيف
// تمسكها», 2-3 steps), ghayrak («وإذا شفتها في غيرك») and sual («سؤال لك»). A trait entry (sifat) also has trait (its
// key), dhidd (the virtue it faces) and mir (three moments for «مرآتي», kept on the reader's device only). The cures
// and the people entries name the traits they answer (traits). Any entry may have rel (entries of other sections) and
// film (one of the films).
// content/extra/insan-films.json: short films that play by themselves (the picture is drawn in src/insan.js).
// content/extra/insan-jard.json: the inventory, every verse on human nature with its trait, its kind and a line.
// Drawn by the second-wave engine with its own screens in src/insan.js. Arabic only until translated.
import fs from 'node:fs';
import path from 'node:path';

const EN = () => process.env.QISAS_LANG === 'en'; // read at call time: build.mjs sets the language after imports
const G_AR = [
  ['fahm', 'افهم نفسك', 38, 'ليش ربك يخبرك بعيوبك، وكيف تقرأ هالقسم'],
  ['sifat', 'الصفات', 12, 'صفة صفة: موقف تعرفه، وليش هي فيك، وكيف تمسكها'],
  ['illa', '«إلّا»: العلاج', 160, 'بعد كل داء في القرآن استثناء، وهنا الدواء'],
  ['nas', 'مع الناس', 205, 'نفس الطباع في غيرك: كيف تعذر وتحسن'],
  ['khatm', 'الختام', 265, 'الطريق كله في ثلاث آيات'],
];
// The English edition: the same shelves, names and labels in English (the Arabic output is unchanged).
const G_EN = [
  ['fahm', 'Know yourself', 38, 'Why your Lord tells you your flaws, and how to read this section'],
  ['sifat', 'The traits', 12, 'Trait by trait: a moment you know, why it is in you, and how to hold it'],
  ['illa', '“Except”: the cure', 160, 'After every ailment in the Qur\'an comes an exception, and here is the remedy'],
  ['nas', 'With people', 205, 'The same traits in others: how to excuse them and be kind'],
  ['khatm', 'The close', 265, 'The whole path in three ayahs'],
];
const SEC_AR = { t: 'خُلِقَ الإنسان', s: 'اعرف نفسك كما وصفها القرآن: ليش تستعجل وتقلق وتنسى، وكيف تمسك طبعك وترحم غيرك', unit: 'مدخل' };
const SEC_EN = { t: 'Man Was Created', s: 'Know yourself as the Qur\'an describes you: why you rush, worry and forget, and how to hold your nature and be gentle with others', unit: 'entry' };
export const INSAN = [
  { id: 'insan', get t() { return (EN() ? SEC_EN : SEC_AR).t; }, get s() { return (EN() ? SEC_EN : SEC_AR).s; }, art: 70, hue: 12, get unit() { return (EN() ? SEC_EN : SEC_AR).unit; }, get groups() { return EN() ? G_EN : G_AR; }, arOnly: true },
];
export const KEEP_INSAN = { insan: ['trait', 'traits', 'mawqif', 'imsak', 'ghayrak', 'sual', 'dhidd', 'mir', 'rel', 'film'] };
export const TRAITS = { ajul: 'عجول', halu: 'هلوع', daif: 'ضعيف', zalum: 'ظلوم جهول', kufur: 'كفور', yaus: 'يئوس قنوط', fakhur: 'فرح فخور', shuh: 'قتور وشحيح', jadal: 'جدِل', tughyan: 'يطغى إذا استغنى', irad: 'يدعو في الشدة وينسى', nisba: '«على علم عندي»', mizan: 'الميزان المقلوب', taswif: 'التسويف', ajila: 'حب العاجلة', amani: 'الأماني', nisyan: 'النسيان والغفلة', tazkiya: 'تزكية النفس', hawa: 'الهوى', maadhir: 'المعاذير', kabad: 'الكبد والكدح', ghadab: 'الغضب', hasad: 'الحسد', khusr: 'الخسر', wajh: 'الوجه الثاني' };
export const KINDS = { tab: 'طبع عام', yakbur: 'يكبر إذا أُهمل', mukadhdhib: 'حال المكذّب', ilaj: 'علاج', wajh: 'الوجه الثاني' };
const TRAITS_EN = { ajul: 'Hasty', halu: 'Anxious', daif: 'Weak', zalum: 'Unjust and ignorant', kufur: 'Ungrateful', yaus: 'Despairing', fakhur: 'Exultant and boastful', shuh: 'Stingy and tight-fisted', jadal: 'Argumentative', tughyan: 'Transgresses when self-sufficient', irad: 'Calls in hardship, then forgets', nisba: '“Because of knowledge I have”', mizan: 'The upside-down scale', taswif: 'Putting it off', ajila: 'Love of the immediate', amani: 'Wishful thinking', nisyan: 'Forgetting and heedlessness', tazkiya: 'Claiming purity', hawa: 'Whims', maadhir: 'Excuses', kabad: 'Toil and striving', ghadab: 'Anger', hasad: 'Envy', khusr: 'Loss', wajh: 'The other side' };
const KINDS_EN = { tab: 'A common trait', yakbur: 'Grows if neglected', mukadhdhib: 'The denier\'s state', ilaj: 'A cure', wajh: 'The other side' };
// English reads longer than the Arabic: its upper limits are about 1.75 times the Arabic ones, and Latin letters are its text.
const latin = t => !EN() && /[A-Za-z]/.test(t);
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= (EN() ? Math.round(b * 1.75) : b);
const titles = {};
function titleOf(root, x, id) {
  if (!/^[a-z0-9-]+$/.test(x || '')) return null;
  if (!(x in titles)) { try { const d = JSON.parse(fs.readFileSync(path.join(root, 'content/extra', x + '.json'), 'utf8')); titles[x] = Object.fromEntries((Array.isArray(d) ? d : d.items || []).map(e => [e.id, e.title])); } catch { titles[x] = null; } }
  return titles[x] && titles[x][id] || null;
}

export function checkInsan(id, e, q, all, err, root) {
  if (id !== 'insan') return {};
  const x = {};
  if (e.group === 'fahm') { for (const k of ['mawqif', 'imsak', 'ghayrak', 'sual', 'dhidd', 'mir', 'trait']) if (e[k] !== undefined) err(`${e.id}: an opening entry has no ${k}`); }
  else {
    if (!len(e.mawqif, 40, 320)) err(`${e.id}: mawqif is «موقف تعرفه» in 40-320 chars`);
    if (!(Array.isArray(e.imsak) && e.imsak.length >= 2 && e.imsak.length <= 3 && e.imsak.every(s => len(s, 12, 170)))) err(`${e.id}: imsak is 2-3 steps of 12-170 chars`);
    if (!len(e.ghayrak, 30, 300)) err(`${e.id}: ghayrak is 30-300 chars`);
    if (!len(e.sual, 10, 160)) err(`${e.id}: sual is one question in 10-160 chars`);
  }
  if (e.group === 'sifat') {
    if (!TRAITS[e.trait] || e.trait === 'wajh') err(`${e.id}: trait is one of the trait keys`);
    if (!len(e.dhidd, 2, 30)) err(`${e.id}: dhidd is the opposite virtue in 2-30 chars`);
    if (!(Array.isArray(e.mir) && e.mir.length === 3 && e.mir.every(s => len(s, 8, 90)))) err(`${e.id}: mir is three moments of 8-90 chars`);
  } else for (const k of ['trait', 'dhidd', 'mir']) if (e[k] !== undefined) err(`${e.id}: ${k} is only for a trait entry`);
  if (e.traits !== undefined && !(Array.isArray(e.traits) && e.traits.length <= 8 && e.traits.every(t => TRAITS[t]))) err(`${e.id}: traits is a list of trait keys`);
  if (['illa', 'nas', 'khatm'].includes(e.group) && !(Array.isArray(e.traits) && e.traits.length)) err(`${e.id}: a cure or a people entry names its traits`);
  if (e.film !== undefined && !/^[a-z0-9]+$/.test(e.film)) err(`${e.id}: film is a film id`);
  if (latin([e.mawqif || '', e.ghayrak || '', e.sual || '', e.dhidd || '', ...(e.imsak || []), ...(e.mir || [])].join(' '))) err(`${e.id}: Latin letters in reader text`);
  if (e.rel !== undefined) x.rel = (Array.isArray(e.rel) ? e.rel : []).map(r => { const t = titleOf(root, r && r.x, r && r.id); if (!t) err(`${e.id}: rel ${r && r.x}/${r && r.id} is not an entry of the app`); return { x: r.x, id: r.id, t }; });
  return x;
}

// The films: checked here and shipped inside the section's file. Verses in a caption go between ﴿﴾ and must be
// mushaf text; the closing verses carry their ref.
function films(root, q, err, items, all) {
  const f = path.join(root, 'content/extra/insan-films.json'); if (!fs.existsSync(f)) return [];
  const ids = new Set(), text = (s, a) => q[s] && q[s][a - 1] || '';
  const list = JSON.parse(fs.readFileSync(f, 'utf8'));
  for (const F of list) {
    const E = m => err(`film ${F.id}: ${m}`);
    if (!/^[a-z0-9]+$/.test(F.id || '') || ids.has(F.id)) E('needs a unique latin id'); ids.add(F.id);
    if (!len(F.t, 4, 40) || !len(F.k, 2, 40)) E('t (title) 4-40 chars and k (the trait) 2-40');
    if (!Array.isArray(F.s) || F.s.length < 5 || F.s.length > 14) E('5-14 scenes');
    (F.s || []).forEach((s, i) => {
      if (!(s.d >= 2.5 && s.d <= 9)) E(`scene ${i + 1}: d is 2.5-9 seconds`);
      if (!len(s.c, 2, 120) || (s.sub !== undefined && !len(s.sub, 2, 140)) || (s.big !== undefined && !len(s.big, 1, 40))) E(`scene ${i + 1}: c 2-120 chars, sub 2-140, big 1-40`);
      const t = [s.c, s.sub || '', s.big || ''].join(' ');
      if (latin(t)) E(`scene ${i + 1}: Latin letters`);
      if (s.on !== undefined && !(Array.isArray(s.on) && s.on.every(x => /^[a-z0-9]+$/.test(x)))) E(`scene ${i + 1}: on is a list of layer names`);
      for (const m of t.matchAll(/﴿([^﴾]+)﴾/g)) if (!all.includes(m[1].trim().normalize('NFC'))) E(`scene ${i + 1}: ﴿${m[1].slice(0, 20)}﴾ is not mushaf text`);
    });
    const end = F.end || {};
    if (!Array.isArray(end.v) || !end.v.length || end.v.some(v => { const m = /^(\d+):(\d+)$/.exec(v.n || ''); return !m || !text(+m[1], +m[2]).includes(String(v.q).normalize('NFC')); })) E('end.v: verses with n "s:a" and exact words');
    if (!len(end.say, 6, 90)) E('end.say 6-90 chars');
    const by = items.filter(x => x.film === F.id); if (by.length > 1) E('more than one entry uses this film'); if (by[0]) F.e = by[0].id;
  }
  return list;
}

// After the items: the films, the inventory (each verse with its trait, its kind and the entry of its trait), the counts.
export function finishInsan(root, sec, out, q, err, NAMES, all) {
  const files = {}, fl = films(root, q, err, out, all);
  for (const x of out) if (x.film && !fl.some(F => F.id === x.film)) err(`${x.id}: film "${x.film}" is not in insan-films.json`);
  const byTrait = {}; for (const e of out) if (e.trait) { if (byTrait[e.trait]) err(`${e.id}: trait ${e.trait} already has ${byTrait[e.trait]}`); byTrait[e.trait] = e.id; }
  const extra = { films: fl, traits: EN() ? TRAITS_EN : TRAITS, kinds: EN() ? KINDS_EN : KINDS };
  const jf = path.join(root, 'content/extra', sec.id + '-jard.json');
  if (!fs.existsSync(jf)) return { files, extra };
  const items = JSON.parse(fs.readFileSync(jf, 'utf8')).map((j, i) => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2], b = m && (m[3] ? +m[3] : a);
    if (!m || !q[s] || !q[s][a - 1] || !q[s][b - 1] || b < a) { err(`jard: bad ref ${j.ref}`); return null; }
    if (!TRAITS[j.t]) err(`jard ${j.ref}: unknown trait ${j.t}`);
    if (!KINDS[j.k]) err(`jard ${j.ref}: unknown kind ${j.k}`);
    if (!len(j.note, 8, 240) || !len(j.who, 2, 60) || latin(j.note + j.who)) err(`jard ${j.ref}: needs its who and its line`);
    if (!j.src || !j.src.n || !len(j.src.q, 10, 400)) err(`jard ${j.ref}: needs its source with its words`);
    const x = { s, a: a === b ? String(a) : `${a}-${b}`, t: Array.from({ length: b - a + 1 }, (_, k) => q[s][a - 1 + k]), tr: j.t, k: j.k, w: j.who, d: j.note, src: { n: j.src.n, q: j.src.q } }; // (an English src keeps its Arabic in q_ar, not shipped)
    if (byTrait[j.t]) x.e = byTrait[j.t];
    return x;
  }).filter(Boolean);
  items.sort((x, y) => x.s - y.s || parseInt(x.a) - parseInt(y.a));
  files[sec.id + '-jard'] = { names: NAMES, items };
  const stats = { n: items.length, v: items.reduce((n, x) => n + x.t.length, 0), k: {}, tr: {} };
  for (const x of items) { stats.k[x.k] = (stats.k[x.k] || 0) + 1; stats.tr[x.tr] = (stats.tr[x.tr] || 0) + 1; }
  extra.stats = stats;
  return { files, extra };
}
