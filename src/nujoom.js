// سمائي: gentle game layer that rewards reading the surah stories, never speed.
// - The sky (#sama): 114 stars, one per surah. A star lights when every story of its surah is finished. Some stars
//   belong to well-known groups of surahs (الزهراوان، الطواسين، الحواميم...) drawn as constellations.
// - A weekly goal the reader picks (2, 3 or 5 days a week) instead of a daily chain: a missed day breaks nothing,
//   and every week the goal was met stays kept.
// - أوسمة: a few quiet milestones (first star, a whole juz, a constellation, first idea in the notebook, first card
//   shared). Each carries one verse, always taken from the mushaf text (quran/N.json), and can be shared as a card.
// No points, no ranking, no comparison with anyone. Everything stays on this device.
const NUJOOM = (() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- words (one place, so the English edition swaps them together) ----------
const TX = {
  stars: n => n === 1 ? 'نجمة وحدة' : n === 2 ? 'نجمتين' : n <= 10 ? AR(n) + ' نجوم' : AR(n) + ' نجمة',
  days: n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : AR(n) + ' أيام',
  weeks: n => n === 1 ? 'أسبوع' : n === 2 ? 'أسبوعين' : n <= 10 ? AR(n) + ' أسابيع' : AR(n) + ' أسبوع',
  of: (a, b) => AR(a) + ' من ' + AR(b),
  surah: n => 'سورة ' + n,
  title: 'سمائي',
  kicker: 'كل سورة نجمة',
  sub: 'كل سورة تخلص قصتها تضيء نجمة. والسور اللي يجمعها اسم واحد تصير كوكبة لما تكتمل.',
  empty: 'سماك تنتظر أول نجمة. خلّص قصة أي سورة وشوفها تضيء هنا.',
  lit: n => 'أضأت ' + TX.stars(n) + ' من ١١٤',
  tapHint: 'اضغط على أي نجمة.',
  stLit: 'أضأت نجمتها',
  stGoing: 'بديت في قصتها',
  stTodo: 'لسه ما بديت فيها',
  read: 'اقرأ قصتها',
  cont: 'كمّل قصتها',
  consts: 'الكوكبات',
  constDone: 'اكتملت',
  badges: 'أوسمتي',
  badgesSub: 'ما فيه نقاط ولا ترتيب بين الناس. كل وسام معه آية تاخذها معك.',
  locked: 'لسه',
  share: 'شاركه كبطاقة',
  shareSky: 'شارك سماك',
  skyCard: 'سمائي في قصص السور',
  badgeLabel: 'وسام',
  newBadge: 'وسام جديد',
  newStar: 'نجمة جديدة في سماك',
  close: 'تمام',
  goalH: 'هدفك هالأسبوع',
  goalAsk: 'كم يوم بالأسبوع تبي تقرأ فيه؟',
  goalAskSub: 'اختر اللي يناسبك. لو فاتك يوم ما يضيع شي، والأسابيع اللي حققتها تبقى لك.',
  goalOpt: n => TX.days(n),
  goalNow: (n, g) => n >= g ? 'حققت هدفك هالأسبوع' : 'قريت ' + TX.days(n) + ' من ' + TX.days(g),
  goalLeft: (n, g) => n >= g ? 'الله يبارك فيك. أي يوم زيادة خير على خير.' : 'باقي ' + TX.days(g - n) + ' قبل نهاية الأسبوع، على راحتك.',
  goalKept: n => n ? 'حققت هدفك في ' + TX.weeks(n) : '',
  goalChange: 'غيّر الهدف',
  pillAria: (n, g) => 'رحلتي، قريت هالأسبوع ' + TX.days(n) + ' من ' + TX.days(g),
  wk: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
  skyLink: 'سمائي',
  skyLinkSub: n => n ? TX.lit(n) : '١١٤ نجمة تنتظرك',
  more: 'كل الأوسمة',
  giftH: n => 'أهدِ قصة ' + n + ' لأحد تحبه',
  giftSub: 'نرسل له رابط القصة، وتشوف هنا كم واحد فتحها وكم واحد كمّلها. بدون أسماء.',
  giftBtn: 'أهدِ القصة',
  giftText: (n, sub) => 'أهديتك قصة سورة ' + n + (sub ? ': ' + sub : '') + '. اقرأها على راحتك.',
  giftCopied: 'انتسخ رابط الهدية، أرسله لمن تحب.',
  giftsH: 'هداياك',
  giftsNone: 'لسه ما أهديت قصة. في آخر كل قصة تلقى «أهدِ القصة».',
  giftsWait: 'أهديت قصص، وننتظر أول من يفتحها.',
  gifts: (o, d) => 'وصلت هداياك لـ' + (o === 1 ? 'شخص واحد' : o === 2 ? 'شخصين' : AR(o) + ' أشخاص') + (d ? '، وكمّلها منهم ' + (d === 1 ? 'واحد' : d === 2 ? 'اثنين' : AR(d)) : '') + '.',
  giftsOff: 'العدّ ما اشتغل الحين. هداياك محفوظة، وبتطلع أرقامها لاحقًا.',
};

// ---------- the groups (well-known names for groups of surahs; one star belongs to at most one) ----------
// x, y: where the group sits in the sky (0-100); the members are drawn as a small figure around it.
const CONST = [
  { id: 'umm', n: 'أم الكتاب', d: 'الفاتحة', m: [1], x: 50, y: 9, v: { s: 1, a: 2 } },
  { id: 'zahra', n: 'الزهراوان', d: 'البقرة وآل عمران', m: [2, 3], x: 22, y: 20, v: { s: 2, a: 2 } },
  { id: 'anbiya', n: 'سور بأسماء الأنبياء', d: 'يونس، هود، يوسف، إبراهيم، محمد، نوح', m: [10, 11, 12, 14, 47, 71], x: 74, y: 27, v: { s: 12, a: 111, q: 'لقد كان في قصصهم عبرة لأولي الألباب' } },
  { id: 'tawasin', n: 'الطواسين', d: 'الشعراء، النمل، القصص', m: [26, 27, 28], x: 24, y: 45, v: { s: 27, a: 1 } },
  { id: 'hawamim', n: 'الحواميم', d: 'من غافر إلى الأحقاف', m: [40, 41, 42, 43, 44, 45, 46], x: 72, y: 56, v: { s: 40, a: 2 } },
  { id: 'musabbihat', n: 'المسبّحات', d: 'الحديد، الحشر، الصف، الجمعة، التغابن', m: [57, 59, 61, 62, 64], x: 27, y: 71, v: { s: 57, a: 1 } },
  { id: 'muawwidhat', n: 'الإخلاص والمعوّذتان', d: 'الإخلاص، الفلق، الناس', m: [112, 113, 114], x: 68, y: 87, v: { s: 112, a: 1 } },
];
// small figures (offsets in sky units) for groups of each size
const SHAPE = {
  1: [[0, 0]],
  2: [[-5, -2], [5, 2]],
  3: [[-7, 2], [0, -4], [7, 2]],
  5: [[-10, 3], [-5, -3], [0, 1], [5, -4], [10, 2]],
  6: [[-11, 4], [-7, -3], [-1, -6], [4, -1], [9, -5], [12, 3]],
  7: [[-12, 0], [-8, -6], [-2, -4], [1, 2], [6, -2], [10, -7], [13, 2]],
};

// ---------- milestones ----------
// Each test gets the reader's numbers: lit (set of lit surahs), juz (completed juz), weeks, notes, shared.
const BADGES = [
  { id: 'first', n: 'أول نجمة', d: 'خلصت قصة أول سورة', t: c => c.lit.size >= 1, v: { s: 54, a: 17 } },
  { id: 'ten', n: 'عشر نجوم', d: 'خلصت قصص ١٠ سور', t: c => c.lit.size >= 10, v: { s: 17, a: 82, q: 'وننزل من القرآن ما هو شفاء ورحمة للمؤمنين' } },
  { id: 'thirty', n: 'ثلاثون نجمة', d: 'خلصت قصص ٣٠ سورة', t: c => c.lit.size >= 30, v: { s: 39, a: 23, q: 'الله نزل أحسن الحديث' } },
  { id: 'all', n: 'السماء كاملة', d: 'خلصت قصص السور كلها، من الفاتحة إلى الناس', t: c => c.lit.size >= 114, v: { s: 17, a: 9, q: 'إن هذا القرآن يهدي للتي هي أقوم' } },
  { id: 'juz30', n: 'جزء عمّ', d: 'خلصت قصص جزء عمّ كله', t: c => c.juz.has(30), v: { s: 78, a: 1 } },
  { id: 'juz29', n: 'جزء تبارك', d: 'خلصت قصص جزء تبارك كله', t: c => c.juz.has(29), v: { s: 67, a: 1 } },
  { id: 'week1', n: 'أول أسبوع', d: 'حققت هدفك الأسبوعي أول مرة', t: c => c.weeks >= 1, v: { s: 73, a: 20, q: 'فاقرءوا ما تيسر من القرآن' } },
  { id: 'week4', n: 'شهر من المداومة', d: 'حققت هدفك في ٤ أسابيع', t: c => c.weeks >= 4, v: { s: 15, a: 99 } },
  { id: 'note', n: 'أول فكرة', d: 'كتبت أول فكرة في دفترك', t: c => c.notes >= 1, v: { s: 38, a: 29 } },
  { id: 'share', n: 'الدالّ على الخير', d: 'شاركت أول بطاقة أو أهديت أول قصة', t: c => c.shared >= 1, v: { s: 41, a: 33, q: 'ومن أحسن قولا ممن دعا إلى الله' } },
  { id: 'gift', n: 'هدية وصلت', d: 'أحد فتح قصة أهديتها له', t: c => c.giftOpens >= 1, v: { s: 5, a: 2, q: 'وتعاونوا على البر والتقوى' } },
].concat(CONST.map(k => ({ id: 'c-' + k.id, n: k.n, d: 'اكتملت كوكبة ' + k.n + ': ' + k.d, t: c => k.m.every(n => c.lit.has(n)), v: k.v, c: k })));

// ---------- saved state (this device only) ----------
const KEY = 'qisas-nujoom-v1';
const st = { goal: 0, weeks: {}, got: {}, shared: 0, seenLit: [], gid: '', vid: '', from: {}, sent: {}, gifted: 0, giftOpens: 0 };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const other = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// weeks start on Sunday
const weekOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - x.getDay()); return dkey(x); };

let api = {};
const BY_NUM = {};
for (const s of (typeof STORIES !== 'undefined' ? STORIES : [])) (BY_NUM[s.num] = BY_NUM[s.num] || []).push(s);
const NAME = n => (BY_NUM[n] && BY_NUM[n][0].name) || String(n);
const JUZ = {};
for (const n in BY_NUM) { const j = BY_NUM[n][0].juz; (JUZ[j] = JUZ[j] || []).push(+n); }

// ---------- the reader's numbers ----------
function numbers() {
  const p = other('qisas-v2').p || {};
  const lit = new Set(), going = new Set();
  for (const n in BY_NUM) {
    const eps = BY_NUM[n];
    if (eps.every(s => p[s.slug] && p[s.slug].done)) lit.add(+n);
    else if (eps.some(s => p[s.slug] && (p[s.slug].done || p[s.slug].max > 0.03))) going.add(+n);
  }
  const juz = new Set(Object.keys(JUZ).filter(j => JUZ[j].every(n => lit.has(n))).map(Number));
  const notes = (other('qisas-rihla-v1').notes || []).length;
  return { lit, going, juz, weeks: keptWeeks(), notes, shared: st.shared || 0, giftOpens: st.giftOpens || 0 };
}
function weekDays() {
  const days = other('qisas-v2').days || [];
  const by = {};
  for (const d of days) { const k = weekOf(new Date(d + 'T12:00')); by[k] = (by[k] || 0) + 1; }
  return by;
}
// A week counts once it reached the goal that was set at the time; it is never taken back.
function keptWeeks() {
  if (st.goal) { const by = weekDays(); let ch = false; for (const k in by) if (by[k] >= st.goal && !st.weeks[k]) { st.weeks[k] = 1; ch = true; } if (ch) save(); }
  return Object.keys(st.weeks).length;
}
function thisWeek() {
  const days = new Set(other('qisas-v2').days || []);
  const start = new Date(); start.setDate(start.getDate() - start.getDay());
  const marks = [];
  for (let i = 0; i < 7; i++) { const d = new Date(start); d.setDate(start.getDate() + i); marks.push({ on: days.has(dkey(d)), today: dkey(d) === dkey(new Date()), future: d > new Date() }); }
  return { n: marks.filter(m => m.on).length, marks };
}

// New milestones since last time (saved as earned straight away, so each is celebrated once).
function check() {
  const c = numbers(), fresh = [];
  for (const b of BADGES) if (!st.got[b.id] && b.t(c)) { st.got[b.id] = Date.now(); fresh.push(b); }
  const newLit = [...c.lit].filter(n => !st.seenLit.includes(n));
  if (newLit.length) st.seenLit = [...c.lit];
  if (fresh.length || newLit.length) save();
  return { fresh, newLit, c };
}

// ---------- the mushaf text of a badge's verse ----------
const qcache = {};
const surahText = n => qcache[n] || (qcache[n] = fetch(`quran/${n}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete qcache[n]; throw e; }));
const wkey = w => w.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء').replace(/[^\u0621-\u064A]/g, '');
async function verse(v) {
  const words = (await surahText(v.s)).v[v.a - 1].split(' ');
  const ks = String(v.q || '').split(/\s+/).map(wkey).filter(Boolean);
  if (ks.length) for (let i = 0; i + ks.length <= words.length; i++) if (ks.every((k, j) => wkey(words[i + j]) === k)) return (i ? '… ' : '') + words.slice(i, i + ks.length).join(' ') + (i + ks.length < words.length ? ' …' : '');
  return words.join(' ');
}
const refOf = v => TX.surah(NAME(v.s)) + ' ' + AR(v.a);

// ---------- drawing the sky ----------
// Deterministic positions: groups as small figures, every other star scattered evenly (seeded, so it never moves).
const W = 100, H = 130;
const POS = (() => {
  const pos = {};
  for (const k of CONST) { const sh = SHAPE[k.m.length]; k.m.forEach((n, i) => { pos[n] = [k.x + sh[i][0], k.y * H / 100 + sh[i][1]]; }); }
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const taken = Object.values(pos);
  for (let n = 1; n <= 114; n++) {
    if (pos[n]) continue;
    let best = null, bestD = -1;
    for (let t = 0; t < 40; t++) {
      const p = [4 + rnd() * (W - 8), 4 + rnd() * (H - 8)];
      const d = Math.min(...taken.map(q => Math.hypot(q[0] - p[0], q[1] - p[1])));
      if (d > bestD) { bestD = d; best = p; }
      if (d > 7.5) break;
    }
    pos[n] = best; taken.push(best);
  }
  return pos;
})();
const COLOR = n => ((typeof ART !== 'undefined' && ART[n]) || { p: ['#1C2541', '#E4572E', '#F6C177'] }).p[2];
const ACCENT = n => ((typeof ART !== 'undefined' && ART[n]) || { p: ['#1C2541', '#E4572E', '#F6C177'] }).p[1];
const f1 = x => Math.round(x * 10) / 10;

// forCard: a still picture (no animation, inline colours) for a share card
function skySVG(c, { forCard = false, sel = 0, mini = false } = {}) {
  const sky = forCard ? 'fill="#0B1026"' : 'class="nj-bg"';
  let g = `<rect x="-10" y="-10" width="${W + 20}" height="${H + 20}" ${sky}/>`;
  // faint dust
  let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < (mini ? 40 : 90); i++) g += `<circle cx="${f1(rnd() * W)}" cy="${f1(rnd() * H)}" r="${f1(0.12 + rnd() * 0.2)}" fill="#fff" opacity="${f1(0.15 + rnd() * 0.3)}"/>`;
  for (const k of CONST) {
    const done = k.m.every(n => c.lit.has(n));
    if (k.m.length > 1) {
      const d = k.m.map((n, i) => (i ? 'L' : 'M') + f1(POS[n][0]) + ' ' + f1(POS[n][1])).join(' ');
      g += `<path d="${d}" fill="none" stroke="${done ? '#F6D38A' : '#fff'}" stroke-width="${done ? 0.45 : 0.25}" stroke-dasharray="${done ? '' : '0.8 1.2'}" opacity="${done ? 0.85 : 0.22}" stroke-linecap="round"/>`;
    }
    if (!mini && (done || !forCard)) g += `<text x="${k.x}" y="${f1(k.y * H / 100 + (k.m.length > 1 ? 9.5 : 6.5))}" text-anchor="middle" font-family="Vazirmatn, sans-serif" font-size="2.6" font-weight="700" fill="${done ? '#F6D38A' : '#fff'}" opacity="${done ? 0.95 : 0.35}">${esc(k.n)}</text>`;
  }
  for (let n = 1; n <= 114; n++) {
    const [x, y] = POS[n], lit = c.lit.has(n), going = c.going.has(n);
    const r = lit ? 1.5 : going ? 0.9 : 0.6;
    const col = lit ? COLOR(n) : '#fff';
    const cls = forCard ? '' : ` class="nj-s${lit ? ' lit' : going ? ' going' : ''}${sel === n ? ' sel' : ''}" data-n="${n}" style="--d:${f1((n * 0.37) % 4)}s"`;
    g += `<g${cls}>`;
    if (lit) g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 3.2)}" fill="${col}" opacity=".16"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 1.9)}" fill="${col}" opacity=".28"/>`;
    g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${lit ? '#fff' : col}" opacity="${lit ? 1 : going ? 0.75 : 0.4}"/>`;
    if (!forCard) g += `<circle cx="${f1(x)}" cy="${f1(y)}" r="3.6" fill="transparent"/>`;
    g += '</g>';
  }
  return `<svg ${forCard ? 'xmlns="http://www.w3.org/2000/svg" width="1000" height="1300"' : 'class="nj-sky"'} viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(TX.lit(c.lit.size))}">${g}</svg>`;
}

// ---------- weekly goal ----------
function goalCard() {
  if (!st.goal) return `<section class="nj-goal ask"><h2>${TX.goalAsk}</h2><p>${TX.goalAskSub}</p><div class="nj-goal-opts">${[2, 3, 5].map(g => `<button type="button" class="chip" data-goal="${g}">${TX.goalOpt(g)}</button>`).join('')}</div></section>`;
  const w = thisWeek(), kept = keptWeeks(), done = w.n >= st.goal;
  const R = 22, C = 2 * Math.PI * R, frac = Math.min(1, w.n / st.goal);
  return `<section class="nj-goal${done ? ' done' : ''}">
    <svg class="nj-ring" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="${R}"/><circle class="on" cx="28" cy="28" r="${R}" stroke-dasharray="${f1(C * frac)} ${f1(C)}"/><text x="28" y="34" text-anchor="middle">${AR(Math.min(w.n, 7))}</text></svg>
    <div class="nj-goal-in"><p class="nj-k">${TX.goalH}</p><h2>${TX.goalNow(w.n, st.goal)}</h2><p>${TX.goalLeft(w.n, st.goal)}</p>
      <div class="nj-week">${w.marks.map((m, i) => `<span class="${m.on ? 'on' : ''}${m.today ? ' today' : ''}">${TX.wk[i]}</span>`).join('')}</div>
      <p class="nj-foot">${kept ? TX.goalKept(kept) + ' · ' : ''}<button type="button" class="link" data-goal="0">${TX.goalChange}</button></p></div></section>`;
}
function wireGoal(el, redraw) {
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-goal]'); if (!b) return;
    st.goal = +b.dataset.goal; save();
    if (st.goal) celebrate(check().fresh);
    redraw();
  });
}

// ---------- the badge emblem (drawn, no pictures needed) ----------
function emblem(b, on) {
  const col = ACCENT(b.c ? b.c.m[0] : b.v.s);
  const pts = [];
  for (let i = 0; i < 16; i++) { const a = Math.PI * i / 8 - Math.PI / 2, r = i % 2 ? 15 : 22; pts.push(f1(28 + r * Math.cos(a)) + ',' + f1(28 + r * Math.sin(a))); }
  return `<svg class="nj-em${on ? ' on' : ''}" viewBox="0 0 56 56" aria-hidden="true" style="--c:${col}"><polygon points="${pts.join(' ')}"/><circle cx="28" cy="28" r="10"/><path d="M28 21.5l1.9 4.4 4.6.4-3.5 3 1.1 4.6L28 31.5l-4.1 2.4 1.1-4.6-3.5-3 4.6-.4z"/></svg>`;
}

// ---------- celebrating a new badge ----------
let queue = [], showing = false;
function celebrate(list) {
  if (!list || !list.length) return;
  queue.push(...list);
  if (!showing) setTimeout(next, 900);
}
async function next() {
  const b = queue.shift();
  if (!b) { showing = false; return; }
  showing = true;
  let host = $('njCele');
  if (!host) { host = document.createElement('div'); host.id = 'njCele'; host.className = 'nj-cele'; document.body.appendChild(host); }
  host.innerHTML = `<div class="nj-cele-card" role="dialog" aria-modal="true" aria-labelledby="njCeleH"><p class="nj-k">${TX.newBadge}</p>${emblem(b, true)}<h2 id="njCeleH">${esc(b.n)}</h2><p class="nj-cele-d">${esc(b.d)}</p>
    <p class="nj-cele-v" id="njCeleV"></p><p class="nj-cele-r">${esc(refOf(b.v))}</p>
    <div class="nj-cele-acts"><button class="btn primary" type="button" data-act="share">${TX.share}</button><button class="btn ghost" type="button" data-act="close">${TX.close}</button></div></div>`;
  host.hidden = false; requestAnimationFrame(() => host.classList.add('on'));
  if (api.confetti && !still()) api.confetti(['#F6D38A', '#ffffff', COLOR(b.v.s)]);
  verse(b.v).then(t => { const el = $('njCeleV'); if (el) el.textContent = t; }).catch(() => {});
  const shut = () => { host.classList.remove('on'); setTimeout(() => { host.hidden = true; next(); }, 220); };
  host.onclick = e => {
    const a = e.target.closest('[data-act]');
    if (e.target === host || (a && a.dataset.act === 'close')) return shut();
    if (a && a.dataset.act === 'share') { shut(); shareBadge(b); }
  };
  host.querySelector('[data-act="share"]').focus({ preventScroll: true });
}
function shareBadge(b) {
  if (typeof SHARE === 'undefined') return;
  SHARE.open({ k: 'verse', label: TX.badgeLabel + ' · ' + b.n, title: b.d, at: { s: b.v.s, a: b.v.a, q: b.v.q || '' }, num: b.v.s, link: 'sama', id: 'nj' + b.id });
}
function shareSky(c) {
  if (typeof SHARE === 'undefined') return;
  const img = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(skySVG(c, { forCard: true }));
  SHARE.open({ k: 'title', label: TX.skyCard, title: TX.lit(c.lit.size), img, num: [...c.lit][0] || 1, link: 'sama', id: 'njsky' + c.lit.size, qr: false });
}

// ---------- the sky page (#sama) ----------
let host = null, sel = 0;
function render() {
  const { c } = check();
  const nLit = c.lit.size;
  const earned = BADGES.filter(b => st.got[b.id]).sort((a, b) => st.got[b.id] - st.got[a.id]);
  host.innerHTML = `<div class="nj-page">
    <header class="rh-head"><a class="round" href="#journey" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a><div><p class="hello">${TX.kicker}</p><h1 class="h-title">${TX.title}</h1></div></header>
    <div class="nj-skybox" id="njSky">${skySVG(c, { sel })}<p class="nj-count">${nLit ? esc(TX.lit(nLit)) : ''}</p></div>
    <div class="nj-tip" id="njTip"><p class="rh-hint">${nLit ? TX.tapHint : TX.empty}</p></div>
    ${nLit ? `<button class="btn ghost small nj-shsky" type="button" id="njShareSky">${TX.shareSky}</button>` : ''}
    <p class="rh-sub">${TX.sub}</p>
    <div id="njGoal">${goalCard()}</div>
    <h2 class="rh-h2">${TX.giftsH}</h2><div class="nj-gifts" id="njGifts"><p class="rh-loading">…</p></div>
    <h2 class="rh-h2">${TX.consts}</h2>
    <div class="nj-consts">${CONST.map(k => { const n = k.m.filter(x => c.lit.has(x)).length, done = n === k.m.length; return `<div class="nj-const${done ? ' done' : ''}"><b>${esc(k.n)}</b><small>${esc(k.d)}</small><span class="nj-dots">${k.m.map(x => `<i class="${c.lit.has(x) ? 'on' : ''}" title="${esc(NAME(x))}"></i>`).join('')}</span><span class="nj-n">${done ? TX.constDone : TX.of(n, k.m.length)}</span></div>`; }).join('')}</div>
    <h2 class="rh-h2" id="awsima">${TX.badges}</h2><p class="rh-sub">${TX.badgesSub}</p>
    <div class="nj-badges">${earned.concat(BADGES.filter(b => !st.got[b.id])).map(b => `<button type="button" class="nj-badge${st.got[b.id] ? ' on' : ''}" data-b="${b.id}"${st.got[b.id] ? '' : ' aria-disabled="true"'}>${emblem(b, !!st.got[b.id])}<b>${esc(b.n)}</b><small>${st.got[b.id] ? esc(b.d) : TX.locked + ': ' + esc(b.d)}</small></button>`).join('')}</div>
  </div>`;
  $('njSky').onclick = e => {
    const g = e.target.closest('.nj-s'); if (!g) return;
    sel = +g.dataset.n;
    host.querySelectorAll('.nj-s.sel').forEach(x => x.classList.remove('sel')); g.classList.add('sel');
    const lit = c.lit.has(sel), going = c.going.has(sel), eps = BY_NUM[sel] || [];
    const p = other('qisas-v2').p || {};
    const target = eps.find(s => !(p[s.slug] && p[s.slug].done)) || eps[0];
    $('njTip').innerHTML = `<div class="rh-tip-in"><span class="rh-tip-art">${typeof artSVG === 'function' ? artSVG(sel) : ''}</span><div><b>${esc(TX.surah(NAME(sel)))}</b><small>${lit ? TX.stLit : going ? TX.stGoing : TX.stTodo}</small></div></div>
      ${target ? `<div class="rh-tip-acts"><a class="btn ghost small" href="#${target.slug}">${going ? TX.cont : TX.read}</a></div>` : ''}`;
  };
  giftCounts($('njGifts'));
  const sb = $('njShareSky'); if (sb) sb.onclick = () => shareSky(c);
  wireGoal($('njGoal'), () => { $('njGoal').innerHTML = goalCard(); });
  host.querySelector('.nj-badges').onclick = e => { const b = e.target.closest('.nj-badge.on'); if (b) shareBadge(BADGES.find(x => x.id === b.dataset.b)); };
}

// ---------- «أهدِ قصة»: a personal gift link and its quiet count (worker/gift.js) ----------
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => (b % 36).toString(36)).join('') + Date.now().toString(36).slice(-4);
const ID = /^[a-z0-9]{10,24}$/;
const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true }).then(r => r.ok).catch(() => false);
// Someone arrived through a gift link: count the open once, then take ?h= out of the address.
(function arrived() {
  let h = '';
  try { h = new URLSearchParams(location.search).get('h') || ''; } catch (e) {}
  if (!h) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {}
  const slug = decodeURIComponent(location.hash.slice(1));
  if (!ID.test(h) || h === st.gid || !/^[a-z0-9-]{1,60}$/.test(slug)) return;
  if (!st.vid) st.vid = rid();
  st.from[slug] = h; save();
  const k = 'o' + h + slug;
  if (!st.sent[k]) post('/api/g/open', { g: h, slug, v: st.vid }).then(ok => { if (ok) { st.sent[k] = 1; save(); } });
})();
function finished(slug) {
  const h = slug && st.from[slug], k = 'd' + h + slug;
  if (!h || st.sent[k]) return;
  post('/api/g/done', { g: h, slug, v: st.vid }).then(ok => { if (ok) { st.sent[k] = 1; save(); } });
}
// The story's own address (so the link shows the story's picture and title when it is sent), with the giver's mark.
const giftUrl = s => location.origin + location.pathname.replace(/[^/]*$/, '') + 's/' + s.slug + '?h=' + st.gid;
async function gift(s, note) {
  if (!st.gid) { st.gid = rid(); save(); }
  const url = giftUrl(s), text = s.giftText || TX.giftText(s.name, s.sub);
  let ok = false;
  if (navigator.share) { try { await navigator.share({ title: s.title || s.name, text, url }); ok = true; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (!ok) { try { await navigator.clipboard.writeText(text + '\n' + url); ok = true; if (api.toast) api.toast(TX.giftCopied); } catch (e) { if (note) note.textContent = url; } }
  if (ok) { st.gifted = (st.gifted || 0) + 1; shared(); if (typeof COUNT !== 'undefined') COUNT.ev('share', 'gift'); }
}
// The giver's numbers, for #sama.
async function giftCounts(el) {
  if (!el) return;
  if (!st.gid) { el.innerHTML = `<p>${TX.giftsNone}</p>`; return; }
  try {
    const r = await fetch('/api/g/' + st.gid, { cache: 'no-store' });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    if ((d.opens || 0) > (st.giftOpens || 0)) { st.giftOpens = d.opens; save(); after(); }
    el.innerHTML = `<p>${d.opens ? TX.gifts(d.opens, d.dones || 0) : TX.giftsWait}</p>`;
  } catch (e) { el.innerHTML = `<p>${TX.giftsOff}</p>`; }
}
// The box at the end of a story.
function storyEnd(el, s) {
  if (!el || !s) return;
  el.innerHTML = `<div class="nj-gift"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7zm0 0c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7z"/></svg>
    <div><b>${esc(s.giftHead || TX.giftH(s.name))}</b><small>${TX.giftSub}</small><p class="nj-gift-note" aria-live="polite"></p></div>
    <button class="btn ghost small" type="button">${TX.giftBtn}</button></div>`;
  el.querySelector('button').onclick = () => gift(s, el.querySelector('.nj-gift-note'));
}

// ---------- pieces for other screens ----------
// The journey page: the weekly goal, and a small sky that opens #sama.
function journey(el) {
  if (!el) return;
  const { c, fresh } = check();
  el.innerHTML = `<div id="njGoalJ">${goalCard()}</div><a class="nj-mini" href="#sama">${skySVG(c, { mini: true })}<span><b>${TX.skyLink}</b><small>${esc(TX.skyLinkSub(c.lit.size))}</small></span></a>`;
  wireGoal($('njGoalJ'), () => journey(el));
  celebrate(fresh);
}
// The pill at the top of home: this week against the goal (falls back to the app's own day count when no goal yet).
function pill(el) {
  if (!el || !st.goal) return false;
  const w = thisWeek(), R = 7, C = 2 * Math.PI * R, frac = Math.min(1, w.n / st.goal);
  el.className = 'streak nj-pill' + (w.n >= st.goal ? ' done' : '');
  el.innerHTML = `<svg viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="${R}"/><circle class="on" cx="9" cy="9" r="${R}" stroke-dasharray="${f1(C * frac)} ${f1(C)}"/></svg>${TX.of(w.n, st.goal)}`;
  el.setAttribute('aria-label', TX.pillAria(w.n, st.goal));
  return true;
}
// After a story is finished, or anything else that may earn a milestone.
function after(slug) {
  finished(slug);
  const fresh = check().fresh, el = slug && $('njGift');
  // At the end of a story the new badge sits inline above the gift box, so nothing covers the way to the next story.
  if (!el || !fresh.length) return celebrate(fresh);
  const box = document.createElement('div');
  box.className = 'nj-inline';
  box.innerHTML = fresh.map(b => `<div class="nj-inline-b">${emblem(b, true)}<div><p class="nj-k">${TX.newBadge}</p><b>${esc(b.n)}</b><small>${esc(b.d)}</small></div><button class="btn ghost small" type="button" data-b="${b.id}">${TX.share}</button></div>`).join('');
  box.onclick = e => { const x = e.target.closest('[data-b]'); if (x) shareBadge(BADGES.find(b => b.id === x.dataset.b)); };
  el.prepend(box);
}
function shared() { st.shared = (st.shared || 0) + 1; save(); after(); }

const owns = h => h === 'sama';
function show(h, a) { api = a || api; host = $('nujoom'); document.title = TX.title; render(); }
return { owns, show, journey, pill, after, shared, storyEnd, setApi: a => { api = a; }, _state: st, _badges: BADGES, _const: CONST, _numbers: numbers };
})();
