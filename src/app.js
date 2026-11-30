(() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORD = ['', 'الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة', 'الحادية عشرة', 'الثانية عشرة'];
// Juz labels: a story is filed under the juz where its surah ends; البقرة covers 1-3 and النساء 5-6.
const juzLabel = j => j === 3 ? 'الأجزاء ١ إلى ٣' : j === 6 ? 'الجزءان ٥ و٦' : j === 1 ? 'الجزء الأول' : 'الجزء ' + AR(j);
const SIZES = [17, 19, 21, 23, 25];

const bySlug = {};
STORIES.forEach((s, i) => { s.i = i; bySlug[s.slug] = s; });
// One entry per surah (episodes grouped), in reading order.
const SURAHS = [];
for (const s of STORIES) {
  let g = SURAHS.find(x => x.num === s.num);
  if (!g) SURAHS.push(g = { num: s.num, name: s.name, juz: s.juz, eps: [] });
  g.eps.push(s);
}
const epsOf = s => SURAHS.find(g => g.num === s.num).eps;
// A surah told page by page with the mushaf: each entry is one Madinah mushaf page.
const epLabel = s => s.pg ? 'صفحة ' + AR(s.pg) : 'الحلقة ' + ORD[s.ep];
const unitsLabel = (g, n) => (g.eps[0].pg ? (n <= 10 ? AR(n) + ' صفحات' : AR(n) + ' صفحة') : AR(n) + ' حلقات');

// The language switch remembers the choice, so the app opens in that language next time.
document.addEventListener('click', e => { const a = e.target.closest('.lang-sw'); if (a) try { localStorage.setItem('qisas-lang', a.dataset.lang); } catch (x) {} });

// ---------- saved state (this device only) ----------
const KEY = 'qisas-v2';
const st = { seen: false, last: null, size: 1, theme: 'auto', gloss: true, p: {}, days: [], mins: 0 };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const saveNow = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 200); };
const prog = slug => st.p[slug] || (st.p[slug] = { max: 0, pos: 0, done: false });
const isDone = slug => !!(st.p[slug] && st.p[slug].done);
const started = slug => !!(st.p[slug] && st.p[slug].max > 0.03);
const surahDone = g => g.eps.every(e => isDone(e.slug));

function today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function markDay() { const t = today(); if (!st.days.includes(t)) { st.days.push(t); st.days = st.days.slice(-400); save(); } }
function streak() {
  const set = new Set(st.days);
  const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  let n = 0;
  for (;;) {
    const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    if (!set.has(k)) return n;
    n++; d.setDate(d.getDate() - 1);
  }
}

function minutes(n) {
  if (n <= 1) return 'دقيقة';
  if (n === 2) return 'دقيقتين';
  if (n <= 10) return AR(n) + ' دقائق';
  return AR(n) + ' دقيقة';
}
function hello() {
  const h = new Date().getHours();
  if (h < 5) return 'ليلة هادية';
  if (h < 12) return 'صباح الخير';
  if (h < 17) return 'يومك سعيد';
  return 'مساء الخير';
}
const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  wave: '<svg viewBox="0 0 24 24"><path d="M3 10h2v4H3zM7 7h2v10H7zM11 4h2v16h-2zM15 7h2v10h-2zM19 10h2v4h-2z"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 100 18 9 9 0 000-18zm1 9.6V7h-2v6.4l4.2 2.5 1-1.7z"/></svg>',
  flame: '<svg viewBox="0 0 24 24"><path d="M12.6 2.5c.4 3-1.2 4.7-2.7 6.3C8.4 10.4 7 12 7 14.6A5 5 0 0012 19.5a5 5 0 005-4.9c0-2-.9-3.4-1.8-4.6-.3 1.3-1 2.2-2 2.6.6-3.6-.2-7.1-.6-10.1z"/></svg>',
};

// ---------- theme & size ----------
function applyTheme() {
  if (st.theme === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', st.theme);
  document.querySelectorAll('#themes button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.th === st.theme)));
  if (cur) setInk(bySlug[cur]);
}
function applySize() {
  st.size = Math.max(0, Math.min(SIZES.length - 1, st.size));
  root.style.setProperty('--fs', SIZES[st.size] + 'px');
  $('smaller').disabled = st.size === 0; $('bigger').disabled = st.size === SIZES.length - 1;
  $('sizeFill').style.width = ((st.size + 1) / SIZES.length * 100) + '%';
}
function setInk(s) {
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  const ink = /^#[0-9a-f]{6}$/i.test(bg) ? inkFor(s.num, bg) : null;
  if (ink) root.style.setProperty('--ink', ink); else root.style.removeProperty('--ink');
}

// ---------- what to read next ----------
function nextUp() {
  const last = st.last && bySlug[st.last];
  if (last && !isDone(last.slug) && started(last.slug)) return { s: last, k: 'كمّل من مكانك' };
  const s = STORIES.find(x => !isDone(x.slug));
  if (!s) return null;
  return { s, k: STORIES.some(x => isDone(x.slug)) ? 'اللي بعدها في رحلتك' : 'ابدأ من هنا' };
}

function card(s) {
  const p = st.p[s.slug];
  const eps = epsOf(s);
  let badge = '';
  if (p && p.done) badge = `<span class="card-badge">${ICON.check}</span>`;
  else if (s.audio) badge = `<span class="card-badge audio">${ICON.wave}</span>`;
  else if (eps.length > 1) badge = `<span class="card-badge">${AR(s.ep)}/${AR(eps.length)}</span>`;
  const bar = p && !p.done && p.max > 0.03 ? `<span class="card-prog"><i style="width:${Math.round(p.max * 100)}%"></i></span>` : '';
  const name = eps.length > 1 ? `${s.name}<br><small style="font-size:13px;font-weight:500;opacity:.85">${epLabel(s)}</small>` : s.name;
  return `<a class="card" href="#${s.slug}"><span class="card-art">${artSVG(s.num)}${badge}<span class="card-name">${name}</span>${bar}</span><span class="card-sub">${s.sub}</span></a>`;
}
function shelf(title, desc, list) {
  if (!list.length) return '';
  return `<section class="shelf"><div class="shelf-h"><h2>${title}</h2></div>${desc ? `<p class="shelf-d">${desc}</p>` : '<p class="shelf-d"></p>'}<div class="row">${list.map(card).join('')}</div></section>`;
}
const firstOf = num => STORIES.find(x => x.num === num);

// ---------- home ----------
function renderHome() {
  $('hello').textContent = hello();
  const sk = streak();
  $('streak').className = 'streak' + (sk ? '' : ' off');
  $('streak').innerHTML = ICON.flame + (sk ? AR(sk) + (sk === 1 ? ' يوم' : sk === 2 ? ' يومين' : sk <= 10 ? ' أيام' : ' يوم') : 'ابدأ اليوم');

  const up = nextUp();
  const hero = $('hero');
  if (up) {
    const s = up.s, p = st.p[s.slug], pct = p ? Math.round(p.max * 100) : 0;
    const eps = epsOf(s);
    hero.hidden = false; hero.href = '#' + s.slug;
    hero.innerHTML = artSVG(s.num) + `<span class="hero-shade"></span><span class="hero-in">
      <span class="pill">${up.k}</span>
      <span class="hero-t">${s.name}</span>
      <span class="hero-s">${eps.length > 1 ? epLabel(s) + ' · ' : ''}${s.sub}</span>
      ${pct > 3 && !(p && p.done) ? `<span class="bar"><i style="width:${pct}%"></i></span>` : ''}
      <span class="hero-row"><span class="hero-go">${ICON.play}${pct > 3 ? 'كمّل' : 'ابدأ القصة'}</span><span class="hero-meta">${minutes(s.min)}${s.audio ? ' · تقرأها أو تسمعها' : ''}</span></span>
    </span>`;
  } else {
    hero.href = '#journey';
    hero.innerHTML = artSVG(110) + `<span class="hero-shade"></span><span class="hero-in"><span class="pill">ما شاء الله</span><span class="hero-t">خلصت المصحف كامل</span><span class="hero-s">من الناس لين الفاتحة. تقدر ترجع لأي قصة متى ما بغيت.</span></span>`;
  }

  if (typeof WAVE4 !== 'undefined') WAVE4.home($('khHome'));
  RIHLA.home($('rhHome'));
  TADABBUR.home($('tdHome'));
  LATAIF.home($('ltHome'));

  const doneS = SURAHS.filter(surahDone).length;
  const frac = doneS / SURAHS.length;
  $('journeyMini').innerHTML = `<span class="jm-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface2)" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--brand)" stroke-width="4" stroke-linecap="round" stroke-dasharray="97.4" stroke-dashoffset="${(97.4 * (1 - frac)).toFixed(1)}"/></svg><b>${AR(Math.round(frac * 100))}٪</b></span>
    <span class="jm-in"><span class="jm-t">رحلتك في المصحف</span><span class="jm-s">${doneS ? `خلصت ${AR(doneS)} من ${AR(SURAHS.length)} سورة` : `${AR(SURAHS.length)} سورة تنتظرك، من الناس لين الفاتحة`}</span></span>
    <svg class="chev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>`;

  const upSlug = up && up.s.slug;
  const ahead = STORIES.filter(s => !isDone(s.slug) && s.slug !== upSlug)
    .filter((s, i, a) => !s.pg || !a.slice(0, i).some(x => x.num === s.num) && !(up && up.s.num === s.num)).slice(0, 8);
  let html = shelf('اللي بعدها', 'بالترتيب، سورة ورا سورة', ahead);
  for (const sh of SHELVES) html += shelf(sh.t, sh.d, sh.n.map(firstOf).filter(Boolean));
  html += shelf('على السريع', 'قصص تخلصها في أقل من ٥ دقائق', STORIES.filter(s => s.min < 5));
  html += shelf('السور الطويلة', 'كل سورة موسم كامل من الحلقات', SURAHS.filter(g => g.eps.length >= 4).map(g => g.eps[0]));
  const doneList = STORIES.filter(s => isDone(s.slug));
  if (doneList.length) html += shelf('خلصتها', 'ترجع لها متى ما بغيت', doneList.slice(-10).reverse());
  $('shelves').innerHTML = html;
}

// ---------- library ----------
const FILTERS = [
  ['all', 'الكل', () => true],
  ['new', 'ما قريتها', s => !started(s.slug) && !isDone(s.slug)],
  ['going', 'بديتها', s => started(s.slug) && !isDone(s.slug)],
  ['done', 'خلصتها', s => isDone(s.slug)],
  ['short', 'قصيرة', s => s.min < 5],
  ['audio', 'مسموعة', s => s.audio],
  ['eps', 'بالحلقات', s => s.ep > 0],
];
let filter = 'all';
const normAr = t => t.replace(/[ً-ْٰ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال/, '').replace(/\sال/g, ' ').trim();
function surahCard(g) {
  const doneN = g.eps.filter(e => isDone(e.slug)).length;
  const target = g.eps.find(e => !isDone(e.slug)) || g.eps[0];
  const n = g.eps.length;
  let badge = '';
  if (doneN === n) badge = `<span class="card-badge">${ICON.check}</span>`;
  else if (target.audio) badge = `<span class="card-badge audio">${ICON.wave}</span>`;
  else if (n > 1) badge = `<span class="card-badge">${unitsLabel(g, n)}</span>`;
  const frac = n > 1 ? doneN / n : (st.p[target.slug] && st.p[target.slug].max) || 0;
  const bar = doneN < n && frac > 0.03 ? `<span class="card-prog"><i style="width:${Math.round(frac * 100)}%"></i></span>` : '';
  const sub = n > 1 ? (doneN ? `خلصت ${AR(doneN)} من ${unitsLabel(g, n)}` : `${g.eps[0].pg ? 'مع المصحف · ' : ''}${unitsLabel(g, n)} · ${minutes(g.eps.reduce((m, e) => m + e.min, 0))}`) : target.sub;
  return `<a class="card" href="#${target.slug}"><span class="card-art">${artSVG(g.num)}${badge}<span class="card-name">${g.name}</span>${bar}</span><span class="card-sub">${sub}</span></a>`;
}
function renderLibrary() {
  $('chips').innerHTML = FILTERS.map(([k, t]) => `<button class="chip" type="button" role="tab" data-f="${k}" aria-selected="${k === filter}">${t}</button>`).join('');
  const q = normAr($('q').value);
  const fn = FILTERS.find(f => f[0] === filter)[2];
  // One card per surah; a surah shows when any of its episodes passes the filter.
  const list = SURAHS.filter(g => g.eps.some(fn) && (!q || normAr(g.name).includes(q) || g.eps.some(e => normAr(e.sub).includes(q))));
  let html = '', lastJ = null;
  for (const g of list) {
    if (g.juz !== lastJ) { if (lastJ !== null) html += '</div>'; html += `<h2 class="grp">${juzLabel(g.juz)}</h2><div class="grid">`; lastJ = g.juz; }
    html += surahCard(g);
  }
  if (lastJ !== null) html += '</div>';
  $('grid').innerHTML = html;
  $('empty').hidden = list.length > 0;
  $('empty').textContent = q ? 'ما لقينا سورة بهالاسم.' : 'ما فيه قصص هنا للحين.';
}
$('chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; renderLibrary(); });
$('q').addEventListener('input', renderLibrary);

// ---------- journey ----------
const ZIG = [50, 74, 82, 66, 40, 22, 16, 32];
function renderJourney() {
  const doneS = SURAHS.filter(surahDone).length;
  const totalMin = st.mins;
  $('stats').innerHTML = `<div class="stat"><b>${AR(doneS)}</b><span>سورة خلصتها</span></div><div class="stat"><b>${AR(totalMin)}</b><span>دقيقة قراءة</span></div><div class="stat"><b>${AR(streak())}</b><span>أيام ورا بعض</span></div>`;
  const up = nextUp();
  const curNum = up ? up.s.num : null;
  const W = $('path').clientWidth || 340, STEP = 112, TOP = 56;
  // Each new juz opens a gap in the trail with its name in it.
  const GAP = 46;
  let gaps = 0;
  const pts = SURAHS.map((g, i) => { if (i && SURAHS[i - 1].juz !== g.juz) gaps++; return { x: W * ZIG[i % ZIG.length] / 100, y: TOP + GAP + i * STEP + gaps * GAP }; });
  const H = pts[pts.length - 1].y + 90;
  const d = pts.map((p, i) => i ? `C${pts[i - 1].x} ${pts[i - 1].y + STEP / 2} ${p.x} ${p.y - STEP / 2} ${p.x} ${p.y}` : `M${p.x} ${p.y}`).join(' ');
  let lastDone = -1; SURAHS.forEach((g, i) => { if (surahDone(g)) lastDone = i; });
  const dDone = lastDone > 0 ? pts.slice(0, lastDone + 1).map((p, i) => i ? `C${pts[i - 1].x} ${pts[i - 1].y + STEP / 2} ${p.x} ${p.y - STEP / 2} ${p.x} ${p.y}` : `M${p.x} ${p.y}`).join(' ') : '';
  let html = `<svg class="trail" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="height:${H}px"><path d="${d}"/>${dDone ? `<path class="done" d="${dDone}"/>` : ''}</svg>`;
  SURAHS.forEach((g, i) => {
    const done = surahDone(g), isCur = g.num === curNum, any = g.eps.some(e => started(e.slug) || isDone(e.slug));
    const target = g.eps.find(e => !isDone(e.slug)) || g.eps[0];
    const cls = done ? 'done' : isCur ? 'cur' : any ? 'going' : 'todo';
    if (!i || SURAHS[i - 1].juz !== g.juz) html += `<span class="juz-mark" style="top:${pts[i].y - 92}px">${juzLabel(g.juz)}</span>`;
    html += `<a class="node ${cls}" href="#${target.slug}" style="left:${pts[i].x - 35}px;top:${pts[i].y - 32}px" aria-label="${g.name}${done ? '، خلصتها' : ''}">
      ${isCur ? '<span class="here">انت هنا</span>' : ''}
      <span class="node-dot">${artSVG(g.num)}${done ? `<span class="node-check">${ICON.check}</span>` : ''}</span>
      <span class="node-name">${g.name}</span></a>`;
  });
  $('path').style.height = H + 'px';
  $('path').innerHTML = html;
}
addEventListener('resize', () => { if (view === 'journey') renderJourney(); });
$('reset').onclick = () => { $('resetConfirm').hidden = false; };
$('resetNo').onclick = () => { $('resetConfirm').hidden = true; };
$('resetYes').onclick = () => { st.p = {}; st.days = []; st.mins = 0; st.last = null; saveNow(); $('resetConfirm').hidden = true; renderJourney(); };

// ---------- story ----------
const cache = {};
function getText(url) {
  if (!cache[url]) cache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { delete cache[url]; throw e; });
  return cache[url];
}
let cur = null, view = null, player = null, coverH = 0;

// Reaching the last page is not the same as reading them all: say which, and point at the strip for the rest.
function pgDoneText(s, eps) {
  const read = eps.filter(e => isDone(e.slug)).length, all = unitsLabel(SURAHS.find(g => g.num === s.num), eps.length);
  $('aDone').textContent = read === eps.length ? 'خلصت سورة ' + s.name : 'وصلت لآخر سورة ' + s.name;
  $('aDoneSub').textContent = read === eps.length ? `قريت صفحاتها كلها مع المصحف، ${all}` : `خلصت ${AR(read)} من ${all}، والباقي تلقاه في شريط الصفحات فوق`;
}
let hintTimer;
async function openStory(s) {
  st.last = s.slug; save();
  const p = prog(s.slug), resumeAt = p.done ? 0 : p.pos;
  const eps = epsOf(s);
  setInk(s);
  $('coverArt').innerHTML = artSVG(s.num);
  const pg = !!s.pg, lastPg = pg && s === eps[eps.length - 1];
  $('read').classList.toggle('pg', pg);
  $('rKicker').textContent = pg ? 'سورة ' + s.name + ' · مع المصحف · ' + juzLabel(s.juz)
    : 'سورة ' + s.name + (eps.length > 1 ? ' · الحلقة ' + ORD[s.ep] + ' من ' + AR(eps.length) : '') + ' · ' + juzLabel(s.juz);
  $('rTitle').textContent = pg ? 'صفحة ' + AR(s.pg) : s.name;
  $('topTitle').textContent = pg ? s.name + ' · صفحة ' + AR(s.pg) : s.name;
  $('rSub').textContent = s.sub;
  $('rChips').innerHTML = `<span class="pill">${ICON.clock}${minutes(s.min)}</span>${pg ? `<span class="pill">${AR(s.ep)} من ${unitsLabel(SURAHS.find(g => g.num === s.num), eps.length)}</span>` : ''}${s.audio ? `<span class="pill">${ICON.wave}مسموعة</span>` : ''}<span class="pill">مسودة</span>${LATAIF.chip(s.num)}`;
  renderPgBar(s, eps);
  const body = $('rBody');
  body.classList.add('loading');
  body.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="skel" style="width:${[96, 88, 92, 70, 94, 84, 60][i]}%"></div>`).join('');
  $('rSources').innerHTML = ''; $('copied').textContent = '';
  $('after').classList.toggle('done', p.done);
  $('finishArt').innerHTML = artSVG(s.num);
  $('aDone').textContent = 'خلصت قصة ' + s.title;
  $('aDoneSub').textContent = '';
  if (pg) pgDoneText(s, eps);
  $('finishCard').hidden = pg && !lastPg;
  $('rhTake').hidden = pg && !lastPg;
  RIHLA.storyEnd($('rhTake'), pg ? eps[0] : s);
  const nx = STORIES[s.i + 1], pv = pg && s.ep > 1 ? STORIES[s.i - 1] : null;
  $('aNext').hidden = !nx; $('aFinal').hidden = !!nx;
  $('aNext').classList.toggle('turn', pg && !lastPg);
  if (nx) {
    const inSurah = pg && nx.num === s.num;
    $('aNext').href = '#' + nx.slug; $('aNextArt').innerHTML = inSurah ? `<span class="next-pg">${AR(nx.pg)}</span>` : artSVG(nx.num);
    $('aNextK').textContent = inSurah ? 'قلّب الصفحة' : 'اللي بعدها';
    $('aNextTitle').textContent = inSurah ? 'صفحة ' + AR(nx.pg) : nx.title;
    $('aNextSub').textContent = nx.sub || (nx.juz !== s.juz ? juzLabel(nx.juz) : '');
  }
  $('aPrev').hidden = !pv;
  if (pv) { $('aPrev').href = '#' + pv.slug; $('aPrev').textContent = 'ارجع لصفحة ' + AR(pv.pg); }
  // The swipe hint shows on a mushaf page until the reader turns one; it steps aside after a few seconds so it never sits on the text.
  clearTimeout(hintTimer);
  $('pgHint').hidden = !(pg && !st.turned);
  if (!$('pgHint').hidden) hintTimer = setTimeout(() => { $('pgHint').hidden = true; }, 6000);
  $('play').hidden = true;
  document.title = s.title + ' · قصص السور';
  updateDock();

  let html;
  try { html = await getText(`stories/${s.slug}.html`); }
  catch (e) {
    if (cur !== s.slug) return;
    body.classList.remove('loading');
    body.innerHTML = '<p>ما قدرنا نفتح القصة. تأكد من الاتصال وجرّب مرة ثانية.</p>';
    return;
  }
  if (cur !== s.slug) return;
  const cut = html.indexOf('<details');
  body.innerHTML = cut < 0 ? html : html.slice(0, cut);
  const ul = cut < 0 ? '' : (html.slice(cut).match(/<ul>[\s\S]*<\/ul>/) || [''])[0];
  $('rSources').innerHTML = ul;
  $('rSourcesWrap').hidden = !ul;
  // A paragraph that is just a verse becomes a centred moment of its own.
  body.querySelectorAll('p').forEach(el => {
    const v = el.querySelectorAll('.v');
    if (v.length === 1 && !el.classList.contains('end') && el.textContent.replace(v[0].textContent, '').trim().replace(/[.،:؛!؟«»"\s]/g, '') === '') el.classList.add('ayah');
  });
  applyNotes();
  decorateStory(s, body);
  body.classList.remove('loading');
  if (Date.now() - notesAt > 60000) loadNotes();
  if (resumeAt > 0.01) requestAnimationFrame(() => { const h = root; scrollTo(0, resumeAt * (h.scrollHeight - h.clientHeight)); });
  updateDock();
  if (s.audio) {
    try {
      const data = JSON.parse(await getText(`stories/${s.slug}.audio.json`));
      if (cur === s.slug) player = makePlayer(s, data, body);
    } catch (e) { /* reading still works without audio */ }
  }
}

// ---------- share cards (src/share.js) ----------
// Under every verse moment and on every picture of a story: a «بطاقة» button. The story's share button opens
// a ready series built from the story itself: its opening, its pictures and verse moments, and its closing line.
const HAS_SHARE = typeof SHARE !== 'undefined';
const storyCtx = s => ({ num: s.num, link: s.slug, label: 'من قصة سورة ' + s.name, src: 'قصة سورة ' + s.name });
function verseNear(el) {
  for (let n = el, i = 0; n && i < 4; n = n.nextElementSibling, i++) { const v = n.matches && n.matches('.v[data-a]') ? n : n.querySelector && n.querySelector('.v[data-a]'); if (v) return v.dataset.a; }
  return null;
}
const figSpec = (s, f) => { const img = f.querySelector('img'), cap = f.querySelector('figcaption'); return { k: 'image', img: img.currentSrc || img.src, cap: cap ? cap.textContent : '', a: verseNear(f.nextElementSibling), ...storyCtx(s), id: 'i' + img.getAttribute('src') }; };
const ayahSpec = (s, v) => ({ k: 'verse', a: v.dataset.a, label: 'آية', num: s.num, link: s.slug, id: 'v' + v.dataset.a });
function decorateStory(s, body) {
  if (!HAS_SHARE) return;
  // A passage of several ayat gets one card for the whole passage (the sheet lets the reader pick a part of it).
  const passageCode = vs => { const f = vs[0].dataset.a.split(':'), l = vs[vs.length - 1].dataset.a.split(':'); return f[0] === l[0] && +l[1] >= +f[1] ? [f[0], f[1], f[2], l[3], l[4]].join(':') : vs[0].dataset.a; };
  body.querySelectorAll('p.ayah').forEach(p => { const vs = [...p.querySelectorAll('.v[data-a]')]; if (vs.length) p.appendChild(SHARE.button(() => ({ ...ayahSpec(s, vs[0]), a: passageCode(vs), id: 'v' + passageCode(vs) }))); });
  body.querySelectorAll('figure.art').forEach(f => f.appendChild(SHARE.button(() => figSpec(s, f), 'on-img')));
  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'pill sh-series'; chip.textContent = 'سلسلة جاهزة للنشر';
  chip.onclick = () => SHARE.openSeries(storySeries(s, location.href.split('#')[0] + '#' + s.slug));
  $('rChips').appendChild(chip);
}
function storySeries(s, url) {
  const body = $('rBody'), C = storyCtx(s), frames = [];
  const first = body.querySelector('.v[data-a]');
  frames.push({ k: 'title', label: 'قصة سورة ' + s.name, title: s.pg ? 'سورة ' + s.name + ' · صفحة ' + AR(s.pg) : s.title, text: s.sub, a: first ? first.dataset.a : null, part: null, num: s.num, link: s.slug, src: C.src, id: 's' + s.slug + '-0' });
  const mid = [];
  body.querySelectorAll('figure.art').forEach(f => mid.push(figSpec(s, f)));
  body.querySelectorAll('p.ayah .v[data-a]').forEach(v => { if (v !== first && !mid.some(m => m.a === v.dataset.a)) mid.push({ ...ayahSpec(s, v), src: C.src }); });
  // up to three moments, spread through the story
  const pick = mid.length <= 3 ? mid : [mid[0], mid[Math.floor(mid.length / 2)], mid[mid.length - 1]];
  frames.push(...pick);
  const end = body.querySelector('p.end');
  const q = end ? end.textContent.trim() : '';
  frames.push({ k: 'end', label: 'آخر بطاقة', title: q && q.length <= 170 ? q : 'تبي القصة كاملة؟', text: 'والقصة كاملة فيها أكثر من كذا.', num: s.num, link: s.slug, src: C.src, id: 's' + s.slug + '-end' });
  return { title: 'قصة ' + s.name + ' في ' + AR(frames.length) + ' ستوريات', frames, plain: { title: s.title, text: 'قصة سورة ' + s.name + ': ' + s.sub, url } };
}
// «احفظها صور» (src/carousel.js): the story's own colours for its carousel.
if (typeof CAROUSEL !== 'undefined') CAROUSEL.init({ toast: m => toast(m), num: () => view === 'read' && cur && bySlug[cur] ? bySlug[cur].num : null });
if (HAS_SHARE) SHARE.init({
  name: n => (SURAHS.find(g => g.num === n) || {}).name || String(n),
  toast: m => toast(m),
  context: node => {
    if (view === 'read' && cur && node.closest('#rBody')) return storyCtx(bySlug[cur]);
    const h1 = $(view) && $(view).querySelector('h1');
    const t = h1 ? h1.textContent.trim().slice(0, 40) : '';
    return { link: location.hash.slice(1), label: t ? 'من «' + t + '»' : 'من قصص السور', src: t ? '«' + t + '»، قصص السور' : 'قصص السور' };
  },
});

function updateDock() {
  const s = bySlug[cur]; if (!s) return;
  const h = root, f = Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight));
  $('ringFg').style.strokeDashoffset = (97.4 * (1 - f)).toFixed(1);
  $('dockPct').textContent = AR(Math.round(f * 100)) + '٪';
  const left = Math.ceil(s.min * (1 - f));
  $('dockLeft').textContent = (s.pg ? 'صفحة ' + AR(s.pg) + ' · ' : '') + (isDone(s.slug) ? 'خلصتها' : left <= 0 ? 'وصلت للنهاية' : 'باقي ' + minutes(left));
}

let lastY = 0;
function onScroll() {
  const y = scrollY;
  if (view === 'read') {
    if (!coverH) coverH = $('cover').offsetHeight;
    if (!reduce && y < coverH) $('coverArt').style.transform = `translateY(${(y * 0.35).toFixed(1)}px)`;
    $('topbar').classList.toggle('solid', y > coverH - 70);
    updateDock();
    if (!$('rBody').classList.contains('loading')) {
      const s = bySlug[cur], p = prog(cur), h = root;
      const f = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      p.pos = f;
      if (f > p.max) { p.max = f; if (f > 0.1) markDay(); }
      if (!p.done && $('after').getBoundingClientRect().top < innerHeight * 0.72) finish(s);
      save();
    }
  } else if (view in scrollMem) scrollMem[view] = y;
  lastY = y;
}

function finish(s) {
  const p = prog(s.slug);
  if (p.done) return;
  p.done = true; p.max = 1;
  st.mins += s.min; markDay(); saveNow();
  if (s.pg) {
    renderPgBar(s, epsOf(s));
    const eps = epsOf(s);
    if (s !== eps[eps.length - 1]) { updateDock(); return; }
    pgDoneText(s, eps);
    $('after').classList.add('done');
    confetti((ART[s.num] || { p: ['#E4572E'] }).p.concat(['#ffffff']));
    updateDock(); return;
  }
  const doneN = STORIES.filter(x => isDone(x.slug)).length;
  $('aDoneSub').textContent = `أضفت ${minutes(s.min)} لرحلتك · ${AR(doneN)} من ${AR(STORIES.length)} قصة`;
  $('after').classList.add('done');
  confetti((ART[s.num] || { p: ['#E4572E'] }).p.concat(['#ffffff']));
  if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(18); } catch (e) {}
  updateDock();
}

// ---------- confetti (small, once per finished story) ----------
window.qisasConfetti = confetti;
function confetti(colors) {
  if (reduce) return;
  const c = $('confetti'), x = c.getContext('2d'), dpr = devicePixelRatio || 1;
  c.width = innerWidth * dpr; c.height = innerHeight * dpr; x.scale(dpr, dpr);
  const parts = Array.from({ length: 90 }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 80, y: innerHeight * .55, vx: (Math.random() - .5) * 9, vy: -Math.random() * 11 - 4, r: Math.random() * 4 + 3, c: colors[Math.random() * colors.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  const t0 = performance.now();
  (function frame(t) {
    const k = (t - t0) / 1600;
    x.clearRect(0, 0, innerWidth, innerHeight);
    if (k >= 1) return;
    for (const p of parts) {
      p.vy += .32; p.x += p.vx; p.y += p.vy; p.a += p.va; p.vx *= .99;
      x.save(); x.globalAlpha = 1 - k; x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore();
    }
    requestAnimationFrame(frame);
  })(t0);
}

// ---------- narration player (verses play from a real reciter, never TTS) ----------
function makePlayer(story, T, rootEl) {
  const S = T.steps, W = T.words, A = T.ayah;
  const btn = $('play');
  const wEl = [], vEl = [];
  rootEl.querySelectorAll('.w').forEach(el => { wEl[+el.dataset.w] = el; });
  rootEl.querySelectorAll('.v[data-v]').forEach(el => { vEl[+el.dataset.v] = el; });
  const narr = new Audio(), rec = new Audio();
  narr.preload = 'auto';
  let si = -1, playing = false, active = null, wi = -1, lit = null, raf = 0, userScroll = 0, pending = false, dead = false;
  const first = S.map(s => s.n ? W.findIndex(w => w[0] === s.n && w[1] >= s.from - 0.01) : -1);
  function light(el) {
    if (lit === el) return;
    if (lit) lit.classList.remove('now');
    lit = el; if (!el) return;
    el.classList.add('now');
    if (Date.now() - userScroll < 5000) return;
    const r = el.getBoundingClientRect(), h = innerHeight;
    if (r.top < h * 0.22 || r.bottom > h * 0.62) scrollTo({ top: scrollY + r.top - h * 0.38, behavior: 'smooth' });
  }
  function tick() {
    raf = requestAnimationFrame(tick);
    if (active === narr && S[si] && S[si].n) {
      const s = S[si], t = narr.currentTime;
      if (s.to != null && t >= s.to) { narr.pause(); next(); return; }
      while (wi + 1 < W.length && W[wi + 1][0] === s.n && W[wi + 1][1] <= t + 0.05) wi++;
      if (wi >= first[si] && wEl[wi]) light(wEl[wi]);
    }
  }
  async function run() {
    const s = S[si];
    if (!s) { stop(true); return; }
    if (s.n) {
      active = narr; wi = first[si] - 1;
      const src = 'audio/' + s.n;
      if (!narr.src.endsWith(src)) narr.src = src;
      if (Math.abs(narr.currentTime - s.from) > 0.3) narr.currentTime = s.from;
      await narr.play().catch(() => {});
    } else {
      active = rec; light(vEl[s.v] || null);
      rec.src = A[s.v];
      rec.play().catch(() => next());
    }
  }
  function next() { if (dead) return; si++; if (playing) run(); else pending = true; }
  narr.onended = () => { if (active === narr) next(); };
  rec.onended = () => { if (active === rec) setTimeout(next, 350); };
  rec.onerror = () => { if (active === rec) setTimeout(next, 1500); };
  function setBtn(on) { btn.classList.toggle('on', on); $('playLbl').textContent = on ? 'وقّف' : si > 0 ? 'كمّل' : 'اسمعها'; btn.setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'استمع'); }
  function stop(done) {
    playing = false;
    if (active) active.pause();
    cancelAnimationFrame(raf);
    if (done) { si = -1; active = null; light(null); setTimeout(() => $('after').scrollIntoView({ behavior: 'smooth', block: 'start' }), 300); }
    setBtn(false);
  }
  function play() {
    playing = true; setBtn(true);
    raf = requestAnimationFrame(tick);
    if (si < 0) { si = 0; run(); } else if (pending) { pending = false; run(); } else active.play().catch(() => {});
  }
  btn.onclick = () => playing ? stop(false) : play();
  const mark = () => { userScroll = Date.now(); };
  addEventListener('wheel', mark, { passive: true });
  addEventListener('touchmove', mark, { passive: true });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: story.title, artist: 'قصص السور', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      navigator.mediaSession.setActionHandler('play', play);
      navigator.mediaSession.setActionHandler('pause', () => stop(false));
    } catch (e) {}
  }
  btn.hidden = false; setBtn(false);
  return {
    dispose() {
      dead = true; stop(false); light(null);
      narr.removeAttribute('src'); rec.removeAttribute('src');
      removeEventListener('wheel', mark); removeEventListener('touchmove', mark);
      btn.hidden = true; btn.onclick = null;
    }
  };
}

// ---------- turning mushaf pages ----------
// A paged surah reads like the mushaf: swipe right for the next page and left for the one before
// (an Arabic book opens from the right), or use the page strip, the arrow keys, or the card at the end.
// A long page simply scrolls; only a clear sideways swipe turns it.
function renderPgBar(s, eps) {
  const bar = $('pgBar');
  bar.hidden = !s.pg;
  if (!s.pg) { bar.innerHTML = ''; return; }
  bar.innerHTML = `<div class="pgbar-h"><b>صفحات سورة ${s.name} في المصحف</b><span>${AR(eps[0].pg)} إلى ${AR(eps[eps.length - 1].pg)}</span></div>`
    + `<div class="pgbar-row">${eps.map(e => `<a class="pgp${e === s ? ' on' : ''}${isDone(e.slug) ? ' done' : ''}" href="#${e.slug}" data-slug="${e.slug}"${e === s ? ' aria-current="page"' : ''} aria-label="صفحة ${AR(e.pg)}${isDone(e.slug) ? '، قريتها' : ''}"><span>${AR(e.pg)}</span></a>`).join('')}</div>`;
  const on = bar.querySelector('.pgp.on');
  if (on) requestAnimationFrame(() => { const row = on.parentNode; row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2; });
}
function turnTo(target, dir) {
  if (!target) return;
  if (!st.turned) { st.turned = true; save(); }
  root.dataset.turn = dir;
  location.hash = target.slug;
}
function pageTurn(dir) {
  const s = bySlug[cur]; if (!s || !s.pg) return;
  const t = STORIES[s.i + (dir === 'next' ? 1 : -1)];
  if (t && t.num === s.num) turnTo(t, dir);
  else if (dir === 'next' && t) { $('after').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
}
$('pgBar').addEventListener('click', e => {
  const a = e.target.closest('.pgp'); if (!a) return;
  const s = bySlug[cur], t = bySlug[a.dataset.slug];
  if (!s || !t || t === s) { e.preventDefault(); return; }
  e.preventDefault(); turnTo(t, t.pg > s.pg ? 'next' : 'prev');
});
$('aNext').addEventListener('click', e => {
  const s = bySlug[cur], t = s && STORIES[s.i + 1];
  if (s && s.pg && t && t.num === s.num) { e.preventDefault(); turnTo(t, 'next'); }
});
$('aPrev').addEventListener('click', e => {
  const s = bySlug[cur], t = s && STORIES[s.i - 1];
  if (s && s.pg && t && t.num === s.num) { e.preventDefault(); turnTo(t, 'prev'); }
});
addEventListener('keydown', e => {
  if (view !== 'read' || e.altKey || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA/.test((e.target.tagName || ''))) return;
  if (e.key === 'ArrowLeft') pageTurn('next');
  else if (e.key === 'ArrowRight') pageTurn('prev');
});
{
  const rd = $('read');
  let x0 = null, y0 = 0, t0 = 0, dx = 0, horiz = null;
  const busy = () => !$('sheet').hidden || !$('gSheet').hidden || eOpen || (getSelection && !getSelection().isCollapsed);
  rd.addEventListener('touchstart', e => {
    const s = bySlug[cur];
    if (!s || !s.pg || e.touches.length !== 1 || busy() || e.target.closest('.pgbar-row')) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); dx = 0; horiz = null;
  }, { passive: true });
  rd.addEventListener('touchmove', e => {
    if (x0 == null) return;
    const mx = e.touches[0].clientX - x0, my = e.touches[0].clientY - y0;
    if (horiz == null && (Math.abs(mx) > 14 || Math.abs(my) > 14)) horiz = Math.abs(mx) > Math.abs(my) * 1.4;
    if (!horiz) return;
    const s = bySlug[cur], t = STORIES[s.i + (mx > 0 ? 1 : -1)], can = t && t.num === s.num;
    dx = mx;
    if (!reduce) $('sheetBody').style.transform = `translateX(${(can ? mx * 0.28 : mx * 0.08).toFixed(1)}px)`;
  }, { passive: true });
  const end = () => {
    if (x0 == null) return;
    const sb = $('sheetBody');
    sb.style.transition = 'transform .25s'; sb.style.transform = '';
    setTimeout(() => { sb.style.transition = ''; }, 260);
    const fast = Date.now() - t0 < 350 && Math.abs(dx) > 45;
    if (horiz && (Math.abs(dx) > 80 || fast)) pageTurn(dx > 0 ? 'next' : 'prev');
    x0 = null;
  };
  rd.addEventListener('touchend', end);
  rd.addEventListener('touchcancel', end);
}

// ---------- reading settings ----------
function openSheet(on) { $('sheet').hidden = !on; $('scrim').hidden = !on; $('dock').classList.toggle('away', on); }
$('aa').onclick = () => openSheet(true);
$('scrim').onclick = () => openSheet(false);
addEventListener('keydown', e => { if (e.key === 'Escape') { openSheet(false); closeGloss(); closeE(); } });
$('smaller').onclick = () => { st.size--; applySize(); save(); };
$('bigger').onclick = () => { st.size++; applySize(); save(); };
$('themes').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.theme = b.dataset.th; applyTheme(); save(); };
function applyGloss() {
  root.classList.toggle('noglos', !st.gloss);
  $('glossSw').setAttribute('aria-checked', String(st.gloss));
}
$('glossSw').onclick = () => { st.gloss = !st.gloss; applyGloss(); save(); };

// ---------- word meanings ----------
// A hard word in a verse is marked at build time (span.g); tapping it opens a light sheet with its meaning.
// The sheet never touches the narration, so listening carries on underneath.
let gFrom = null, gCur = null;
// English edition: an ayah (span.v with data-r, e.g. "93:3" or "2:1-2") opens the same sheet with the Arabic
// text and the whole Saheeh International meaning of the ayah(s) it quotes.
const ayahCache = {};
const ayahFile = (dir, n) => ayahCache[dir + n] || (ayahCache[dir + n] = fetch(`${dir}/${n}.json`).then(r => r.json()));
async function openAyah(el) {
  const keys = [];
  for (const part of el.dataset.r.split(',')) {
    const [n, a] = part.split(':'), [x, y] = a.split('-').map(Number);
    for (let k = x; k <= (y || x); k++) keys.push([+n, k]);
  }
  try {
    const nums = [...new Set(keys.map(k => k[0]))];
    const ar = {}, en = {};
    await Promise.all(nums.map(async n => { ar[n] = (await ayahFile('quran', n)).v; en[n] = await ayahFile('saheeh', n); }));
    gFrom = el; gCur = null;
    const name = n => (SURAHS.find(g => g.num === n) || {}).name || (window.SURAH_NAME ? SURAH_NAME[n] : n);
    $('gRef').textContent = `${name(keys[0][0])} ${el.dataset.r}`;
    $('gWord').textContent = keys.map(([n, a]) => ar[n][a - 1] + ' ﴿' + a + '﴾').join(' ');
    $('gWord').lang = 'ar'; $('gWord').dir = 'rtl';
    $('gWord').classList.add('long', 'ayah-ar');
    $('gText').textContent = keys.map(([n, a]) => en[n][a - 1]).join(' ');
    $('gSrc').textContent = 'Saheeh International'; $('gSrc').hidden = false;
    $('gEdit').hidden = true;
    const sh = $('gSheet');
    sh.style.transform = '';
    sh.hidden = false; $('gScrim').hidden = false;
    $('gClose').focus({ preventScroll: true });
  } catch (e) { /* offline and not cached yet: the ayah stays as it is */ }
}
function openGloss(el) {
  if (el.dataset.r) return openAyah(el);
  $('gWord').classList.remove('ayah-ar'); $('gWord').removeAttribute('lang'); $('gWord').removeAttribute('dir');
  if (!st.gloss) return;
  let ref, word, text, src;
  if (el.dataset.n) { // an extra explanation the editor added
    const n = NOTES.notes.find(x => x.id === el.dataset.n);
    if (!n) return;
    gCur = { note: n };
    ref = 'شرح إضافي'; word = n.quote; text = n.text; src = n.src;
  } else {
    const g = GLOSS[el.dataset.g];
    if (!g) return;
    const o = override(el.dataset.g);
    gCur = { gid: el.dataset.g, note: o };
    ref = g.r; word = g.w; text = o ? o.text : g.g; src = o ? o.src : g.s + ': «' + g.q + '»';
  }
  gFrom = el;
  if ($('gCard')) {
    $('gCard').hidden = !HAS_SHARE;
    const v = el.closest('.v[data-a]'), s = bySlug[cur];
    $('gCard').onclick = () => { closeGloss(); SHARE.open({ k: 'word', label: 'معنى كلمة', word, text, src, a: v ? v.dataset.a : null, num: s ? s.num : null, link: cur || location.hash.slice(1), id: 'g' + (el.dataset.g || el.dataset.n) }); };
  }
  $('gRef').textContent = ref + ' · مسودة';
  $('gWord').textContent = word;
  $('gWord').classList.toggle('long', word.length > 30);
  $('gText').textContent = text;
  $('gSrc').textContent = src || ''; $('gSrc').hidden = !src;
  $('gEdit').hidden = !editing();
  const sh = $('gSheet');
  sh.style.transform = '';
  sh.hidden = false; $('gScrim').hidden = false;
  $('gClose').focus({ preventScroll: true });
}
function closeGloss() {
  if ($('gSheet').hidden) return;
  $('gSheet').hidden = true; $('gScrim').hidden = true;
  if (gFrom) { gFrom.focus({ preventScroll: true }); gFrom = null; }
}
$('rBody').addEventListener('click', e => { const el = e.target.closest('.g, .v[data-r]'); if (el && getSelection().isCollapsed) openGloss(el); });
$('rBody').addEventListener('keydown', e => {
  const el = e.target.closest && e.target.closest('.g, .v[data-r]');
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openGloss(el); }
});
$('gClose').onclick = closeGloss;
$('gScrim').onclick = closeGloss;
// Swipe the sheet down to close it.
{
  const sh = $('gSheet');
  let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = dy ? `translateY(${dy}px)` : ''; }, { passive: true });
  sh.addEventListener('touchend', () => {
    sh.style.transition = '';
    if (dy > 70) closeGloss(); else sh.style.transform = '';
    y0 = null;
  });
}

// ---------- extra explanations ----------
// The editor highlights any word or phrase in a story and writes an explanation for it. It is saved on the
// server, so every reader sees it, marked like a hard word and opened in the same sheet.
// A note finds its place again by its exact text plus a little of what comes before and after it.
// A note with gid replaces the meaning of one of the built-in hard words.
const NKEY = 'qisas-notes', EKEY = 'qisas-ed';
let NOTES = { v: 0, notes: [] }, notesAt = 0;
try { const c = JSON.parse(localStorage.getItem(NKEY)); if (c && Array.isArray(c.notes)) NOTES = c; } catch (e) {}
const override = gid => NOTES.notes.find(n => n.gid === gid);
function setNotes(doc) {
  if (JSON.stringify(doc) === JSON.stringify(NOTES)) return;
  NOTES = doc;
  try { localStorage.setItem(NKEY, JSON.stringify(doc)); } catch (e) {}
  if (view === 'read' && !$('rBody').classList.contains('loading')) applyNotes();
}
async function loadNotes() {
  notesAt = Date.now();
  try {
    const r = await fetch('api/notes', { cache: 'no-store' });
    if (!r.ok) return;
    const doc = await r.json();
    if (!!doc.open !== openMode) setOpenMode(!!doc.open);
    // Right after a save the server can briefly hand back the older copy; keep the newer one.
    if (doc && Array.isArray(doc.notes) && (doc.v || 0) >= (NOTES.v || 0)) setNotes({ v: doc.v || 0, notes: doc.notes });
  } catch (e) { /* offline: the copy saved on this device stays */ }
}

function textNodes(body) {
  const nodes = []; let pos = 0;
  const tw = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) { nodes.push({ n, a: pos }); pos += n.data.length; }
  return { nodes, text: nodes.map(x => x.n.data).join('') };
}
// Where the note's text sits in the story: of all the places it appears, the one whose surroundings match best.
function locate(text, note) {
  const q = note.quote, pre = note.prefix || '', suf = note.suffix || '';
  if (!q) return -1;
  let best = -1, top = -1;
  for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) {
    let k = 0, j = 0;
    while (k < pre.length && text[i - 1 - k] === pre[pre.length - 1 - k]) k++;
    while (j < suf.length && text[i + q.length + j] === suf[j]) j++;
    if (k + j > top) { top = k + j; best = i; }
  }
  return best;
}
function wrapNote(body, a, b, id) {
  let first = true;
  for (const { n, a: s } of textNodes(body).nodes) {
    const e = s + n.data.length;
    if (e <= a || s >= b || n.parentNode === body || !n.data.trim()) continue;
    let t = n;
    if (a > s) t = t.splitText(a - s);
    if (b < e) t.splitText(b - Math.max(a, s));
    const sp = document.createElement('span');
    sp.className = 'g n'; sp.dataset.n = id;
    if (first) { sp.tabIndex = 0; sp.setAttribute('role', 'button'); first = false; }
    t.replaceWith(sp); sp.appendChild(t);
  }
}
function applyNotes() {
  const body = $('rBody');
  body.querySelectorAll('span.n').forEach(sp => sp.replaceWith(...sp.childNodes));
  body.normalize();
  for (const note of NOTES.notes) {
    if (note.slug !== cur || note.gid) continue;
    const i = locate(textNodes(body).text, note);
    if (i >= 0) wrapNote(body, i, i + note.quote.length, note.id);
  }
}

// ---------- editing (locked by a PIN that only the server knows) ----------
let tok = null;
try { tok = JSON.parse(localStorage.getItem(EKEY)); } catch (e) {}
// When the server says editing is open (no PIN for now), the tools show for everyone who can open the app.
let openMode = false;
try { openMode = localStorage.getItem('qisas-open') === '1'; } catch (e) {}
function setOpenMode(on) { openMode = on; try { localStorage.setItem('qisas-open', on ? '1' : '0'); } catch (e) {} applyEditing(); }
const editing = () => openMode || !!(tok && tok.exp > Date.now());
function applyEditing() {
  const on = editing();
  root.classList.toggle('editing', on);
  $('edPill').hidden = !on || view !== 'read';
  $('edLock').hidden = openMode;
  if (!on) $('edAdd').hidden = true;
}
function lockEditing() { tok = null; try { localStorage.removeItem(EKEY); } catch (e) {} applyEditing(); }
let toastT = 0;
function toast(msg) {
  const t = $('edToast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2800);
}
let eOpen = null;
function openE(id) {
  closeGloss(); openSheet(false);
  if (eOpen) $(eOpen).hidden = true;
  eOpen = id; $(id).hidden = false; $('eScrim').hidden = false; $('edToast').hidden = true;
  $('dock').classList.add('away'); $('edAdd').hidden = true;
}
function closeE() {
  if (!eOpen) return;
  $(eOpen).hidden = true; eOpen = null; $('eScrim').hidden = true;
  $('dock').classList.remove('away');
}
$('eScrim').onclick = () => { draft = null; closeE(); };
$('pinCancel').onclick = () => { draft = null; closeE(); };
$('edCancel').onclick = closeE;
$('edLock').onclick = () => { lockEditing(); toast('انقفل التعديل.'); };

let draft = null; // what was being written when the unlock ran out, so it isn't lost
function askPin(msg) {
  $('pinIn').value = ''; $('pinErr').textContent = '';
  $('pinD').textContent = msg || 'اكتب الرقم السري. بعدها تقدر تظلل أي كلمة أو عبارة في القصة وتضيف لها شرح.';
  openE('pinSheet');
  setTimeout(() => $('pinIn').focus(), 60);
}
$('pinSheet').onsubmit = async e => {
  e.preventDefault();
  const pin = $('pinIn').value.trim();
  if (!pin) return;
  const go = $('pinGo'); go.disabled = true; $('pinErr').textContent = '';
  try {
    const r = await fetch('api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) });
    if (r.ok) {
      const d = await r.json();
      tok = { t: d.token, exp: d.exp };
      try { localStorage.setItem(EKEY, JSON.stringify(tok)); } catch (e) {}
      applyEditing(); closeE();
      if (draft) { const d2 = draft; draft = null; openEditor(d2.d, d2.exists); }
      else toast(view === 'read' ? 'انفتح التعديل. ظلل أي كلمة أو عبارة وبيطلع لك زر «أضف شرح».' : 'انفتح التعديل. افتح أي قصة وظلل الكلمة اللي تبي تشرحها.');
    } else {
      $('pinErr').textContent = r.status === 429 ? 'محاولات كثيرة غلط. انتظر ربع ساعة وجرّب.' : r.status === 401 ? 'الرقم السري غلط.' : 'صار خطأ، جرّب بعد شوي.';
      $('pinIn').select();
    }
  } catch (err) { $('pinErr').textContent = 'تحتاج نت عشان تفتح التعديل.'; }
  go.disabled = false;
};

// Highlighting text in a story shows the «أضف شرح» button next to it.
let sel = null, selT = 0, held = null;
document.addEventListener('selectionchange', () => { clearTimeout(selT); selT = setTimeout(onSelect, 160); });
function onSelect() {
  const btn = $('edAdd'), body = $('rBody');
  sel = null;
  const s = getSelection();
  if (!editing() || view !== 'read' || eOpen || !s.rangeCount || s.isCollapsed) { btn.hidden = true; return; }
  const r = s.getRangeAt(0);
  if (!body.contains(r.commonAncestorContainer) || body.classList.contains('loading')) { btn.hidden = true; return; }
  const pre = document.createRange();
  pre.setStart(body, 0); pre.setEnd(r.startContainer, r.startOffset);
  const text = textNodes(body).text;
  let a = pre.toString().length, b = a + r.toString().length;
  while (a < b && /\s/.test(text[a])) a++;
  while (b > a && /\s/.test(text[b - 1])) b--;
  if (b <= a) { btn.hidden = true; return; }
  sel = { a, b, text };
  btn.hidden = false;
  const box = r.getBoundingClientRect(), w = btn.offsetWidth, h = btn.offsetHeight;
  let top = box.bottom + 14;
  if (top + h > innerHeight - 90) top = box.top - h - 14;
  top = Math.min(innerHeight - h - 90, Math.max(70, top));
  btn.style.top = top + 'px';
  btn.style.left = Math.min(innerWidth - w - 12, Math.max(12, box.left + box.width / 2 - w / 2)) + 'px';
}
$('edAdd').addEventListener('pointerdown', e => { held = sel; e.preventDefault(); });
$('edAdd').onclick = () => {
  const s = held || sel; held = null;
  if (!s || !editing()) return;
  const quote = s.text.slice(s.a, s.b);
  if (quote.length > 400) { toast('التظليل طويل. اختر عبارة أقصر (٤٠٠ حرف بالكثير).'); return; }
  getSelection().removeAllRanges();
  openEditor({ id: newId(), slug: cur, quote, prefix: s.text.slice(Math.max(0, s.a - 60), s.a), suffix: s.text.slice(s.b, s.b + 60) }, false);
};
function newId() {
  const a = new Uint8Array(10); crypto.getRandomValues(a);
  return ('n' + [...a].map(x => x.toString(36)).join('')).slice(0, 16);
}
const glossNoteId = gid => ('gloss' + gid.replace(/[^a-z0-9]/g, '')).slice(0, 24);
$('gEdit').onclick = () => {
  const c = gCur;
  if (!c || !editing()) return;
  if (c.gid) {
    const g = GLOSS[c.gid], o = c.note;
    openEditor({ id: o ? o.id : glossNoteId(c.gid), slug: cur, gid: c.gid, quote: g.w, text: o ? o.text : g.g, src: o ? o.src : g.s + ': «' + g.q + '»' }, !!o);
  } else openEditor({ ...c.note }, true);
};

let edCur = null;
function openEditor(d, exists) {
  edCur = { d, exists };
  $('edRef').textContent = d.gid ? 'معنى كلمة · اللي تكتبه يطلع بدل الشرح الأصلي' : exists ? 'تعديل شرح إضافي' : 'شرح إضافي جديد';
  $('edQuote').textContent = d.quote;
  $('edQuote').classList.toggle('long', d.quote.length > 30);
  $('edText').value = d.text || ''; $('edSrc').value = d.src || '';
  $('edErr').textContent = '';
  const del = $('edDel');
  del.hidden = !exists; delete del.dataset.sure;
  del.textContent = d.gid ? 'رجّع الشرح الأصلي' : 'احذف الشرح';
  openE('edSheet');
  setTimeout(() => $('edText').focus(), 60);
}
async function send(method, d, body, btn) {
  btn.disabled = true; $('edErr').textContent = '';
  try {
    const r = await fetch('api/notes/' + d.id, {
      method, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (tok ? tok.t : '') },
      body: body ? JSON.stringify(body) : undefined
    });
    if (r.status === 401) {
      if (openMode) setOpenMode(false);
      lockEditing();
      draft = { d: { ...d, ...(body || {}) }, exists: edCur.exists };
      askPin('انتهت مدة فتح التعديل. اكتب الرقم السري، وبيرجع لك اللي كتبته.');
      return null;
    }
    if (!r.ok) { $('edErr').textContent = 'ما انحفظ. جرّب مرة ثانية.'; return null; }
    return await r.json();
  } catch (e) {
    $('edErr').textContent = 'ما فيه نت. اللي كتبته باقي هنا، احفظ لما يرجع النت.';
    return null;
  } finally { btn.disabled = false; }
}
$('edSheet').onsubmit = async e => {
  e.preventDefault();
  if (!edCur) return;
  const { d } = edCur;
  const text = $('edText').value.trim(), src = $('edSrc').value.trim();
  if (!text) { $('edErr').textContent = 'اكتب الشرح أول.'; return; }
  const body = d.gid ? { slug: d.slug, gid: d.gid, quote: d.quote, text, src }
    : { slug: d.slug, quote: d.quote, prefix: d.prefix, suffix: d.suffix, text, src };
  const r = await send('PUT', d, body, $('edSave'));
  if (!r) return;
  setNotes({ v: r.v, notes: NOTES.notes.filter(n => n.id !== d.id).concat(r.note) });
  closeE();
  toast('انحفظ. كل اللي يفتحون القصة بيشوفونه.');
};
$('edDel').onclick = async () => {
  const b = $('edDel');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
  const { d } = edCur;
  const r = await send('DELETE', d, null, b);
  if (!r) return;
  setNotes({ v: r.v, notes: NOTES.notes.filter(n => n.id !== d.id) });
  closeE();
  toast(d.gid ? 'رجع الشرح الأصلي.' : 'انحذف الشرح.');
};

$('share').onclick = async () => {
  const s = bySlug[cur]; if (!s) return;
  const url = location.href.split('#')[0] + '#' + s.slug;
  if (HAS_SHARE && !$('rBody').classList.contains('loading')) { SHARE.openSeries(storySeries(s, url)); return; }
  if (navigator.share) { try { await navigator.share({ title: s.title, text: 'قصة سورة ' + s.name + ': ' + s.sub, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); $('copied').textContent = 'انتسخ الرابط، أرسله لمن تحب.'; }
  catch (e) { $('copied').textContent = url; }
};

// ---------- onboarding ----------
document.querySelectorAll('.onb-art').forEach(el => { el.innerHTML = artSVG(+el.dataset.art); });
const track = $('onbTrack');
const slideIdx = () => Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
function onbUI() {
  const i = slideIdx();
  [...$('onbDots').children].forEach((d, k) => d.classList.toggle('on', k === i));
  $('onbNext').textContent = i === 2 ? 'يلا نبدأ' : 'التالي';
  $('onbSkip').hidden = i === 2;
}
track.addEventListener('scroll', onbUI, { passive: true });
const finishOnb = () => { st.seen = true; saveNow(); location.hash = 'home'; };
$('onbNext').onclick = () => { const i = slideIdx(); if (i >= 2) finishOnb(); else track.scrollBy({ left: -track.clientWidth, behavior: reduce ? 'auto' : 'smooth' }); };
$('onbSkip').onclick = finishOnb;

// ---------- routing ----------
// Sections bring their own screens: each says which links are its own (route), is told when one is shown (show),
// and says which of its screens hide the tab bar (deep).
const SECTIONS = [
  typeof Prophets !== 'undefined' && Prophets,
  typeof Kids !== 'undefined' && { views: Kids.views, route: Kids.route, show: (v, h) => Kids.show(v, h, { toast }), deep: Kids.deep },
  { views: ['rihla'], route: h => RIHLA.owns(h) && 'rihla', show: (v, h) => { if (v === 'rihla') RIHLA.show(h, { confetti, toast }); }, deep: (v, h) => v === 'rihla' && RIHLA.deep(h) },
  { views: ['teacher'], route: h => TEACHER.owns(h) && 'teacher', show: (v, h) => { if (v === 'teacher') TEACHER.show(h, { confetti, toast }); }, deep: (v, h) => v === 'teacher' && TEACHER.deep(h) },
  { views: ['tadabbur'], route: h => TADABBUR.owns(h) && 'tadabbur', show: (v, h) => { if (v === 'tadabbur') TADABBUR.show(h, { confetti, toast }); }, deep: () => false },
  { views: ['wonders'], route: h => Wonders.handles(h) && 'wonders', show: (v, h) => { if (v === 'wonders') Wonders.show(h); }, deep: (v, h) => v === 'wonders' && !Wonders.isHome(h) },
  { views: ['lataif'], route: h => LATAIF.owns(h) && 'lataif', show: (v, h) => { if (v === 'lataif') LATAIF.show(h, { confetti, toast, storyOf: n => firstOf(n) }); }, deep: (v, h) => v === 'lataif' && h.startsWith('lataif/l/') },
  { views: ['words'], route: h => (h === 'words' || h.startsWith('words/')) && 'words', show: (v, h) => { if (v === 'words') Words.show(h); }, deep: () => false },
  { views: ['extra'], route: h => EXTRA.owns(h) && 'extra', show: (v, h) => { if (v === 'extra') EXTRA.show(h, { confetti, toast }); }, deep: (v, h) => v === 'extra' && EXTRA.deep(h) },
].filter(Boolean);
// The tab bar has one «الأقسام» tab for all of them; each section is a card on that screen.
const HUB = [
  { h: 'kids', t: 'ركن الصغار', s: 'حكايات السور للأطفال، نسمعها ونفهمها ونحفظها', art: 105 },
  { h: 'teacher', t: 'وضع المعلم', s: 'دروس جاهزة، وعرض على الشاشة، وأسئلة، وأوراق تنطبع', art: 105 },
  { h: 'tadabbur', t: 'تدبّر يومي', s: 'آية كل يوم، سنة كاملة', art: 93 },
  { h: 'prophets', t: 'قصص الأنبياء', s: 'كل نبي، من كل السور اللي حكت قصته', art: 12 },
  { h: 'wonders', t: 'عجائب القرآن', s: 'أسرار البلاغة واختيار الكلمة', art: 55 },
  { h: 'words', t: 'كلمات القرآن', s: 'الكلمة وجذرها ووين جات في المصحف', art: 96 },
  { h: 'lataif', t: 'لطائف القرآن', s: 'ليش هالكلمة بالذات؟ معاني تفتح لك الآية', art: 36 },
  ...EXTRA.hub.filter(x => !x.ulum).map(x => ({ h: x.id, t: x.t, s: x.s, art: x.art })),
];
{ const own = document.querySelector('#tabs a[data-tab="prophets"]'); if (own) own.remove(); }
// The hub in four shelves; a section a shelf doesn't name (a new one) lands on the last shelf.
const SEC_SHELVES = [
  ['للصغار', ['kids']],
  ['للمعلمين', ['teacher']],
  ['رافقك في التلاوة', ['khatma']],
  ['تدبّر وعِش مع الآية', ['tadabbur', 'asila', 'wuud', 'mawqif', 'lataif', 'wonders', 'khawatim']],
  ['اعرف ربك', ['asma']],
  ['علوم القرآن', ['ulum']],
  ['قصص وشخصيات', ['prophets', 'sira', 'people', 'animals', 'places']],
  ['موضوعات من القرآن', ['mawdui', 'akhlaq', 'akhira', 'duas', 'names']],
  ['العب وتعلّم', ['words', 'gharib']],
];
{
  const byH = Object.fromEntries(HUB.map(x => [x.h, x])), used = new Set();
  const card = (x, big) => `<a class="sec-card${big ? '' : ' small'}" href="#${x.h}"><span class="sec-art">${artSVG(x.art, 'sec-' + x.h)}</span><span class="sec-in"><span class="sec-t">${x.t}</span><span class="sec-s">${x.s}</span></span></a>`;
  const shelves = SEC_SHELVES.map(([t, hs]) => [t, hs.filter(h => byH[h]).map(h => (used.add(h), byH[h]))]);
  const rest = HUB.filter(x => !used.has(x.h)); if (rest.length) shelves[shelves.length - 1][1].push(...rest);
  $('secGrid').innerHTML = shelves.filter(([, l]) => l.length).map(([t, l]) => `<h2 class="sec-shelf">${t}</h2><div class="sec-row">${l.map((x, i) => card(x, i === 0)).join('')}</div>`).join('');
}
const VIEWS = ['start', 'home', 'library', 'journey', 'sections', 'read'].concat(...SECTIONS.map(x => x.views));
const scrollMem = { home: 0, library: 0, journey: 0, sections: 0, prophets: 0 };
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (bySlug[h]) return 'read';
  if (h === 'home' || h === 'library' || h === 'journey' || h === 'sections') return h;
  for (const x of SECTIONS) { const v = x.route(h); if (v) return v; }
  return st.seen ? 'home' : 'start';
}
let lastHash = '', wantPin = false;
function show() {
  if (location.hash === '#edit') { history.replaceState(null, '', '#' + (lastHash || 'home')); wantPin = true; }
  lastHash = location.hash.slice(1);
  const v = route();
  const h = decodeURIComponent(location.hash.slice(1));
  if (player) { player.dispose(); player = null; }
  openSheet(false); closeGloss(); closeE(); $('edAdd').hidden = true;
  for (const k of VIEWS) $(k).hidden = k !== v;
  root.dataset.view = v;
  const el = $(v); el.classList.remove('enter'); void el.offsetWidth; if (!reduce) el.classList.add('enter');
  view = v;
  cur = v === 'read' ? h : null;
  $('tabs').classList.toggle('away', v === 'read' || v === 'start' || SECTIONS.some(x => x.deep(v, h)));
  $('tabs').hidden = v === 'start';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === v));
  coverH = 0; $('topbar').classList.remove('solid'); $('coverArt').style.transform = '';
  if (v !== 'read') { root.style.removeProperty('--ink'); document.title = 'قصص السور'; }
  if (v === 'home') { renderHome(); Wonders.homeCard(); }
  if (v === 'library') renderLibrary();
  if (v === 'journey') requestAnimationFrame(renderJourney);
  if (v === 'start') onbUI();
  scrollTo(0, v in scrollMem ? scrollMem[v] : 0);
  if (v === 'read') { if (!st.seen) { st.seen = true; save(); } openStory(bySlug[h]); }
  for (const x of SECTIONS) x.show(v, h);
  RIHLA.track(h);
  { const tab = v === 'sections' || SECTIONS.some(x => x.views.includes(v)) ? 'sections' : v;
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab)); }
  if (SECTIONS.some(x => x.views.includes(v)) && !st.seen) { st.seen = true; save(); }
  applyEditing();
  if (wantPin) { wantPin = false; if (editing()) toast('التعديل مفتوح.'); else askPin(); }
}
function go() {
  const turning = root.dataset.turn;
  if (document.startViewTransition && !reduce) {
    // A second navigation before the first animation ends skips it; that is fine, not an error.
    const vt = document.startViewTransition(show);
    if (vt && vt.ready) vt.ready.catch(() => {});
    if (vt && vt.finished) vt.finished.catch(() => {}).finally(() => { delete root.dataset.turn; });
  } else {
    show();
    if (turning && !reduce) { const el = $('read'); el.classList.remove('enter'); el.classList.add('turn-' + turning); setTimeout(() => el.classList.remove('turn-' + turning), 500); }
    delete root.dataset.turn;
  }
}
addEventListener('hashchange', go);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('pagehide', saveNow);
addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); else applyEditing(); });

// ---------- install ----------
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let deferred = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferred = e;
  const el = $('install');
  el.innerHTML = '<button type="button" class="link" id="doInstall">ثبّت التطبيق على جوالك</button> ويشتغل حتى بدون نت.';
  el.hidden = false;
  $('doInstall').onclick = () => { el.hidden = true; deferred.prompt(); deferred = null; };
});
if (!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent)) {
  const el = $('install');
  el.textContent = 'تقدر تثبّته على جوالك: من زر المشاركة اختر «إضافة إلى الشاشة الرئيسية».';
  el.hidden = false;
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

Words.init({ confetti });
applySize();
applyTheme();
applyGloss();
applyEditing();
loadNotes();
show();
})();
