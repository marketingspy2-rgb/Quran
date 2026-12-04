// The eighth wave: «الرد على الشبهات من القرآن». Doubts that atheists, Christians and orientalists raise from verses of
// the Quran, and the questions that come up in a Muslim's own heart, each answered from the verse itself: its context,
// the Arabic, the rest of the Quran, the sound Sunna and the scholars.
// content/extra/shubuhat.json: the entries. Each one (but the opening three) has who (who usually raises it), qawl (the
// doubt as its people say it, put fairly), fakkir («فكّر قبل ما تكمل», a question before the answer), jawab («إذا سألك
// أحد», the short answer to pass on), and may have rel (entries of other sections that go with it) and inv (the rows of
// the inventory it answers).
// content/extra/shubuhat-jard.json: the inventory, every doubt we gathered: answered here, merged into another entry, or
// answered in another section (x, xid).
// Sources are tafsir quotes and quotes from books written to answer such doubts (Ibn Qutayba, Ibn Taymiyya, Ibn
// al-Qayyim, Rahmatullah al-Hindi), with the page. Drawn by the second-wave engine with its own screens in src/wave8.js.
// Arabic only: the English build leaves the section out until it is translated.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['fahm', 'قبل ما تبدأ', 38, 'القرآن ما خبّى اعتراضات خصومه، وكيف تقرأ هالقسم'],
  ['dakhil', 'أسئلة من داخلك', 200, 'اللي يمر في صدر المسلم نفسه: الدعاء، والصلاة، والرزق، والبلاء'],
  ['tanaqud', 'تناقض؟', 265, 'آيات يقال إنها تتعارض، والجواب غالبًا في السياق'],
  ['ilm', 'الملحد باسم العلم', 160, 'الأرض والسماء والشمس والإنسان: وش قالت الآية فعلًا؟'],
  ['adl', 'العدل والشر', 12, 'القدر، والعذاب، والبلاء، والهداية والإضلال'],
  ['kitabi', 'النصراني والمستشرق', 225, 'مريم وهارون، والصلب، والتحريف، والبشارات'],
  ['lugha', 'اللغة والنص', 95, 'النحو، والقراءات، والتحدي، وحفظ القرآن'],
  ['marah', 'المرأة والأحكام', 330, 'القوامة، والميراث، والشهادة، والتعدد، وغيرها'],
];
export const WAVE8 = [
  { id: 'shubuhat', t: 'الرد على الشبهات من القرآن', s: 'الشبهة كما يقولها أصحابها، والجواب من الآية نفسها وسياقها', art: 25, hue: 225, unit: 'مدخل', groups: G, arOnly: true },
];
export const KEEP8 = { shubuhat: ['who', 'qawl', 'fakkir', 'jawab'] };
export const WHO8 = { mumin: 'سؤال من داخل', mulhid: 'ملحد', nasrani: 'نصراني', mustashriq: 'مستشرق' };
const latin = t => /[A-Za-z]/.test(t);
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= b;
const titles = {};
function titleOf(root, x, id) {
  if (!/^[a-z0-9-]+$/.test(x || '')) return null;
  if (!(x in titles)) { try { titles[x] = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'content/extra', x + '.json'), 'utf8')).map(e => [e.id, e.title])); } catch { titles[x] = null; } }
  return titles[x] && titles[x][id] || null;
}

export function checkWave8(id, e, q, all, err, root) {
  if (id !== 'shubuhat') return {};
  const x = {};
  if (e.group === 'fahm') { for (const k of ['qawl', 'fakkir', 'jawab', 'who']) if (e[k] !== undefined) err(`${e.id}: an opening entry has no ${k}`); }
  else {
    if (!len(e.qawl, 40, 420)) err(`${e.id}: qawl is the doubt in 40-420 chars`);
    if (!len(e.fakkir, 20, 240)) err(`${e.id}: fakkir is one question in 20-240 chars`);
    if (!len(e.jawab, 80, 520)) err(`${e.id}: jawab is the short answer in 80-520 chars`);
    if (!(Array.isArray(e.who) && e.who.length && e.who.every(w => WHO8[w]))) err(`${e.id}: who is a list of ${Object.keys(WHO8).join(', ')}`);
  }
  if (latin([e.qawl || '', e.fakkir || '', e.jawab || ''].join(' '))) err(`${e.id}: Latin letters in reader text`);
  // Links to entries of other sections: each must exist; it ships with that entry's title.
  if (e.rel !== undefined) x.rel = (Array.isArray(e.rel) ? e.rel : []).map(r => { const t = titleOf(root, r && r.x, r && r.id); if (!t) err(`${e.id}: rel ${r && r.x}/${r && r.id} is not an entry of the app`); return { x: r.x, id: r.id, t }; });
  return x;
}

// After the items: the inventory, each doubt with the entry here that answers it, or the entry of another section.
export function finishWave8(root, sec, out, q, err, NAMES) {
  const files = {}, jf = path.join(root, 'content/extra', sec.id + '-jard.json');
  const stats = { who: {}, g: {} };
  for (const e of out) { stats.g[e.g] = (stats.g[e.g] || 0) + 1; for (const w of e.who || []) stats.who[w] = (stats.who[w] || 0) + 1; }
  if (!fs.existsSync(jf)) return { files, extra: { stats, who: WHO8 } };
  const ids = new Set(out.map(e => e.id)), groups = new Set(sec.groups.map(g => g[0]));
  const items = JSON.parse(fs.readFileSync(jf, 'utf8')).map(j => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2];
    if (!m || !q[s] || !q[s][a - 1]) err(`jard: bad ref ${j.ref}`);
    if (!groups.has(j.g)) err(`jard: ${j.id} has an unknown group ${j.g}`);
    if (!len(j.phrase, 2, 80) || !len(j.doubt, 8, 300) || latin(j.phrase + j.doubt)) err(`jard: ${j.id} needs its words and its doubt`);
    const x = { id: j.id, s, a, w: j.phrase, d: j.doubt, g: j.g };
    if (j.e) { if (!ids.has(j.e)) err(`jard: ${j.id} points to ${j.e}, not an entry`); x.e = j.e; }
    else if (j.x) { const t = titleOf(root, j.x, j.xid); if (!t) err(`jard: ${j.id} points to ${j.x}/${j.xid}, not an entry of the app`); x.x = j.x; x.xid = j.xid; x.xt = t; }
    else err(`jard: ${j.id} is answered nowhere`);
    return x;
  });
  for (const e of out) if (e.g !== 'fahm' && !items.some(j => j.e === e.id)) err(`jard: entry ${e.id} answers no row of the inventory`);
  items.sort((x, y) => x.s - y.s || x.a - y.a);
  files[sec.id + '-jard'] = { names: NAMES, items };
  return { files, extra: { stats, who: WHO8, nj: items.length } };
}
