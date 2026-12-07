// «علوم القرآن»: the third wave of sections, drawn by the same engine as the second wave (scripts/extra.mjs, src/extra.js)
// with their own homes and interactive pieces in src/ulum.js. Content in content/extra/<id>.json, written and checked
// by the writing tools in the project files (sections3/). This file lists them and checks their own fields.

// The hub of the fifteen sciences, in four shelves.
export const ULUM_SHELVES = [
  ['كيف نزل', 'الوحي مع الأحداث، يوم بيوم', ['nuzul', 'asbab', 'makki', 'naskh']],
  ['كيف وصلنا', 'من صدور الصحابة إلى مصحفك', ['jam', 'rasm', 'qiraat']],
  ['كيف نقرأه', 'التلاوة والحفظ', ['waqf', 'huruf', 'mutashabih', 'fadail']],
  ['كيف نفهمه', 'أدوات تفتح لك المعنى', ['muhkam', 'wujuh', 'ahkam', 'awla', 'manahij']],
];

// Same shape as EXTRA in extra.mjs. ulum: true keeps them off the sections page (they live in the #ulum hub).
export const ULUM = [
  { id: 'asbab', t: 'أسباب النزول', s: 'الموقف اللي نزلت فيه الآية، كأنك حاضر', art: 80, hue: 24, unit: 'موقف', ask: 'من وين تبدأ؟',
    groups: [['intro', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['dawa', 'مواقف الدعوة في مكة', 28, ''], ['mujtama', 'المجتمع في المدينة', 160, ''], ['usra', 'البيت والأسرة', 330, ''], ['ghazw', 'الغزوات والسفر', 0, ''], ['suaal', 'يسألونك', 262, '']] },
  { id: 'nuzul', t: 'رحلة النزول', s: 'من غار حراء إلى آخر آية، ٢٣ سنة', art: 96, hue: 250, unit: 'محطة',
    groups: [['bidaya', 'البداية', 38, ''], ['makka', 'السنوات المكية', 24, ''], ['hijra', 'الهجرة', 190, ''], ['madina', 'السنوات المدنية', 160, ''], ['khitam', 'آخر ما نزل', 262, '']] },
  { id: 'makki', t: 'المكي والمدني', s: 'متى ووين نزلت السورة، ووش يفرق', art: 106, hue: 34, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['makki', 'ملامح المكي', 28, ''], ['madani', 'ملامح المدني', 160, ''], ['khilaf', 'مواضع فيها خلاف', 262, '']] },
  { id: 'naskh', t: 'الناسخ والمنسوخ', s: 'أحكام نزلت خطوة خطوة، وحكمة التدرج', art: 87, hue: 140, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['tadarruj', 'أحكام بالتدريج', 140, ''], ['amthila', 'أمثلة مشهورة', 30, ''], ['khilaf', 'مواضع مختلف فيها', 262, '']] },
  { id: 'jam', t: 'جمع القرآن', s: 'من الصدور والرقاع إلى المصحف اللي بين يديك', art: 68, hue: 30, unit: 'مرحلة',
    groups: [['nabi', 'في عهد النبي ﷺ', 28, ''], ['abubakr', 'جمع أبي بكر', 200, ''], ['uthman', 'مصحف عثمان', 160, ''], ['baad', 'بعدهم', 262, ''], ['thiqa', 'ليش تثق', 140, '']] },
  { id: 'rasm', t: 'رسم المصحف', s: 'ليش بعض الكلمات تنكتب غير الإملاء', art: 98, hue: 205, unit: 'كلمة',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['hadhf', 'حذف حرف', 28, ''], ['ziyada', 'زيادة حرف', 330, ''], ['ta', 'التاء المفتوحة', 160, ''], ['wasl', 'الوصل والفصل', 262, ''], ['ibdal', 'إبدال حرف', 0, '']] },
  { id: 'qiraat', t: 'القراءات', s: 'مالك وملك: آية وحدة بأكثر من وجه صحيح', art: 1, hue: 280, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['mana', 'قراءة تضيف معنى', 280, '']] },
  { id: 'waqf', t: 'الوقف والابتداء', s: 'وين توقف؟ أحيانًا الوقف يقلب المعنى', art: 107, hue: 10, unit: 'موضع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['qalb', 'وقف يقلب المعنى', 10, ''], ['wajhan', 'وقفان ومعنيان', 160, ''], ['rumuz', 'علامات المصحف', 262, '']] },
  { id: 'huruf', t: 'الحروف المقطعة', s: 'الم، كهيعص، ن: وش قال العلماء', art: 20, hue: 45, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['aqwal', 'أقوال العلماء', 45, ''], ['tilawa', 'كيف تنقرأ', 160, '']] },
  { id: 'mutashabih', t: 'المتشابه اللفظي', s: 'آيتان شبه بعض والفرق كلمة. تعرفها؟', art: 55, hue: 300, unit: 'زوج', kind: 'pairs',
    groups: [['harf', 'فرق حرف', 300, ''], ['kalima', 'فرق كلمة', 200, ''], ['tartib', 'تقديم وتأخير', 30, ''], ['ziyada', 'زيادة ونقص', 150, '']] },
  { id: 'fadail', t: 'فضائل السور والآيات', s: 'اللي صح فقط، من البخاري ومسلم', art: 97, hue: 48, unit: 'فضل',
    groups: [['suwar', 'فضل سورة', 45, ''], ['ayat', 'فضل آيات', 200, ''], ['tanbih', 'انتبه قبل ما تنشر', 10, '']] },
  { id: 'muhkam', t: 'المحكم والمتشابه', s: 'الآية الواضحة تشرح اللي يحتاج تأمل', art: 3, hue: 220, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['radd', 'ردّها للمحكم', 220, ''], ['manhaj', 'كيف تتعامل', 140, '']] },
  { id: 'wujuh', t: 'الوجوه والنظائر', s: 'كلمة وحدة، ومعاني كثيرة حسب السياق', art: 25, hue: 175, unit: 'كلمة',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['kalimat', 'الكلمات', 175, '']] },
  { id: 'ahkam', t: 'آيات الأحكام', s: 'وش يطلب منك القرآن في يومك', art: 24, hue: 120, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['ibadat', 'العبادات', 120, ''], ['usra', 'الأسرة', 330, ''], ['muamalat', 'المال والمعاملات', 40, ''], ['akhlaq', 'آداب المجتمع', 220, ''], ['hayat', 'الأكل واللباس والزينة', 75, '']] },
  { id: 'awla', t: 'من باب أولى', s: 'الآية منعت الصغير، فالكبير ممنوع من باب أولى', art: 17, hue: 75, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['awla', 'المسكوت عنه أولى', 75, 'إذا مُنع الأصغر، فالأكبر'], ['musawi', 'المسكوت عنه مثله', 175, 'نفس المعنى، نفس الحكم'], ['qayd', 'الوجه الآخر', 330, 'قيد في الآية، ما يعني إن غيره حلال']] },
  { id: 'manahij', t: 'مناهج المفسرين', s: 'الطبري وابن كثير والسعدي: مين تقرأ له؟', art: 68, hue: 15, unit: 'موضوع',
    groups: [['mafhum', 'افهم الفكرة', 200, 'ابدأ من هنا'], ['kutub', 'كتاب كتاب', 15, ''], ['kayf', 'كيف تختار', 140, '']] },
].map(x => ({ ...x, ulum: true }));

// English edition: من باب أولى keeps its labels here (the other sciences get theirs from i18n/en/data-ui3.json). They
// are read when the section is built, since build.mjs sets QISAS_LANG after this file is loaded. The section stays out
// of the English edition until its content is translated (content-en/extra/awla.json, see arOnly in extra.mjs).
const ULUM_EN = {
  awla: { t: 'All the More So', s: 'The ayah forbids the small thing, so the bigger one is forbidden all the more', unit: 'topic',
    groups: [['mafhum', 'Get the Idea', 200, 'Start here'], ['awla', 'The Unsaid, All the More', 75, 'If the lesser is forbidden, so is the greater'],
      ['musawi', 'The Unsaid, Just the Same', 175, 'Same meaning, same ruling'], ['qayd', 'The Other Side', 330, 'A limit in the ayah does not make the rest allowed']] },
};
for (const x of ULUM) {
  const en = ULUM_EN[x.id]; if (!en) continue;
  x.arOnly = true;
  for (const k of Object.keys(en)) { const ar = x[k]; Object.defineProperty(x, k, { enumerable: true, get: () => process.env.QISAS_LANG === 'en' ? en[k] : ar }); }
}

// Fields each section ships besides the common ones.
export const KEEP3 = {
  asbab: ['scene'], nuzul: ['yr', 'when'], naskh: ['steps'], mutashabih: ['da', 'db', 'ask'], muhkam: ['pair'], jam: ['when'],
  rasm: ['rasm'], qiraat: ['qr'], waqf: ['cut'], ahkam: ['do'], awla: ['do', 'scale'], wujuh: ['w', 'faces'], fadail: ['ss'], manahij: ['book', 'died', 'kind'],
};

// The 29 surahs that open with separate letters, and the letters (a fixed fact of the mushaf).
export const HURUF = [[2, 'الم'], [3, 'الم'], [7, 'المص'], [10, 'الر'], [11, 'الر'], [12, 'الر'], [13, 'المر'], [14, 'الر'], [15, 'الر'], [19, 'كهيعص'], [20, 'طه'],
  [26, 'طسم'], [27, 'طس'], [28, 'طسم'], [29, 'الم'], [30, 'الم'], [31, 'الم'], [32, 'الم'], [36, 'يس'], [38, 'ص'], [40, 'حم'], [41, 'حم'], [42, 'حم عسق'],
  [43, 'حم'], [44, 'حم'], [45, 'حم'], [46, 'حم'], [50, 'ق'], [68, 'ن']];

// Checks a section's own fields against the mushaf text. q: surah -> array of verse texts. err throws.
export function checkUlum(id, e, q, err) {
  const piece = (v, name) => {
    const m = /^(\d{1,3}):(\d{1,3})(?:-(\d{1,3}))?$/.exec(String(v && v.ref || ''));
    if (!m || !q[+m[1]] || (m[3] ? +m[3] : +m[2]) > q[+m[1]].length) err(`${e.id}: bad ref in ${name}`);
    const text = q[+m[1]].slice(+m[2] - 1, m[3] ? +m[3] : +m[2]).join(' ');
    if (!text.includes(String(v.quote).normalize('NFC'))) err(`${e.id}: ${name} quote is not exact text of ${v.ref}`);
    return { s: +m[1], a: m[3] && m[3] !== m[2] ? `${m[2]}-${m[3]}` : m[2], q: v.quote };
  };
  const x = {};
  if (e.steps) x.steps = e.steps.map((v, k) => ({ ...piece(v, `steps[${k}]`), t: v.t }));
  if (e.pair) x.pair = { t: piece(e.pair.t, 'pair.t'), m: piece(e.pair.m, 'pair.m') };
  if (e.cut) {
    const c = piece(e.cut, 'cut');
    for (const st of e.cut.stops) if (!c.q.startsWith(st.at)) err(`${e.id}: a stop is not a prefix of its verse`);
    x.cut = { ...c, stops: e.cut.stops.map(st => ({ at: st.at, ok: !!st.ok, m: st.m })) };
  }
  if (e.faces) x.faces = e.faces.map((f, k) => ({ ...piece(f, `faces[${k}]`), m: f.m, d: f.d, src: f.s && { b: f.s.b, q: f.s.q } }));
  if (id === 'awla') {
    const sc = e.scale;
    if (!sc || !sc.from || !sc.to || !['awla', 'musawi', 'qayd'].includes(sc.k)) err(`${e.id}: needs scale {from, to, k}`);
    if ((sc.k === 'qayd') !== (e.group === 'qayd') || (sc.k === 'musawi') !== (e.group === 'musawi')) err(`${e.id}: scale kind does not match its group`);
  }
  if (id === 'mutashabih') {
    if (!e.verses || e.verses.length !== 2) err(`${e.id}: needs two verses`);
    if (!String(e.verses[0].quote).includes(e.da) || !String(e.verses[1].quote).includes(e.db)) err(`${e.id}: da/db must be inside the two quotes`);
  }
  return x;
}
