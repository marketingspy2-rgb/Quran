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
  const name = eps.length > 1 ? `${s.name}<br><small style="font-size:13px;font-weight:500;opacity:.85">الحلقة ${ORD[s.ep]}</small>` : s.name;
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
      <span class="hero-s">${eps.length > 1 ? 'الحلقة ' + ORD[s.ep] + ' · ' : ''}${s.sub}</span>
      ${pct > 3 && !(p && p.done) ? `<span class="bar"><i style="width:${pct}%"></i></span>` : ''}
      <span class="hero-row"><span class="hero-go">${ICON.play}${pct > 3 ? 'كمّل' : 'ابدأ القصة'}</span><span class="hero-meta">${minutes(s.min)}${s.audio ? ' · تقرأها أو تسمعها' : ''}</span></span>
    </span>`;
  } else {
    hero.href = '#journey';
    hero.innerHTML = artSVG(110) + `<span class="hero-shade"></span><span class="hero-in"><span class="pill">ما شاء الله</span><span class="hero-t">خلصت المصحف كامل</span><span class="hero-s">من الناس لين الفاتحة. تقدر ترجع لأي قصة متى ما بغيت.</span></span>`;
  }

  const doneS = SURAHS.filter(surahDone).length;
  const frac = doneS / SURAHS.length;
  $('journeyMini').innerHTML = `<span class="jm-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface2)" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--brand)" stroke-width="4" stroke-linecap="round" stroke-dasharray="97.4" stroke-dashoffset="${(97.4 * (1 - frac)).toFixed(1)}"/></svg><b>${AR(Math.round(frac * 100))}٪</b></span>
    <span class="jm-in"><span class="jm-t">رحلتك في المصحف</span><span class="jm-s">${doneS ? `خلصت ${AR(doneS)} من ${AR(SURAHS.length)} سورة` : `${AR(SURAHS.length)} سورة تنتظرك، من الناس لين الفاتحة`}</span></span>
    <svg class="chev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>`;

  const upSlug = up && up.s.slug;
  const ahead = STORIES.filter(s => !isDone(s.slug) && s.slug !== upSlug).slice(0, 8);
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
  else if (n > 1) badge = `<span class="card-badge">${AR(n)} حلقات</span>`;
  const frac = n > 1 ? doneN / n : (st.p[target.slug] && st.p[target.slug].max) || 0;
  const bar = doneN < n && frac > 0.03 ? `<span class="card-prog"><i style="width:${Math.round(frac * 100)}%"></i></span>` : '';
  const sub = n > 1 ? (doneN ? `خلصت ${AR(doneN)} من ${AR(n)} حلقات` : `${AR(n)} حلقات · ${minutes(g.eps.reduce((m, e) => m + e.min, 0))}`) : target.sub;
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

async function openStory(s) {
  st.last = s.slug; save();
  const p = prog(s.slug), resumeAt = p.done ? 0 : p.pos;
  const eps = epsOf(s);
  setInk(s);
  $('coverArt').innerHTML = artSVG(s.num);
  $('rKicker').textContent = 'سورة ' + s.name + (eps.length > 1 ? ' · الحلقة ' + ORD[s.ep] + ' من ' + AR(eps.length) : '') + ' · ' + juzLabel(s.juz);
  $('rTitle').textContent = s.name;
  $('topTitle').textContent = s.name;
  $('rSub').textContent = s.sub;
  $('rChips').innerHTML = `<span class="pill">${ICON.clock}${minutes(s.min)}</span>${s.audio ? `<span class="pill">${ICON.wave}مسموعة</span>` : ''}<span class="pill">مسودة</span>`;
  const body = $('rBody');
  body.classList.add('loading');
  body.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="skel" style="width:${[96, 88, 92, 70, 94, 84, 60][i]}%"></div>`).join('');
  $('rSources').innerHTML = ''; $('copied').textContent = '';
  $('after').classList.toggle('done', p.done);
  $('finishArt').innerHTML = artSVG(s.num);
  $('aDone').textContent = 'خلصت قصة ' + s.title;
  $('aDoneSub').textContent = '';
  const nx = STORIES[s.i + 1];
  $('aNext').hidden = !nx; $('aFinal').hidden = !!nx;
  if (nx) { $('aNext').href = '#' + nx.slug; $('aNextArt').innerHTML = artSVG(nx.num); $('aNextTitle').textContent = nx.title; $('aNextSub').textContent = nx.sub || (nx.juz !== s.juz ? juzLabel(nx.juz) : ''); }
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
  body.classList.remove('loading');
  if (resumeAt > 0.01) requestAnimationFrame(() => { const h = root; scrollTo(0, resumeAt * (h.scrollHeight - h.clientHeight)); });
  updateDock();
  if (s.audio) {
    try {
      const data = JSON.parse(await getText(`stories/${s.slug}.audio.json`));
      if (cur === s.slug) player = makePlayer(s, data, body);
    } catch (e) { /* reading still works without audio */ }
  }
}

function updateDock() {
  const s = bySlug[cur]; if (!s) return;
  const h = root, f = Math.min(1, h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight));
  $('ringFg').style.strokeDashoffset = (97.4 * (1 - f)).toFixed(1);
  $('dockPct').textContent = AR(Math.round(f * 100)) + '٪';
  const left = Math.ceil(s.min * (1 - f));
  $('dockLeft').textContent = isDone(s.slug) ? 'خلصتها' : left <= 0 ? 'وصلت للنهاية' : 'باقي ' + minutes(left);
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
  const doneN = STORIES.filter(x => isDone(x.slug)).length;
  $('aDoneSub').textContent = `أضفت ${minutes(s.min)} لرحلتك · ${AR(doneN)} من ${AR(STORIES.length)} قصة`;
  $('after').classList.add('done');
  confetti((ART[s.num] || { p: ['#E4572E'] }).p.concat(['#ffffff']));
  if (navigator.vibrate) try { navigator.vibrate(18); } catch (e) {}
  updateDock();
}

// ---------- confetti (small, once per finished story) ----------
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

// ---------- reading settings ----------
function openSheet(on) { $('sheet').hidden = !on; $('scrim').hidden = !on; $('dock').classList.toggle('away', on); }
$('aa').onclick = () => openSheet(true);
$('scrim').onclick = () => openSheet(false);
addEventListener('keydown', e => { if (e.key === 'Escape') { openSheet(false); closeGloss(); } });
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
let gFrom = null;
function openGloss(el) {
  const g = GLOSS[el.dataset.g];
  if (!g || !st.gloss) return;
  gFrom = el;
  $('gRef').textContent = g.r + ' · مسودة';
  $('gWord').textContent = g.w;
  $('gText').textContent = g.g;
  $('gSrc').textContent = g.s + ': «' + g.q + '»';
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
$('rBody').addEventListener('click', e => { const el = e.target.closest('.g'); if (el) openGloss(el); });
$('rBody').addEventListener('keydown', e => {
  const el = e.target.closest && e.target.closest('.g');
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

$('share').onclick = async () => {
  const s = bySlug[cur]; if (!s) return;
  const url = location.href.split('#')[0] + '#' + s.slug;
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
const VIEWS = ['start', 'home', 'library', 'journey', 'read'];
const scrollMem = { home: 0, library: 0, journey: 0 };
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (bySlug[h]) return 'read';
  if (h === 'home' || h === 'library' || h === 'journey') return h;
  return st.seen ? 'home' : 'start';
}
function show() {
  const v = route();
  const h = decodeURIComponent(location.hash.slice(1));
  if (player) { player.dispose(); player = null; }
  openSheet(false); closeGloss();
  for (const k of VIEWS) $(k).hidden = k !== v;
  const el = $(v); el.classList.remove('enter'); void el.offsetWidth; if (!reduce) el.classList.add('enter');
  view = v;
  cur = v === 'read' ? h : null;
  $('tabs').classList.toggle('away', v === 'read' || v === 'start');
  $('tabs').hidden = v === 'start';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === v));
  coverH = 0; $('topbar').classList.remove('solid'); $('coverArt').style.transform = '';
  if (v !== 'read') { root.style.removeProperty('--ink'); document.title = 'قصص السور'; }
  if (v === 'home') renderHome();
  if (v === 'library') renderLibrary();
  if (v === 'journey') requestAnimationFrame(renderJourney);
  if (v === 'start') onbUI();
  scrollTo(0, v in scrollMem ? scrollMem[v] : 0);
  if (v === 'read') { if (!st.seen) { st.seen = true; save(); } openStory(bySlug[h]); }
}
function go() {
  if (document.startViewTransition && !reduce) document.startViewTransition(show); else show();
}
addEventListener('hashchange', go);
addEventListener('scroll', onScroll, { passive: true });
addEventListener('pagehide', saveNow);
addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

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

applySize();
applyTheme();
applyGloss();
show();
})();
