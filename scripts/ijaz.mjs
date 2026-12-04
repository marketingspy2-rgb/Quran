// «فأتوا بسورة»: how the Quran is a miracle, door by door. Ibn Taymiyya (الجواب الصحيح ٥/٤٢٨) is the spine: the Quran
// is inimitable in many ways at once (its challenge, its effect on hearts, the state of the Prophet ﷺ who brought it,
// what it told of the unseen, its words and their order, its coherence, its guidance and law), and «كل قوم تنبهوا لما
// تنبهوا له». The scientific and numeric readings get one shelf of cautions only, with no examples.
// content/extra/ijaz.json: the entries, each with ulama («وش قال العلماء»: the scholars in a line or two), ant («وش يعني
// لك») and optionally shawahid (wonders of «عجائب القرآن» that show the same door: the examples live there, this section
// only links them) and rel (entries of other sections). The film of the challenge (التحدي) is in src/ijaz.js.
// Drawn by the second-wave engine (scripts/extra.mjs, src/extra.js) with its own home and boxes in src/ijaz.js.
// Arabic only: the English build leaves the section out until it is translated.
import fs from 'node:fs';
import path from 'node:path';

const G = [
  ['fahm', 'قبل ما تبدأ', 38, 'وش يعني «معجزة»؟ ومن كم باب صار القرآن معجز؟'],
  ['tahaddi', 'التحدي', 12, 'قالوا: هو ألّفه. فجاهم الرد: هاتوا مثله'],
  ['tathir', 'أثره في النفوس', 330, 'كلام يهز القلب، حتى قلب اللي جاي يعانده'],
  ['shahid', 'شاهد من حال النبي ﷺ', 28, 'لو كان من عنده، ما قال كذا ولا سكت كذا'],
  ['ghayb', 'أخبار الغيب', 262, 'ماضي ما شافه، وخفايا في الصدور، ومستقبل صار مثل ما قال'],
  ['bayan', 'الكلمة والنظم', 200, 'ليش هالكلمة هنا؟ وليش بهالترتيب؟'],
  ['ihkam', 'محكم من أوله لآخره', 160, 'نزل مفرّق على سنين، وجا كأنه نَفَس واحد'],
  ['tashri', 'الهداية والتشريع', 140, 'أحكام ومعاني تصلح لكل زمان ومكان'],
  ['hadhar', 'قبل ما تصدّق كل ما يقال', 0, 'الإعجاز العلمي والعددي: وش لهم ووش عليهم'],
];
export const IJAZ = [
  { id: 'ijaz', t: 'فأتوا بسورة', s: 'كيف صار القرآن معجزة؟ من كم باب، وبكلام تفهمه', art: 96, hue: 12, unit: 'باب', groups: G, arOnly: true },
];
export const KEEP_IJAZ = { ijaz: ['ulama', 'ant'] };
const latin = t => /[A-Za-z]/.test(t);
const len = (v, a, b) => typeof v === 'string' && v.trim().length >= a && v.trim().length <= b;

// The wonders of «عجائب القرآن» (content/wonders/NN-<cat>.txt: «@@ id» then «title: …»), with their door's short name.
let W = null;
function wonders(root) {
  if (W) return W;
  const dir = path.join(root, 'content/wonders');
  const cats = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(dir, 'cats.json'), 'utf8')).map(c => [c.id, c.short]));
  W = {};
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt'))) {
    const cat = f.replace(/^\d+-|\.txt$/g, '');
    let id = null;
    for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
      const m = /^@@\s*(\S+)/.exec(line); if (m) { id = m[1]; continue; }
      const t = /^title:\s*(.+)$/.exec(line); if (t && id && !W[id]) W[id] = { t: t[1].trim(), c: cats[cat] || '' };
    }
  }
  return W;
}
const titles = {};
function titleOf(root, x, id) {
  if (!/^[a-z0-9-]+$/.test(x || '')) return null;
  if (!(x in titles)) { try { titles[x] = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(root, 'content/extra', x + '.json'), 'utf8')).map(e => [e.id, e.title])); } catch { titles[x] = null; } }
  return titles[x] && titles[x][id] || null;
}

export function checkIjaz(id, e, q, all, err, root) {
  if (id !== 'ijaz') return {};
  if (!len(e.ulama, 30, 320)) err(`${e.id}: ulama is «وش قال العلماء» in 30-320 chars`);
  if (!len(e.ant, 30, 300)) err(`${e.id}: ant is «وش يعني لك» in 30-300 chars`);
  if (!e.hook) err(`${e.id}: needs a hook`);
  if (latin([e.title, e.hook, e.body, e.ulama, e.ant].join(' '))) err(`${e.id}: Latin letters in reader text`);
  const x = {};
  const sh = e.shawahid || [];
  if (!Array.isArray(sh) || sh.length > 8) err(`${e.id}: shawahid is 0-8 wonders`);
  if (sh.length) { const w = wonders(root); x.sh = sh.map(k => { if (!w[k]) err(`${e.id}: shawahid ${k} is not a wonder`); return { id: k, t: w[k].t, c: w[k].c }; }); }
  const rel = e.rel || [];
  if (!Array.isArray(rel) || rel.length > 4) err(`${e.id}: rel is 0-4 entries`);
  if (rel.length) x.rel = rel.map(r => { const t = titleOf(root, r && r.x, r && r.id); if (!t) err(`${e.id}: rel ${r && r.x}/${r && r.id} is not an entry of the app`); return { x: r.x, id: r.id, t }; });
  return x;
}

// After the items: how many entries each door has, and how many wonders the section links (for the home).
export function finishIjaz(root, sec, out) {
  const g = {}, sh = new Set();
  for (const e of out) { g[e.g] = (g[e.g] || 0) + 1; for (const w of e.sh || []) sh.add(w.id); }
  return { files: {}, extra: { stats: { g, sh: sh.size } } };
}
