// «من كل مثل»: every parable scholars drew from the Quran, after «ولقد صرفنا في هذا القرآن للناس من كل مثل».
// The three kinds the books of علوم القرآن name: the stated parables (مصرّحة: the verse calls it a مثل, or a great
// mufassir says it is one), the hidden ones (كامنة: a saying of the people whose meaning a scholar found in a verse,
// the list of al-Husayn b. al-Fadl in al-Itqan) and the sent ones (مرسلة: words of a verse that became a proverb, the
// list in al-Itqan), with the parables the Quran's opponents struck and the Quran answered (أمثال الخصوم).
// content/extra/mathal.json: the explained entries. Each one but the opening ones has jadwal (the picture and what it
// stands for, row by row: «المثل بلا ممثل كالفرس بلا لجام») and ant («وأنت؟»). A hidden parable has kamin (the saying
// and where the books give it), a sent one adab (when quoting the verse fits, and when it is mockery).
// content/extra/mathal-jard.json: the inventory of the stated parables of the whole mushaf (tier A: the verse names it a
// parable or a great mufassir says so; tier B: one scholar's reading), each with what it is for, its picture, its meaning,
// its elements (water, fire, light...) and the mufassir's words. content/extra/mathal-skip.json: the verses with the word
// مَثَل that are not a parable (a description, «the like of», words about parables), with why.
// Drawn by the second-wave engine (scripts/extra.mjs, src/extra.js) with its own home and screens in src/mathal.js.
// Arabic only until translated: the English build leaves the section out until content-en/extra/mathal.json exists
// (scripts/extra.mjs, arOnly). The English edition (QISAS_LANG=en) reads the English content files staged over the
// Arabic ones (same shape, English prose, verses Arabic), with English shelf, element and skip labels, English book
// pages, and room for longer English; an inventory or skip list not yet translated is left out, never shown in Arabic.
import fs from 'node:fs';
import path from 'node:path';

const EN = () => process.env.QISAS_LANG === 'en'; // read at call time: build.mjs sets the language after imports
const G = [
  ['fahm', 'قبل ما تبدأ', 38, 'ليش ضرب الله الأمثال، وكيف تقرأ المثل'],
  ['tawhid', 'أمثال التوحيد', 205, 'بيوت واهية ورماد وسراب: كل ما يُعبد من دون الله'],
  ['iman', 'المؤمن والكافر', 150, 'صورتان متقابلتان: حي وميت، نور وظلمة'],
  ['nifaq', 'أمثال المنافقين', 275, 'نار تنطفي، ومطر فيه ظلمات ورعد وبرق'],
  ['amal', 'أعمالك', 28, 'نفقة تنبت سبع سنابل، وصدقة يذهب بها المنّ'],
  ['dunya', 'الدنيا والآخرة', 110, 'ماء ينزل، ونبات يخضر، ثم هشيم تذروه الرياح'],
  ['wahy', 'الوحي والعلم', 235, 'كتاب يُحمل ولا يُفهم، وجبل يتصدع من خشية الله'],
  ['qisas', 'قصص ضربها الله مثلًا', 15, 'قرية آمنة، وصاحب جنتين، وامرأتان'],
  ['khusum', 'أمثال الخصوم', 350, 'مثل ضربوه، والقرآن رد عليه'],
  ['kamina', 'أمثال كامنة', 60, 'مثل يقوله الناس، ومعناه مخبّى في آية'],
  ['mursala', 'آيات صارت أمثال', 320, 'جمل من القرآن يرددها الناس'],
];
const G_EN = {
  fahm: ['Before you start', 'Why Allah strikes parables, and how to read one'],
  tawhid: ["Parables of Allah's oneness", 'Flimsy houses, ashes and mirages: all that is worshipped besides Allah'],
  iman: ['The believer and the disbeliever', 'Two pictures face to face: living and dead, light and darkness'],
  nifaq: ['Parables of the hypocrites', 'A fire that goes out, and rain with darkness, thunder and lightning'],
  amal: ['Your deeds', 'Spending that grows seven ears, and charity undone by reminders'],
  dunya: ['This world and the next', 'Rain falls, plants turn green, then dry stalks the wind scatters'],
  wahy: ['Revelation and knowledge', 'A book carried but not understood, and a mountain humbled in awe of Allah'],
  qisas: ['Stories Allah set as parables', 'A safe town, a man with two gardens, and two women'],
  khusum: ["The opponents' parables", "A parable they struck, and the Qur'an answered it"],
  kamina: ['Hidden parables', 'A saying people use, its meaning tucked inside an ayah'],
  mursala: ['Ayahs that became proverbs', "Lines of the Qur'an people keep repeating"],
};
// The section's labels are read when the build asks for them, so the English edition gets its own.
export const MATHAL = [
  { id: 'mathal', art: 29, hue: 205, arOnly: true,
    get t() { return EN() ? 'Every Kind of Parable' : 'من كل مثل'; },
    get s() { return EN() ? "Every parable Allah struck in the Qur'an: the picture, what it means, and where you stand in it" : 'كل مثل ضربه الله في القرآن: الصورة، ومعناها، ووين أنت منها'; },
    get unit() { return EN() ? 'parables' : 'مثل'; },
    get groups() { return EN() ? G.map(([k, , h]) => [k, G_EN[k][0], h, G_EN[k][1]]) : G; } },
];
export const KEEPM = { mathal: ['jard', 'jadwal', 'ant', 'kamin', 'adab', 'film'] };
// The inventory: tags (what a parable speaks of; the entry's shelf comes from them) and the elements of its picture.
const TAGS = { tawhid: 'tawhid', iman: 'iman', muminun: 'iman', nifaq: 'nifaq', amal: 'amal', akhlaq: 'amal', dunya: 'dunya', akhira: 'dunya', wahy: 'wahy', ilm: 'wahy', nabi: 'wahy', qisas: 'qisas' };
export const ANS = { ma: 'الماء', nar: 'النار', nur: 'النور والظلمة', nabat: 'النبات والشجر', hayawan: 'الحيوان', tayr: 'الطير', hashara: 'الحشرات', bina: 'البيوت والبناء', ard: 'الأرض والجبال', sama: 'السماء والريح', bahr: 'البحر', insan: 'الإنسان', qarya: 'القرى', mal: 'المال والتجارة', kitab: 'الكتاب', mawt: 'الموت والحياة' };
const SKIP = { wasf: 'بمعنى الصفة', ashbah: 'بمعنى الأشباه والنظائر', meta: 'كلام عن الأمثال نفسها', ibra: 'بمعنى العبرة', tashbih: 'تشبيه مفرد', other: 'غير ذلك' };
const ANS_EN = { ma: 'Water', nar: 'Fire', nur: 'Light and darkness', nabat: 'Plants and trees', hayawan: 'Animals', tayr: 'Birds', hashara: 'Insects', bina: 'Houses and buildings', ard: 'Earth and mountains', sama: 'Sky and wind', bahr: 'The sea', insan: 'People', qarya: 'Towns', mal: 'Wealth and trade', kitab: 'Books', mawt: 'Death and life' };
const SKIP_EN = { wasf: 'Meaning “description”', ashbah: 'Meaning “the like of”', meta: 'Words about parables themselves', ibra: 'Meaning “a lesson”', tashbih: 'A single comparison', other: 'Something else' };
// The English edition: English text is allowed, and runs longer than Arabic: about 2.2 times the length, as the other new sections (wave6.mjs allows 1.75;
// the translated inventory of this section came out 1.75 to 1.95 times as long, with a few lines near twice).
const latin = t => !EN() && /[A-Za-z]/.test(t);
const room = b => EN() ? Math.round(b * 2.2) : b;
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= room(b);
// English book names for a quote that carries its page («ج٤ ص٣٤٦» becomes "vol. 4, p. 346"): the names come from the
// English edition's own list (i18n/en/data*.json), since a name with a page no longer matches it whole.
let BOOK_EN;
const bookEn = n => {
  if (!BOOK_EN) { const dir = new URL('../i18n/en/', import.meta.url); BOOK_EN = Object.assign({}, ...fs.readdirSync(dir).filter(f => /^data.*\.json$/.test(f)).sort().map(f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')))); }
  return BOOK_EN[n] || n;
};
const pageEn = p => { const [v, pg] = String(p).split('/'); return +v ? `vol. ${v}, p. ${pg}` : `p. ${pg}`; };
// A file of the English content: content-en/extra/<name>.json in the repo (the staged copy also holds the Arabic one).
const hasEn = name => fs.existsSync(new URL(`../content-en/extra/${name}.json`, import.meta.url));

export function checkMathal(id, e, q, all, err, BOOK) {
  if (id !== 'mathal') return {};
  const g = e.group;
  if (g === 'fahm') { if (e.jadwal !== undefined || e.ant !== undefined) err(`${e.id}: an opening entry has no jadwal or ant`); }
  else {
    if (!len(e.ant, 30, 280)) err(`${e.id}: ant is «وأنت؟» in 30-280 chars`);
    if (g !== 'kamina' && !(Array.isArray(e.jadwal) && e.jadwal.length >= 2 && e.jadwal.length <= 6 && e.jadwal.every(r => Array.isArray(r) && r.length === 2 && r.every(c => len(c, 3, 120)))))
      err(`${e.id}: jadwal is 2-6 rows of [picture, meaning]`);
  }
  if (g === 'kamina') { const k = e.kamin; if (!k || !len(k.m, 4, 80) || !BOOK[k.b] || !k.q || !k.p) err(`${e.id}: kamin is {m, b, q, p}`); }
  else if (e.kamin !== undefined) err(`${e.id}: kamin is only for a hidden parable`);
  if (g === 'mursala') { if (!len(e.adab, 40, 340)) err(`${e.id}: adab in 40-340 chars`); }
  else if (e.adab !== undefined) err(`${e.id}: adab is only for a sent parable`);
  if (e.film !== undefined && !/^[a-z0-9-]+$/.test(e.film)) err(`${e.id}: bad film id`);
  if (latin([e.ant, e.adab, e.kamin && e.kamin.m, ...(e.jadwal || []).flat()].filter(Boolean).join(' '))) err(`${e.id}: Latin letters in reader text`);
  const x = {};
  if (e.kamin) x.kamin = { m: e.kamin.m, n: BOOK[e.kamin.b], q: e.kamin.q, p: e.kamin.p };
  // English: a source with a page reads "Ibn al-Qayyim, al-Amthal fi al-Qur'an, vol. 1, p. 12".
  if (EN() && (e.src || []).some(s => s.p)) x.src = e.src.map(s => ({ n: s.p ? `${bookEn(BOOK[s.b])}, ${pageEn(s.p)}` : BOOK[s.b], q: s.q }));
  return x;
}

// After the items: the inventory (each parable with its verses and the entry that explains it), the verses with the
// word مَثَل that are not parables, the count, and which surahs hold parables (for the chip on a surah's story).
export function finishMathal(root, sec, out, q, err, NAMES, BOOK) {
  const files = {}, jf = path.join(root, 'content/extra', sec.id + '-jard.json'), sf = path.join(root, 'content/extra', sec.id + '-skip.json');
  // How often the Quran says the noun مَثَل (with its forms: مثلا، مثلهم، الأمثال...) and in how many verses, from the
  // word corpus (the writing tools count it by lemma, so «مِثْل», «the like of», is left out): mathal-meta.json.
  const mf = path.join(root, 'content/extra', sec.id + '-meta.json');
  const meta = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  const words = meta.lemma || 0, wordVerses = meta.verses || 0;
  const byId = Object.fromEntries(out.map(x => [x.id, x]));
  const stats = { n: 0, A: 0, B: 0, khusum: 0, side: {}, an: {}, surahs: 0, kamina: out.filter(x => x.g === 'kamina').length, mursala: out.filter(x => x.g === 'mursala').length };
  const bys = {};
  for (const x of out) if (x.g !== 'fahm') for (const v of x.v) (bys[v.s] ||= new Set()).add(x.id);
  // English: the inventory only once it is translated (content-en/extra/mathal-jard.json); until then no count, no
  // inventory screens, and no entry links to it.
  const jardOn = !EN() || hasEn(sec.id + '-jard');
  if (!jardOn) { console.warn(`  WARNING ${sec.id}: content-en/extra/${sec.id}-jard.json not there yet, the English edition has no inventory`); for (const x of out) delete x.jard; }
  if (jardOn && fs.existsSync(jf)) {
    const covered = new Set();
    const items = JSON.parse(fs.readFileSync(jf, 'utf8')).map(j => {
      const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2], b = m && (m[3] ? +m[3] : +m[2]);
      if (!m || !q[s] || b > q[s].length || b < a || b - a > 5) err(`jard: bad ref ${j.ref}`);
      for (let k = a; k <= b; k++) { const r = s + ':' + k; if (covered.has(r)) err(`jard: verse ${r} is in two parables`); covered.add(r); }
      const side = j.naw === 'khusum' ? 'khusum' : TAGS[j.tag];
      if (!side) err(`jard: ${j.ref} has an unknown tag ${j.tag}`);
      if (!['A', 'B'].includes(j.tier)) err(`jard: ${j.ref} has no tier`);
      if (!len(j.lahu, 4, 80) || !len(j.sura, 10, 140) || !len(j.maana, 10, 200) || latin(j.lahu + j.sura + j.maana)) err(`jard: ${j.ref} needs lahu, sura and maana`);
      if (!Array.isArray(j.anasir) || !j.anasir.length || j.anasir.some(k => !ANS[k])) err(`jard: ${j.ref} has an unknown element`);
      const d = (j.dalil || [])[0];
      if (d && !BOOK[d.b]) err(`jard: ${j.ref} quotes an unknown book ${d.b}`);
      const e = out.find(x => x.jard === j.ref);
      stats.n++; stats[j.tier]++; if (side === 'khusum') stats.khusum++;
      stats.side[side] = (stats.side[side] || 0) + 1;
      for (const k of j.anasir) stats.an[k] = (stats.an[k] || 0) + 1;
      const x = { s, a: a === b ? String(a) : `${a}-${b}`, t: q[s].slice(a - 1, b), g: side, r: j.tier, l: j.lahu, p: j.sura, m: j.maana, an: j.anasir, k: j.dalala === 'lafz' ? 1 : 0 };
      if (d) x.d = { n: BOOK[d.b], q: d.q };
      if (e) x.e = e.id;
      return x;
    });
    for (const x of out) if (x.jard && !items.some(j => `${j.s}:${j.a}` === x.jard)) err(`${x.id}: jard ${x.jard} is not in the inventory`);
    const skip = fs.existsSync(sf) && (!EN() || hasEn(sec.id + '-skip')) ? JSON.parse(fs.readFileSync(sf, 'utf8')).map(o => {
      const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(o.ref || ''); if (!m || !SKIP[o.kind] || !len(o.why, 8, 220)) err(`skip: bad row ${o.ref}`);
      return { s: +m[1], a: m[3] ? `${m[2]}-${m[3]}` : m[2], k: o.kind, d: o.why };
    }) : [];
    stats.surahs = new Set(items.map(x => x.s)).size;
    files[sec.id + '-jard'] = { names: NAMES, items, skip, kinds: EN() ? SKIP_EN : SKIP };
  }
  // A surah gets the chip when an explained entry quotes it (opening entries left out).
  const chip = {};
  if (jardOn) for (const [s, set] of Object.entries(bys)) if (set.size) chip[s] = set.size; // (the chip opens the surah's inventory)
  return { files, extra: { stats, words, wordVerses, an: EN() ? ANS_EN : ANS }, hub: { bys: chip } };
}
