(() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const bySlug = Object.fromEntries(STORIES.map((s, i) => [s.slug, { ...s, i }]));
const SIZES = [18, 20, 22, 24];

// ---------- saved state (this device only) ----------
const KEY = 'qisas-v1';
const st = { seen: false, last: null, size: 1, p: {} };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }, 150); };
const prog = slug => st.p[slug] || (st.p[slug] = { max: 0, pos: 0, done: false });
const isDone = slug => !!(st.p[slug] && st.p[slug].done);

function applySize() {
  st.size = Math.max(0, Math.min(SIZES.length - 1, st.size));
  document.documentElement.style.setProperty('--fs', SIZES[st.size] + 'px');
  $('smaller').disabled = st.size === 0; $('bigger').disabled = st.size === SIZES.length - 1;
}

function minutes(n) {
  if (n <= 2) return 'دقيقتين تقريبًا';
  if (n <= 10) return AR(n) + ' دقائق تقريبًا';
  return AR(n) + ' دقيقة تقريبًا';
}

// ---------- home ----------
function nextUp() {
  const last = st.last && bySlug[st.last];
  if (last && !isDone(last.slug) && prog(last.slug).max > 0.02) return { s: last, kicker: 'كمّل من مكانك' };
  const s = STORIES.find(x => !isDone(x.slug));
  if (!s) return null;
  const any = STORIES.some(x => isDone(x.slug));
  return { s, kicker: any ? 'اللي بعدها' : 'ابدأ من هنا' };
}

function stateLine(s) {
  const p = st.p[s.slug];
  if (p && p.done) return 'خلصتها';
  if (p && p.max > 0.02) return 'وقفت عند ' + AR(Math.round(p.max * 100)) + '٪';
  return minutes(s.min) + (s.audio ? '، تقرأها أو تسمعها' : '');
}

function renderHome() {
  const done = STORIES.filter(s => isDone(s.slug)).length;
  $('homeCount').textContent = done ? `خلصت ${AR(done)} من ${AR(STORIES.length)} قصة` : 'القصص';
  const up = nextUp();
  const hero = $('hero');
  if (up) {
    hero.hidden = false;
    hero.href = '#' + up.s.slug;
    $('heroKicker').textContent = up.kicker;
    $('heroTitle').textContent = up.s.title;
    $('heroSub').textContent = up.s.sub;
    $('heroState').textContent = stateLine(up.s);
  } else hero.hidden = true;
  const cur = up && up.s.slug;
  $('list').innerHTML = STORIES.map(s => {
    const p = st.p[s.slug];
    const cls = p && p.done ? 'done' : s.slug === cur ? 'cur' : '';
    const tag = p && p.done ? 'خلصتها' : p && p.max > 0.02 ? AR(Math.round(p.max * 100)) + '٪' : s.audio ? 'تُسمع' : '';
    return `<li class="${cls}"><a href="#${s.slug}"><span class="n">${s.title}</span>${tag ? `<span class="st">${tag}</span>` : ''}</a></li>`;
  }).join('');
}

// ---------- story ----------
const cache = {};
async function getText(url) {
  if (!cache[url]) cache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { delete cache[url]; throw e; });
  return cache[url];
}

let cur = null;      // slug on screen
let player = null;

async function openStory(s) {
  st.last = s.slug; save();
  const p = prog(s.slug), resumeAt = p.done ? 0 : p.pos;
  $('rTitle').textContent = s.title;
  $('rSub').textContent = s.sub;
  $('rMeta').innerHTML = 'مسودة، لسه ما راجعها مختص شرعي · ' + minutes(s.min) +
    (s.audio ? '<span class="hint">تقدر تسمعها: اضغط زر التشغيل تحت، والكلام يمشي قدامك.</span>' : '');
  const body = $('rBody');
  body.innerHTML = ''; body.classList.add('loading');
  $('rSources').innerHTML = '';
  $('copied').textContent = '';
  $('aDone').textContent = 'وهنا تخلص قصة ' + s.title + '.';
  const nx = STORIES[s.i + 1];
  $('aNext').hidden = !nx; $('aFinal').hidden = !!nx;
  if (nx) { $('aNext').href = '#' + nx.slug; $('aNextTitle').textContent = nx.title; $('aNextSub').textContent = nx.sub; }
  $('play').hidden = true;
  document.title = s.title + ' · قصص السور';

  let html;
  try { html = await getText(`stories/${s.slug}.html`); }
  catch (e) {
    if (cur !== s.slug) return;
    body.classList.remove('loading');
    body.innerHTML = '<p class="soft">ما قدرنا نفتح القصة. تأكد من الاتصال وجرّب مرة ثانية.</p>';
    return;
  }
  if (cur !== s.slug) return;
  const cut = html.indexOf('<details');
  body.innerHTML = cut < 0 ? html : html.slice(0, cut);
  $('rSources').innerHTML = cut < 0 ? '' : html.slice(cut);
  body.classList.remove('loading');

  if (resumeAt > 0.01) {
    requestAnimationFrame(() => { const h = document.documentElement; scrollTo(0, resumeAt * (h.scrollHeight - h.clientHeight)); });
  }
  if (s.audio) {
    try {
      const data = JSON.parse(await getText(`stories/${s.slug}.audio.json`));
      if (cur === s.slug) player = makePlayer(s, data, body);
    } catch (e) { /* reading still works without audio */ }
  }
}

function track() {
  if (!cur) return;
  const h = document.documentElement;
  const f = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
  $('bar').style.width = (f * 100) + '%';
  if ($('rBody').classList.contains('loading')) return;
  const p = prog(cur);
  p.pos = f; p.max = Math.max(p.max, f);
  if (!p.done && $('after').getBoundingClientRect().top < innerHeight * 0.7) p.done = true;
  save();
}

// ---------- narration player (verses play from a real reciter, never TTS) ----------
function makePlayer(story, T, root) {
  const S = T.steps, W = T.words, R = T.refs, A = T.ayah;
  const btn = $('play');
  const wEl = [], vEl = [];
  root.querySelectorAll('.w').forEach(el => { wEl[+el.dataset.w] = el; });
  root.querySelectorAll('.v[data-v]').forEach(el => { vEl[+el.dataset.v] = el; });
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
    if (r.top < h * 0.2 || r.bottom > h * 0.62) scrollTo({ top: scrollY + r.top - h * 0.38, behavior: 'smooth' });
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
  function setBtn(on) { btn.classList.toggle('on', on); btn.setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'استمع'); }
  function stop(done) {
    playing = false; setBtn(false);
    if (active) active.pause();
    cancelAnimationFrame(raf);
    if (done) {
      si = -1; active = null; light(null);
      const p = prog(story.slug); p.done = true; save();
      setTimeout(() => $('after').scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
    }
  }
  function play() {
    playing = true; setBtn(true);
    raf = requestAnimationFrame(tick);
    if (si < 0) { si = 0; run(); } else if (pending) { pending = false; run(); } else active.play().catch(() => {});
  }
  btn.onclick = () => playing ? stop(false) : play();
  const onScroll = () => { userScroll = Date.now(); };
  addEventListener('wheel', onScroll, { passive: true });
  addEventListener('touchmove', onScroll, { passive: true });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: story.title, artist: 'قصص السور', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      navigator.mediaSession.setActionHandler('play', play);
      navigator.mediaSession.setActionHandler('pause', () => stop(false));
    } catch (e) {}
  }
  btn.hidden = false;
  return {
    dispose() {
      dead = true; stop(false); light(null);
      narr.removeAttribute('src'); rec.removeAttribute('src');
      removeEventListener('wheel', onScroll); removeEventListener('touchmove', onScroll);
      btn.hidden = true; btn.onclick = null;
    }
  };
}

// ---------- routing ----------
const views = { start: $('start'), home: $('home'), read: $('read') };
function show() {
  const h = decodeURIComponent(location.hash.slice(1));
  const story = bySlug[h];
  const v = story ? 'read' : h === 'home' ? 'home' : st.seen ? 'home' : 'start';
  if (player) { player.dispose(); player = null; }
  for (const k in views) views[k].hidden = k !== v;
  document.body.classList.toggle('in-story', v === 'read');
  cur = story ? story.slug : null;
  scrollTo(0, 0);
  if (v === 'home') { renderHome(); document.title = 'قصص السور'; }
  if (v === 'start') document.title = 'قصص السور';
  if (story) { if (!st.seen) { st.seen = true; save(); } openStory(story); }
}

$('begin').onclick = () => { st.seen = true; save(); location.hash = 'home'; };
$('smaller').onclick = () => { st.size--; applySize(); save(); };
$('bigger').onclick = () => { st.size++; applySize(); save(); };
$('share').onclick = async () => {
  const s = bySlug[cur]; if (!s) return;
  const url = location.href.split('#')[0] + '#' + s.slug;
  if (navigator.share) { try { await navigator.share({ title: s.title, text: 'قصة سورة ' + s.name + ': ' + s.sub, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); $('copied').textContent = 'انتسخ الرابط.'; }
  catch (e) { $('copied').textContent = url; }
};
addEventListener('hashchange', show);
addEventListener('scroll', track, { passive: true });
addEventListener('pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} });

// ---------- install ----------
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
let deferred = null;
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferred = e;
  const el = $('install');
  el.innerHTML = '<button type="button" class="link" id="doInstall">ثبّت التطبيق على جوالك</button>، ويشتغل حتى بدون نت.';
  el.hidden = false;
  $('doInstall').onclick = async () => { el.hidden = true; deferred.prompt(); deferred = null; };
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
show();
})();
