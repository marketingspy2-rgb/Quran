// The fifth wave: «أسئلة تدبّرية». Seventeen big questions a reader of the Quran asks (why am I here, what is man's
// nature, why the parables, why does Allah give the wrongdoer time...), each walked through the whole Quran step by step.
// Every step opens with a question to think about before reading (think) and ends with a question for the reader (you).
// Some questions come with a full inventory of their verses (content/extra/asila-jard.json), filterable by tag.
// Drawn by the second-wave engine (scripts/extra.mjs, src/extra.js) with its own home and pieces in src/wave5.js.
// Content written and checked by the writing tools in the project files (sections5/).
import fs from 'node:fs';
import path from 'node:path';

// groups: [key, the question, hue, line]. SHELVES5: [title, line, keys].
const G = [
  ['limadha', 'ليش أنا هنا؟', 205, 'وش معنى حياة الإنسان في القرآن'],
  ['khalq', 'كيف خُلقت، وليش يذكّرني القرآن بأصلي؟', 28, 'من تراب، إلى نطفة، إلى إنسان يجادل'],
  ['tab', 'كفور، عجول، هلوع: وش طبع الإنسان؟', 12, 'وكيف يتغلب على طبعه'],
  ['umr', 'كيف يشوف القرآن عمرك؟', 45, 'الوقت والعمر ومراحله'],
  ['amthal', 'وش الأمثال اللي ضربها القرآن، وليش؟', 262, '«ولقد صرّفنا للناس في هذا القرآن من كل مثل»'],
  ['qasas', 'ليش تتكرر القصص في القرآن؟', 300, 'موسى في سور كثيرة، ويوسف مرة وحدة'],
  ['nafsuh', 'وش يقول القرآن عن نفسه؟', 175, 'نور، وشفاء، وروح، وذكر...'],
  ['akhta', 'ليش حكى القرآن أخطاء الأنبياء والصالحين؟', 330, 'وليش عاتب النبي صلى الله عليه وسلم'],
  ['sunan', 'هل فيه قوانين ثابتة تمشي عليها الحياة؟', 140, 'سنن الله اللي ما تتبدل'],
  ['imhal', 'ليش يترك الله الظالم يتمادى؟', 0, 'الإمهال والإملاء والاستدراج'],
  ['kathra', 'هل الأكثرية دايم على حق؟', 220, '«ولكن أكثر الناس...»'],
  ['ibtila', 'ليش يبتلينا الله؟', 350, 'بالشر، وبالخير بعد'],
  ['hubb', 'مين يحبهم الله، ومين ما يحبهم؟', 330, 'القائمة كاملة من القرآن'],
  ['maiyya', 'مع مين يكون الله؟', 195, 'لما تحس إنك لحالك'],
  ['lakhawf', 'مين اللي «لا خوف عليهم ولا هم يحزنون»؟', 160, 'كل مرة جت، ومع مين'],
  ['nadam', 'وش ندم عليه الناس في القرآن؟', 250, '«يا ليتني...»: عشان ما تقولها'],
  ['ihbat', 'وش اللي يضيّع العمل الصالح؟', 30, 'تتعب، وبعدين يطلع رصيدك صفر؟'],
];
export const SHELVES5 = [
  ['أنت والإنسان', 'من وين جيت، وليش، ووش طبعك', ['limadha', 'khalq', 'tab', 'umr']],
  ['القرآن يشرح نفسه', 'أمثاله وقصصه وأوصافه', ['amthal', 'qasas', 'nafsuh', 'akhta']],
  ['سنن الله في الحياة', 'اللي يصير حولك له قانون', ['sunan', 'imhal', 'kathra', 'ibtila']],
  ['قوائم تجمع لك القرآن', 'كل الآيات في مكان واحد', ['hubb', 'maiyya', 'lakhawf', 'nadam', 'ihbat']],
];
export const WAVE5 = [
  { id: 'asila', t: 'أسئلة تدبّرية', s: 'سؤال كبير، ونمشي نجاوبه من القرآن كله خطوة خطوة', art: 38, hue: 250, unit: 'خطوة', ask: 'وش السؤال اللي يشغلك؟', groups: G },
];
export const KEEP5 = { asila: ['think', 'you'] };

export function checkWave5(id, e, q, all, err) {
  const x = {};
  if (id === 'asila') {
    // the engine numbers every entry n by its place in the file, so the step number ships as st
    if (!(Number.isInteger(e.n) && e.n >= 1)) err(`${e.id}: a step needs its number n`); x.st = e.n;
    for (const k of ['think', 'you']) if (typeof e[k] !== 'string' || e[k].trim().length < 15) err(`${e.id}: a step needs ${k}`);
    if (process.env.QISAS_LANG !== 'en' && /[A-Za-z]/.test(e.think + e.you)) err(`${e.id}: Latin letters in reader text`);
  }
  return x;
}

// After the items: steps 1..n in each question, the shelves, and the inventory (jard) with each verse's text.
export function finishWave5(root, sec, out, q, err, NAMES) {
  const files = {};
  for (const [k] of sec.groups) { const st = out.filter(e => e.g === k).map(e => e.st).sort((a, b) => a - b); if (st.some((n, i) => n !== i + 1)) err(`question ${k}: steps must be 1..${st.length}`); }
  const order = new Map(sec.groups.map(([k], i) => [k, i]));
  out.sort((a, b) => order.get(a.g) - order.get(b.g) || a.st - b.st);
  const file = path.join(root, 'content/extra', sec.id + '-jard.json'), jn = {};
  if (fs.existsSync(file)) {
    const seen = new Set();
    const items = JSON.parse(fs.readFileSync(file, 'utf8')).map(j => {
      const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(j.ref || ''); const s = m && +m[1], a = m && +m[2], b = m && (m[3] ? +m[3] : +m[2]);
      if (!m || !q[s] || b > q[s].length || b < a || b - a > 4) err(`jard: bad ref ${j.ref}`);
      if (!order.has(j.side)) err(`jard: unknown question ${j.side} at ${j.ref}`);
      if (seen.has(j.side + j.ref)) err(`jard: ${j.ref} twice in ${j.side}`); seen.add(j.side + j.ref);
      if (!j.tag || !j.note || (process.env.QISAS_LANG !== 'en' && /[A-Za-z]/.test(j.tag + j.note))) err(`jard: ${j.ref} needs a tag and a note in Arabic`);
      jn[j.side] = (jn[j.side] || 0) + 1;
      return { s, a: a === b ? String(a) : `${a}-${b}`, g: j.side, tag: j.tag, d: j.note, t: q[s].slice(a - 1, b).join(' ') };
    });
    // in mushaf order inside each question
    items.sort((x, y) => order.get(x.g) - order.get(y.g) || x.s - y.s || parseInt(x.a) - parseInt(y.a));
    files[sec.id + '-jard'] = { names: NAMES, items };
  }
  return { files, extra: { shelves: SHELVES5.map(([t, line, ks]) => [t, line, ks.filter(k => out.some(e => e.g === k))]).filter(s => s[2].length), jn } };
}
