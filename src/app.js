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
// «مع المصحف» (src/mushaf.js): every mushaf page is a story of its own (pg, m), read in mushaf order, page 1 to 604.
// Its pages are grouped by juz, and turning a page carries on across surahs.
const MS = typeof MUSHAF_UI !== 'undefined' ? MUSHAF_UI : null;
const PAGES = MS ? MUSHAF : [];
PAGES.forEach((s, i) => { s.i = i; bySlug[s.slug] = s; });
const seqOf = s => s.m ? PAGES : STORIES;
const turnable = (s, t) => !!t && (s.m ? !!t.m : t.num === s.num);
const epsOf = s => s.m ? MS.juzOf(s) : SURAHS.find(g => g.num === s.num).eps;
// A surah told page by page with the mushaf: each entry is one Madinah mushaf page.
const epLabel = s => s.pg ? 'صفحة ' + AR(s.pg) : 'الحلقة ' + ORD[s.ep];
const unitsLabel = (g, n) => (g.eps[0].pg ? (n <= 10 ? AR(n) + ' صفحات' : AR(n) + ' صفحة') : AR(n) + ' حلقات');

// «جرّب مرة ثانية» buttons (data-reload) reload the page: no inline onclick, so the page's script policy can forbid them.
document.addEventListener('click', e => { if (e.target.closest('[data-reload]')) location.reload(); });

// The language switch remembers the choice, so the app opens in that language next time.
// It also keeps the reader where they are: the same story or screen opens in the other language.
document.addEventListener('click', e => {
  const a = e.target.closest('.lang-sw'); if (!a) return;
  try { localStorage.setItem('qisas-lang', a.dataset.lang); } catch (x) {}
  if (location.hash && !/^#edit/.test(location.hash)) a.href = a.getAttribute('href').split('#')[0] + location.hash;
});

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
// Before this visit: had this device opened the app at all (for the anonymous count, see src/count.js)?
const knownDevice = !!st.seen || Object.keys(st.p).length > 0;
// The page can already be showing a story when this script arrives: its cover and first lines are in the page itself
// (BOOT, see worker/page.js and the scripts in index.html). bootStory is that story's slug until the first screen is drawn.
let bootStory = root.dataset.boot === 'story' && typeof BOOT !== 'undefined' && BOOT ? BOOT.slug : null;

// A story's own address: the link that gets shared. It opens the app on that story, and when it is sent (WhatsApp and
// the like) it shows the story's own picture and title, which an address ending in #story can never do.
const storyUrl = slug => location.origin + location.pathname.replace(/[^/]*$/, '') + 's/' + slug;
window.qisasStoryUrl = storyUrl;
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  // inside some apps' own browsers the clipboard only answers the old way
  try {
    const ta = document.createElement('textarea');
    ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch (e) { return false; }
}
// The anonymous count (src/count.js): never while the editor is working on the texts.
const count = (ev, k) => { if (typeof COUNT !== 'undefined' && !root.classList.contains('editing')) COUNT.ev(ev, k); };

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
  back: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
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
if (MS) MS.init({ isDone, last: () => st.mlast, storyOf: firstOf, toast: m => toast(m) });

// ---------- the first seven days ----------
// A new reader doesn't get every section at once: one small step a day, from short surahs to a prophet, a name of
// Allah, a du'a, and a day of tadabbur. A step is done when its page is opened. «مو الحين» hides the path for good.
const PATH = [
  ['#an-nas', 'سورة الناس', 'أول قصة، ٦ دقائق'],
  ['#al-falaq', 'سورة الفلق', 'أختها، وقصة الصبح'],
  ['#al-ikhlas', 'سورة الإخلاص', 'أربع آيات، وسؤال كبير'],
  ['#p/yunus/1', 'قصة يونس', 'الفصل الأول من قصص الأنبياء'],
  ['#asma/e/a-alrahman', 'الرحمن الرحيم', 'اسم من أسماء الله الحسنى'],
  ['#duas/e/ihdina-assirat', 'اهدنا الصراط المستقيم', 'دعاء تقوله كل يوم'],
  ['#tadabbur/d/1', 'تدبّر اليوم', 'آية، وعمل صغير تسويه'],
];
// Steps that lead to a section or story the admin closed are left out.
for (let i = PATH.length - 1; i >= 0; i--) if (PLATFORM.blocked(PATH[i][0])) PATH.splice(i, 1);
const pathDone = () => PATH.filter(([u]) => st.path && st.path[u]).length;
function trackPath(h) {
  const u = '#' + h;
  if (!PATH.some(([x]) => x === u) || (st.path && st.path[u])) return;
  (st.path ||= {})[u] = today(); save();
}
function pathCard() {
  if (st.pathOff) return '';
  const n = pathDone();
  // someone who already reads here regularly doesn't need the tour
  if (!n && STORIES.filter(x => isDone(x.slug)).length >= 3) return '';
  if (n === PATH.length) return '';
  const next = PATH.findIndex(([u]) => !(st.path && st.path[u]));
  return `<section class="path7"><div class="path7-h"><div><h2>أول ٧ أيام معنا</h2><p>خطوة صغيرة كل يوم، وتتعرف على التطبيق كله على راحتك.</p></div><button class="link" type="button" id="pathOff">مو الحين</button></div>
    <ol class="path7-l">${PATH.map(([u, t, d], i) => `<li class="${st.path && st.path[u] ? 'done' : i === next ? 'now' : ''}"><a href="${u}"><span class="path7-n">${st.path && st.path[u] ? ICON.check : AR(i + 1)}</span><span><b>${t}</b><small>${d}</small></span></a></li>`).join('')}</ol></section>`;
}

// ---------- home ----------
// The big picture at the top of a screen is what the reader sees first: load it now, ahead of the rest.
const eager = el => { const i = el && el.querySelector('img.art'); if (i) { i.loading = 'eager'; i.fetchPriority = 'high'; } };
function renderHome() {
  if (MS) MS.door($('msHome'), 'home');
  // no greeting above the title: the screen opens on the story (the line stays empty, and hidden)
  // the ways onward each carry a picture from the place they open
  // (another language lives one folder down, /en/, and the pictures stay at the top)
  const top = /^\/[a-z]{2}\//.test(location.pathname) ? '../' : '';
  [['#library', 'covers/18.webp'], ['#sections', 'covers/12.webp'], ['#kids', 'pictures/k-001-al-fatiha.webp']].forEach(([h, src]) => {
    const a = document.querySelector(`.home-more a[href="${h}"]`);
    if (a && !a.querySelector('.hm-th')) a.insertAdjacentHTML('afterbegin', `<img class="hm-th" src="${top + src}" alt="" width="56" height="56" loading="lazy" decoding="async">`);
  });
  PLATFORM.banner($('siteBanner'));
  const sk = streak();
  if (typeof NUJOOM !== 'undefined' && NUJOOM.pill($('streak'))) {} else {
  $('streak').className = 'streak' + (sk ? '' : ' off');
  $('streak').innerHTML = ICON.flame + (sk ? AR(sk) + (sk === 1 ? ' يوم' : sk === 2 ? ' يومين' : sk <= 10 ? ' أيام' : ' يوم') : '');
  $('streak').setAttribute('aria-label', sk ? 'رحلتي، ' + AR(sk) + ' أيام ورا بعض' : 'رحلتي');
  }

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
  eager(hero);

  // A first-time visitor gets one start (the story above) and the doors at the bottom. The rest of home (what do you
  // need today, today's ayah, the seven-day path) shows once a first story is finished, a second day is read, or a
  // second step of the path is opened (the first one is the story a first visit lands on).
  const fresh = !STORIES.some(x => isDone(x.slug)) && st.days.length < 2 && !Object.keys(TADABBUR._state.done || {}).length && pathDone() < 2;
  if (fresh) {
    $('rhHome').innerHTML = ''; $('rhNeed').innerHTML = ''; $('shelves').innerHTML = '';
    $('khHome').hidden = true; $('tdHome').hidden = true;
    return;
  }
  // Home keeps five things: where you are (hero), what you need today, today's ayah, what's next, and the doors to more.
  if (typeof WAVE4 !== 'undefined') WAVE4.home($('khHome'));
  RIHLA.home($('rhHome'), $('rhNeed'));
  TADABBUR.home($('tdHome'));

  const upSlug = up && up.s.slug;
  const ahead = STORIES.filter(s => !isDone(s.slug) && s.slug !== upSlug)
    .filter((s, i, a) => !s.pg || !a.slice(0, i).some(x => x.num === s.num) && !(up && up.s.num === s.num)).slice(0, 8);
  // The topic shelves (الأنبياء، يوم القيامة…) live in the library as topics now, so home stays short.
  // A new reader gets the seven-day path; everyone else gets what's next in the mushaf.
  const path = pathCard();
  $('shelves').innerHTML = path || shelf('اللي بعدها', 'بالترتيب، سورة ورا سورة', ahead);
  const off = $('pathOff'); if (off) off.onclick = () => { st.pathOff = true; saveNow(); renderHome(); };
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
let filter = 'all', topic = '', libAll = false;
// Topics: the old home shelves (الأنبياء، يوم القيامة…), now one tap away in the library.
const TOPICS = SHELVES.map((sh, i) => ['t' + i, sh.t, s => sh.n.includes(s.num)]);
const normAr = t => t.replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ؤئ]/g, 'ء').replace(/^ال/, '').replace(/\sال/g, ' ').trim();

// ---------- search that forgives ----------
// A typo (يوسوف), a missing hamza, a ta marbuta, or a Latin spelling (Yusuf, Yousef) still finds it.
// fold: plain letters; skel: the word's skeleton without long vowels, so يوسوف and يوسف meet, and Yousef and Yusuf too.
const fold = t => normAr(String(t || '').toLowerCase()).replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const skel = t => fold(t).split(' ').filter(Boolean).map(w => /[a-z]/.test(w)
  ? w.replace(/^(al|an|ar|as|at|ad|ash|az|adh)(?=[a-z]{3})/, '').replace(/(?!^)[aeiouyw]/g, '').replace(/(.)\1+/g, '$1')
  : w[0] + w.slice(1).replace(/[اوي]/g, '').replace(/(.)\1+/g, '$1')).join(' ');
const lev1 = (a, b) => { // edit distance at most one
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
  return d + (a.length - i) + (b.length - j) <= 1;
};
const query = t => { const f = fold(t); return { f, k: skel(t), w: f.split(' ').filter(w => w.length > 1) }; };
const hay = t => ({ f: fold(t), k: skel(t) });
function match(q, h) {
  if (!q.f) return 1;
  if (h.f.includes(q.f)) return 3;
  if (q.k.replace(/ /g, '').length >= 3 && h.k.includes(q.k)) return 2;
  // every word of a longer search is there, in any order
  if (q.w.length > 1 && q.w.every(w => h.f.includes(w))) return 2;
  if (q.f.length >= 4 && !q.f.includes(' ') && h.f.split(' ').some(w => lev1(w, q.f) || lev1(w.replace(/^ال/, ''), q.f))) return 1;
  return 0;
}
// «سورة الضحى», «قصة يوسف», «قصص اطفال», "surah duha": the word in front is dropped, and the rest is searched too.
const LEAD = ['سوره', 'قصه', 'قصص', 'surah', 'sura', 'surat', 'story', 'stories', 'of', 'the'];
const bare = raw => { const w = fold(raw).split(' '); let i = 0; while (i < w.length - 1 && LEAD.includes(w[i])) i++; return i ? query(w.slice(i).join(' ')) : null; };
// The names people know a surah by besides its title (تبارك for الملك, عمّ for النبأ, براءة for التوبة), in Arabic and in
// Latin letters. Only for finding it: the app never shows them. EP_ALSO: a famous passage, and the episode that tells it.
const ALSO = { 1: 'الحمد أم الكتاب أم القرآن السبع المثاني', 9: 'براءة baraah', 17: 'بني إسرائيل سبحان bani israil', 20: 'طاها taha', 32: 'الم السجدة', 35: 'الملائكة', 36: 'ياسين yasin yaseen', 38: 'صاد saad', 40: 'المؤمن mumin', 41: 'حم السجدة', 45: 'الشريعة', 47: 'القتال', 50: 'قاف', 58: 'قد سمع', 67: 'تبارك tabarak', 68: 'نون والقلم', 76: 'الدهر هل أتى dahr', 78: 'عم يتساءلون عمّ amma', 94: 'ألم نشرح الانشراح inshirah', 96: 'اقرأ iqra', 97: 'إنا أنزلناه', 98: 'لم يكن', 99: 'إذا زلزلت الزلزال', 102: 'ألهاكم', 107: 'أرأيت', 109: 'قل يا أيها الكافرون', 110: 'إذا جاء نصر الله', 111: 'تبت اللهب lahab', 112: 'قل هو الله أحد الصمد', 113: 'قل أعوذ برب الفلق المعوذتين', 114: 'قل أعوذ برب الناس المعوذتين' };
const EP_ALSO = { 'al-baqarah-10': 'آية الكرسي ayat al kursi ayatul kursi' };
SURAHS.forEach(g => { g.hay = hay(g.name + ' ' + (g.eps[0].lat || '') + ' ' + (ALSO[g.num] || '')); g.subHay = hay(g.eps.map(e => e.sub).join(' ')); });
const EP_HITS = Object.keys(EP_ALSO).filter(k => bySlug[k]).map(k => [bySlug[k], hay(EP_ALSO[k])]);
// Every entry of every section: fetched the first time the reader searches (search.json, built with the app).
let ALL = null;
// null (not an empty list) when the index could not load, so a failed download never reads as «nothing found».
const loadAll = () => ALL || (ALL = fetch('search.json?v=' + VERSION).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(rows => rows.map(r => ({ t: r[0], s: r[1], u: r[2], sec: r[3], h: hay(r[0] + ' ' + r[1] + ' ' + (r[4] || '')) }))).catch(() => { ALL = null; return null; }));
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
const LIB_FIRST = 24;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let searchTok = 0;
const STORY_LABEL = 'قصة السورة';
function renderLibrary() {
  $('chips').innerHTML = FILTERS.map(([k, t]) => `<button class="chip" type="button" role="tab" data-f="${k}" aria-selected="${k === filter}">${t}</button>`).join('');
  $('topics').innerHTML = `<span class="chips-k">مواضيع</span>` + TOPICS.map(([k, t]) => `<button class="chip soft" type="button" data-t="${k}" aria-pressed="${k === topic}">${t}</button>`).join('');
  const raw = $('q').value.trim(), q = query(raw), qb = bare(raw);
  // the search as typed, or without the word in front of the name («سورة», «قصة»), whichever finds it better.
  // Without its front word a search has to match well: «قصص اطفال» is not الأنفال, one letter away.
  const hit = h => { const b = qb ? match(qb, h) : 0; return Math.max(match(q, h), b >= 2 ? b : 0); };
  const fn = FILTERS.find(f => f[0] === filter)[2], tf = topic ? TOPICS.find(t => t[0] === topic)[2] : () => true;
  // One card per surah; a surah shows when any of its episodes passes the filter. Best matches first while searching.
  let list = SURAHS.filter(g => g.eps.some(e => fn(e) && tf(e)));
  let best = 0, eps = [];
  if (q.f) {
    const scored = list.map(g => [g, Math.max(hit(g.hay) * 2, match(q, g.subHay) === 3 ? 1 : 0)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
    best = scored.length ? scored[0][1] : 0;
    // a near miss (one letter off) only shows when nothing closer is found
    list = scored.filter(x => best < 4 || x[1] >= 4).map(x => x[0]);
    // a famous passage (آية الكرسي) opens the episode that tells it
    eps = EP_HITS.filter(x => hit(x[1]) >= 2 && fn(x[0]) && tf(x[0])).map(x => x[0]);
    if (eps.length) best = 6;
  }
  if (MS) { $('msLib').hidden = !!(q.f || topic || filter !== 'all'); if (!$('msLib').hidden) MS.door($('msLib'), 'lib'); }
  const narrowed = !!(q.f || topic || filter !== 'all');
  const shown = narrowed || libAll ? list : list.slice(0, LIB_FIRST);
  let html = '', lastJ = null;
  if (q.f) html = list.length || eps.length ? `<h2 class="grp">السور</h2><div class="grid">${eps.map(card).join('')}${shown.map(surahCard).join('')}</div>` : '';
  else {
    for (const g of shown) {
      if (g.juz !== lastJ) { if (lastJ !== null) html += '</div>'; html += `<h2 class="grp">${juzLabel(g.juz)}</h2><div class="grid">`; lastJ = g.juz; }
      html += surahCard(g);
    }
    if (lastJ !== null) html += '</div>';
    if (shown.length < list.length) html += `<button class="btn ghost lib-more" type="button" id="libMore">اعرض كل السور (${AR(list.length)})</button>`;
  }
  $('grid').innerHTML = html;
  $('empty').hidden = list.length > 0 || !!q.f;
  $('empty').textContent = 'ما فيه قصص هنا للحين.';
  // The rest of the app: sections by name, then entries inside them.
  const out = $('qAll');
  const my = ++searchTok; // a search still loading for an older query (or an emptied box) draws nothing
  if (!q.f) { out.innerHTML = ''; $('library').insertBefore(out, $('grid').nextSibling); return; }
  const secHits = HUB.filter(x => hit(hay(x.t + ' ' + x.s))).map(x => `<a class="qa-row" href="#${x.h}"><span class="qa-art">${artSVG(x.art)}</span><span><b>${esc(x.t)}</b><small>قسم · ${esc(x.s)}</small></span></a>`);
  out.innerHTML = secHits.length ? `<h2 class="grp">من الأقسام</h2><div class="qa-list">${secHits.join('')}</div>` : '';
  loadAll().then(rows => {
    if (my !== searchTok) return;
    if (!rows) { out.insertAdjacentHTML('beforeend', `<p class="empty">ما قدرنا نبحث داخل الأقسام الحين، تحتاج نت أول مرة. البحث في أسماء السور شغّال.</p>`); return; }
    const name = Object.fromEntries([...EXTRA.hub.map(x => [x.id, x.t]), ...HUB.map(x => [x.h, x.t])]);
    name.story = STORY_LABEL; name.dakhil = 'أسئلة من داخلك'; // «أسئلة من داخلك» is not filed under «الشبهات» in results
    // a surah story found by its subject, unless that surah is already among the results above by its name
    const shownNums = new Set(list.map(g => g.num)), storyOf = r => r.sec === 'story' && bySlug[r.u.slice(1)];
    const hits = rows.filter(r => !PLATFORM.blocked(r.u) && !(storyOf(r) && shownNums.has(storyOf(r).num))).map(r => [r, hit(r.h)]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const top = hits.slice(0, 40);
    const rowsHtml = top.map(r => `<a class="qa-row" href="${esc(r.u)}"><span><b>${esc(r.t)}</b><small>${[name[r.sec], r.s].filter(Boolean).map(esc).join(' · ')}</small></span></a>`).join('');
    out.innerHTML = (secHits.length ? `<h2 class="grp">من الأقسام</h2><div class="qa-list">${secHits.join('')}</div>` : '')
      + (top.length ? `<h2 class="grp">داخل الأقسام <small>${AR(hits.length)}${hits.length > top.length ? '، أول ' + AR(top.length) : ''}</small></h2><div class="qa-list">${rowsHtml}</div>` : '');
    // when the word is found exactly inside a section (موسى, دعاء) and no surah is called that, those results come first
    const lib = $('library'), first = top.length && best < 6 && hit(top[0].h) === 3;
    lib.insertBefore(out, first ? $('grid') : $('grid').nextSibling);
    if (!list.length && !eps.length && !secHits.length && !top.length) out.innerHTML = `<p class="empty">ما لقينا شي بـ«${esc(raw)}». جرّب كلمة ثانية، أو اسم السورة بس.</p>`;
  });
}
// The chips are drawn again on every change: put the keyboard focus back on the one just pressed.
const refocus = sel => { const b = document.querySelector(sel); if (b) b.focus({ preventScroll: true }); };
$('chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; filter = b.dataset.f; renderLibrary(); refocus(`#chips [data-f="${filter}"]`); });
$('topics').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; const k = b.dataset.t; topic = topic === k ? '' : k; renderLibrary(); refocus(`#topics [data-t="${k}"]`); });
$('grid').addEventListener('click', e => { if (e.target.closest('#libMore')) { libAll = true; renderLibrary(); } });
$('q').addEventListener('input', renderLibrary);
$('q').addEventListener('focus', () => { loadAll(); }, { once: true });

// ---------- journey ----------
const ZIG = [50, 74, 82, 66, 40, 22, 16, 32];
function renderJourney() {
  const doneS = SURAHS.filter(surahDone).length;
  const totalMin = st.mins;
  // A new reader sees one friendly line, not three zeros (the Arabic zero is a small dot that reads as "broken").
  $('stats').innerHTML = doneS || totalMin || streak()
    ? `<div class="stat"><b>${AR(doneS)}</b><span>سورة خلصتها</span></div><div class="stat"><b>${AR(totalMin)}</b><span>دقيقة قراءة</span></div><div class="stat"><b>${AR(streak())}</b><span>أيام ورا بعض</span></div>`
    : `<p class="stats-new">رحلتك تبدأ من أول قصة تقرأها. بعدها بتشوف هنا كم سورة خلصت، وكم دقيقة قريت، وكم يوم ورا بعض.</p><a class="btn primary stats-go" href="#${STORIES[0].slug}">ابدأ بأول قصة: ${STORIES[0].name}</a>`;
  if (typeof NUJOOM !== 'undefined') NUJOOM.journey($('njJourney'));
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
  if (s.m) return MS.doneText(s, eps);
  const read = eps.filter(e => isDone(e.slug)).length, all = unitsLabel(SURAHS.find(g => g.num === s.num), eps.length);
  $('aDone').textContent = read === eps.length ? 'خلصت سورة ' + s.name : 'وصلت لآخر سورة ' + s.name;
  $('aDoneSub').textContent = read === eps.length ? `قريت صفحاتها كلها مع المصحف، ${all}` : `خلصت ${AR(read)} من ${all}، والباقي تلقاه في شريط الصفحات فوق`;
}
// Has the reader read the story that comes before this one in the reading order (the last part of the surah after it
// in the mushaf; the stories were written from الناس back to النبأ, then الفاتحة, then from المرسلات back to البقرة)?
function cameFrom(s) {
  const g = SURAHS.find(x => x.num === (s.num === 1 ? 78 : s.num === 77 ? 1 : s.num + 1));
  const p = g && st.p[g.eps[g.eps.length - 1].slug];
  return !!p && (p.done || p.max > 0.5);
}
let hintTimer;
async function openStory(s) {
  if (s.m) st.mlast = s.slug; else st.last = s.slug;
  save();
  const p = prog(s.slug), resumeAt = p.done ? 0 : p.pos;
  const eps = epsOf(s);
  setInk(s);
  // (the page arrived already showing this story: its cover and first lines stay as they are until the whole text is in)
  const booted = bootStory === s.slug;
  if (!booted || !$('coverArt').firstChild) { $('coverArt').innerHTML = artSVG(s.num); eager($('coverArt')); }
  const pg = !!s.pg, lastPg = pg && s === eps[eps.length - 1];
  $('read').classList.toggle('pg', pg);
  $('rKicker').textContent = pg ? 'سورة ' + s.name + ' · مع المصحف · ' + juzLabel(s.juz)
    : 'سورة ' + s.name + (eps.length > 1 ? ' · الحلقة ' + ORD[s.ep] + ' من ' + AR(eps.length) : '') + ' · ' + juzLabel(s.juz);
  $('rTitle').textContent = pg ? 'صفحة ' + AR(s.pg) : s.name;
  $('topTitle').textContent = pg ? s.name + ' · صفحة ' + AR(s.pg) : s.name;
  $('rSub').textContent = s.sub;
  $('rChips').innerHTML = `<span class="pill">${ICON.clock}${minutes(s.min)}</span>${pg ? `<span class="pill">${AR(s.ep)} من ${unitsLabel(SURAHS.find(g => g.num === s.num), eps.length)}</span>` : ''}${s.audio ? `<button class="pill pill-btn" type="button" id="rListen">${ICON.wave}اسمعها</button>` : ''}${LATAIF.chip(s.num)}${typeof MATHAL !== 'undefined' ? MATHAL.chip(s.num) : ''}`;
  if ($('rListen')) $('rListen').onclick = () => { const b = $('play'); if (!b.hidden) b.click(); else toast('الصوت يحمّل، لحظة.'); };
  renderPgBar(s, eps);
  renderNav(s, eps);
  const body = $('rBody');
  body.classList.add('loading');
  if (!booted) body.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="skel" style="width:${[96, 88, 92, 70, 94, 84, 60][i]}%"></div>`).join('');
  $('rSources').innerHTML = ''; $('copied').textContent = '';
  $('rProg').style.transform = '';
  keepCard(s);
  $('after').classList.toggle('done', p.done);
  $('finishArt').innerHTML = artSVG(s.num);
  $('aDone').textContent = 'خلصت قصة ' + s.title;
  $('aDoneSub').textContent = '';
  if (pg) pgDoneText(s, eps);
  $('finishCard').hidden = pg && !lastPg;
  $('rhTake').hidden = pg && !lastPg;
  RIHLA.storyEnd($('rhTake'), s.m ? MS.take(s) : pg ? eps[0] : s);
  if (typeof NUJOOM !== 'undefined') NUJOOM.storyEnd($('njGift'), s.m ? MS.giftOf(s) : s);
  const nx = seqOf(s)[s.i + 1], pv = pg && turnable(s, seqOf(s)[s.i - 1]) ? seqOf(s)[s.i - 1] : null;
  $('aNext').hidden = !nx; $('aFinal').hidden = !!nx;
  $('aNext').classList.toggle('turn', pg && turnable(s, nx));
  if (nx) {
    const inSurah = pg && turnable(s, nx);
    $('aNext').href = '#' + nx.slug; $('aNextArt').innerHTML = inSurah ? `<span class="next-pg">${AR(nx.pg)}</span>` : artSVG(nx.num);
    $('aNextK').textContent = inSurah ? 'قلّب الصفحة' : 'اللي بعدها';
    $('aNextTitle').textContent = inSurah ? 'صفحة ' + AR(nx.pg) : nx.title;
    $('aNextSub').textContent = nx.sub || (nx.juz !== s.juz ? juzLabel(nx.juz) : '');
  }
  $('aPrev').hidden = !pv;
  if (pv) { $('aPrev').href = '#' + pv.slug; $('aPrev').textContent = 'ارجع لصفحة ' + AR(pv.pg); }
  // The swipe hint shows on a mushaf page until the reader turns one; it steps aside after a few seconds so it never sits on the text.
  if (s.m) MS.reader(s, eps); else if (MS) $('rChips').insertAdjacentHTML('beforeend', MS.storyLink(s));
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
  // The sources list (or, on a smoothly narrated mushaf page, the numbered sources and their notes).
  const ul = cut < 0 ? '' : (html.slice(cut).match(/<\/summary>([\s\S]*)<\/details>/) || ['', ''])[1].trim();
  $('rSources').innerHTML = ul;
  $('rSourcesWrap').hidden = !ul;
  // «وللي جاي من قصة…»: a paragraph written for the reader who has just come from the story before (p.cond, marked
  // by the build). Everyone else never sees it, so each story stands on its own. A narrated story keeps it: the
  // narration reads it out and lights its words.
  if (!s.audio && !cameFrom(s)) body.querySelectorAll('p.cond').forEach(el => { el.hidden = true; });
  // A paragraph that is just a verse becomes a centred moment of its own.
  body.querySelectorAll('p').forEach(el => {
    const v = el.querySelectorAll('.v');
    if (v.length === 1 && !el.classList.contains('end') && el.textContent.replace(v[0].textContent, '').trim().replace(/[.،:؛!؟«»"\s]/g, '') === '') el.classList.add('ayah');
  });
  applyNotes();
  decorateStory(s, body);
  buildToc(body);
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

// ---------- contents list (wide screens only, see .toc in style.css) ----------
function buildToc(body) {
  const old = $('toc'); if (old) old.remove();
  const oldM = $('tocM'); if (oldM) oldM.remove();
  const hs = [...body.querySelectorAll('h2, h3')].filter(h => h.textContent.trim());
  tocHs = [];
  if (hs.length < 3) return;
  // Phones: the same list folded under the title (the side list only fits wide screens).
  const det = document.createElement('details');
  det.id = 'tocM'; det.className = 'toc-m';
  det.innerHTML = `<summary>${epsOf(bySlug[cur]).length > 1 ? 'في هالحلقة' : 'في هالقصة'} <small>${AR(hs.length)}</small></summary>` + hs.map((h, i) => `<a href="#${cur}" data-to="${h.id || 'h-' + i}">${esc(h.textContent.trim())}</a>`).join('');
  det.onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); det.open = false; $(a.dataset.to).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
  body.before(det);
  const nav = document.createElement('nav');
  nav.id = 'toc'; nav.className = 'toc'; nav.setAttribute('aria-label', 'محتوى القصة');
  nav.innerHTML = '<p>في هالقصة</p>' + hs.map((h, i) => { h.id = h.id || 'h-' + i; return `<a href="#${cur}" data-to="${h.id}">${esc(h.textContent.trim())}</a>`; }).join('');
  nav.onclick = e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); $(a.dataset.to).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); };
  ($('rSide') || $('read')).appendChild(nav);
  tocHs = hs;
}
// The list lights the part being read: the last heading above the upper third of the screen (works after a jump too).
let tocHs = [];
addEventListener('scroll', () => {
  const t = $('toc'); if (!t) return;
  t.classList.toggle('on', view === 'read' && scrollY > coverH - 40);
  let at = null; for (const h of tocHs) { if (h.getBoundingClientRect().top < innerHeight * 0.33) at = h; else break; }
  t.querySelectorAll('a').forEach(a => a.classList.toggle('on', !!at && a.dataset.to === at.id));
}, { passive: true });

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
  body.querySelectorAll('p.ayah').forEach(p => { const vs = [...p.querySelectorAll('.v[data-a]')]; if (vs.length) p.appendChild(SHARE.button(() => ({ ...ayahSpec(s, vs[0]), a: passageCode(vs), id: 'v' + passageCode(vs), el: p }), '', vs[0].textContent.trim().split(/\s+/).slice(0, 4).join(' '))); });
  body.querySelectorAll('figure.art').forEach(f => f.appendChild(SHARE.button(() => figSpec(s, f), 'on-img')));
}
function storySeries(s, url) {
  const body = $('rBody'), C = storyCtx(s), frames = [];
  const first = body.querySelector('.v[data-a]');
  frames.push({ k: 'title', label: 'قصة سورة ' + s.name, title: s.pg ? 'سورة ' + s.name + ' · صفحة ' + AR(s.pg) : s.title, text: s.sub, a: first ? first.dataset.a : null, part: null, num: s.num, link: s.slug, src: C.src, id: 's' + s.slug + '-0' });
  const mid = [];
  body.querySelectorAll('figure.art').forEach(f => mid.push(figSpec(s, f)));
  body.querySelectorAll('.v[data-a]').forEach(v => { if (v !== first && !mid.some(m => m.a === v.dataset.a)) mid.push({ ...ayahSpec(s, v), src: C.src }); });
  // up to three moments, spread through the story
  const pick = mid.length <= 3 ? mid : [mid[0], mid[Math.floor(mid.length / 2)], mid[mid.length - 1]];
  frames.push(...pick);
  const end = body.querySelector('p.end');
  const q = end ? end.textContent.trim() : '';
  frames.push({ k: 'end', label: 'آخر بطاقة', title: q && q.length <= 170 ? q : 'تبي القصة كاملة؟', text: 'والقصة كاملة فيها أكثر من كذا.', num: s.num, link: s.slug, src: C.src, id: 's' + s.slug + '-end' });
  return { title: 'قصة ' + s.name + ' في ' + AR(frames.length) + ' ستوريات', frames, plain: { title: s.title, text: 'قصة سورة ' + s.name + ': ' + s.sub, url } };
}
// «احفظها صور» (src/carousel.js): the story's own colours for its carousel.
if (typeof CAROUSEL !== 'undefined') CAROUSEL.init({ gloss: id => GLOSS[id], toast: m => toast(m), num: () => view === 'read' && cur && bySlug[cur] ? bySlug[cur].num : null, onSave: () => count('share', 'pics') });
if (HAS_SHARE) SHARE.init({
  onShare: () => { if (typeof NUJOOM !== 'undefined') NUJOOM.shared(); count('share', 'pics'); },
  onLink: () => count('share', 'link'),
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
  $('rProg').style.transform = 'scaleX(' + f.toFixed(3) + ')';
  const pct = Math.round(f * 100);
  $('dockPct').textContent = pct ? AR(pct) + '٪' : minutes(s.min);
  const left = Math.ceil(s.min * (1 - f));
  // The ring says how far down this page the reader is now; the words say what's left from here, even on a story read before.
  $('dockLeft').textContent = (s.pg ? 'صفحة ' + AR(s.pg) + ' · ' : '') + (!pct ? 'قراءة' : f >= 0.99 || left <= 0 ? 'وصلت للنهاية' : 'باقي ' + minutes(left));
}

let lastY = 0;
function onScroll() {
  const y = scrollY;
  if (view === 'read') {
    if (!coverH) coverH = $('cover').offsetHeight;
    if (!reduce && y < coverH) $('coverArt').style.transform = `translateY(${(y * 0.35).toFixed(1)}px)`;
    $('topbar').classList.toggle('solid', y > coverH - 70);
    // The dock never sits on the line being read: it steps aside while the reader scrolls down and comes back on the way up or at the end.
    // While a story is narrated it stays put: the page follows the voice by itself (the word being read is kept well above
    // the dock), and the pause button is on the dock.
    const atEnd = y + innerHeight > root.scrollHeight - 40, narrating = $('play').classList.contains('on');
    if (y > lastY + 6 && y > coverH && !atEnd && !narrating) $('dock').classList.add('tuck');
    else if (y < lastY - 6 || atEnd || y < coverH || narrating) $('dock').classList.remove('tuck');
    updateDock();
    if (!$('rBody').classList.contains('loading')) {
      const s = bySlug[cur], p = prog(cur), h = root;
      const f = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      p.pos = f;
      if (f > p.max) { if (p.max <= 0.1 && f > 0.1) count('read', s.slug); p.max = f; if (f > 0.1) markDay(); }
      if (!p.done && $('after').getBoundingClientRect().top < innerHeight * 0.72) finish(s);
      save();
    }
  } else if (view in scrollMem && !(view === 'sections' && location.hash !== '#sections')) scrollMem[view] = y;
  lastY = y;
}

function finish(s) {
  const p = prog(s.slug);
  if (p.done) return;
  if (p.max <= 0.1) count('read', s.slug);
  p.done = true; p.max = 1;
  st.mins += s.min; markDay(); saveNow();
  count('done', s.slug);
  keepCard(s);
  if (s.pg) {
    renderPgBar(s, epsOf(s));
    const eps = epsOf(s);
    if (s !== eps[eps.length - 1]) { updateDock(); return; }
    pgDoneText(s, eps);
    $('after').classList.add('done');
    confetti((ART[s.num] || { p: ['#E4572E'] }).p.concat(['#ffffff']));
    if (typeof NUJOOM !== 'undefined') NUJOOM.after(s.slug);
    updateDock(); return;
  }
  const doneN = STORIES.filter(x => isDone(x.slug)).length;
  $('aDoneSub').textContent = `أضفت ${minutes(s.min)} لرحلتك · ${AR(doneN)} من ${AR(STORIES.length)} قصة`;
  $('after').classList.add('done');
  confetti((ART[s.num] || { p: ['#E4572E'] }).p.concat(['#ffffff']));
  if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(18); } catch (e) {}
  if (typeof NUJOOM !== 'undefined') NUJOOM.after(s.slug);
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
  function setBtn(on) { btn.classList.toggle('on', on); if (on) $('dock').classList.remove('tuck'); $('playLbl').textContent = on ? 'وقّف' : si > 0 ? 'كمّل' : 'اسمعها'; btn.setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'استمع'); }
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
  if (s.m) MS.barHead(bar, s, eps);
  const on = bar.querySelector('.pgp.on');
  if (on) requestAnimationFrame(() => { const row = on.parentNode; row.scrollLeft = on.offsetLeft - row.clientWidth / 2 + on.offsetWidth / 2; });
}
// Wide screens (see desk.js): beside the text, the page or part before and after; a story in parts lists all its parts.
function renderNav(s, eps) {
  const nav = $('rNav'); if (!nav) return;
  const seq = s.pg ? seqOf(s) : eps, i = s.pg ? s.i : eps.indexOf(s);
  const pv = s.pg ? (turnable(s, seq[i - 1]) ? seq[i - 1] : null) : eps[i - 1], nx = s.pg ? (turnable(s, seq[i + 1]) ? seq[i + 1] : null) : eps[i + 1];
  const btn = (t, dir) => t ? `<a class="rn-b ${dir}" href="#${t.slug}" data-dir="${dir}"><small>${dir === 'next' ? NAV_T.next : NAV_T.prev}</small><b>${epLabel(t)}</b></a>` : '<span class="rn-b off"></span>';
  const list = !s.pg && eps.length > 1 ? `<p class="rn-k">${NAV_T.parts}</p><ol class="rn-eps">${eps.map(e => `<li><a href="#${e.slug}"${e === s ? ' aria-current="page"' : ''}${isDone(e.slug) ? ' class="done"' : ''}><b>${epLabel(e)}</b><small>${esc(e.sub)}</small></a></li>`).join('')}</ol>` : '';
  nav.innerHTML = (pv || nx ? `<p class="rn-k">${s.pg ? NAV_T.pages : NAV_T.turn}</p><div class="rn-btns">${btn(nx, 'next')}${btn(pv, 'prev')}</div>${s.pg ? `<p class="rn-keys"><kbd>&rarr;</kbd><kbd>&larr;</kbd>${NAV_T.keys}</p>` : ''}` : '') + list;
}
const NAV_T = { next: 'التالية', prev: 'السابقة', pages: 'قلّب الصفحة', turn: 'الحلقات', parts: 'حلقات السورة', keys: 'تقدر تقلّب بالأسهم كمان' };
$('rNav').addEventListener('click', e => {
  const a = e.target.closest('a[data-dir]'), s = bySlug[cur]; if (!a || !s || !s.pg) return;
  const t = bySlug[a.getAttribute('href').slice(1)]; if (!t) return;
  e.preventDefault(); turnTo(t, a.dataset.dir);
});
function turnTo(target, dir) {
  if (!target) return;
  if (!st.turned) { st.turned = true; save(); }
  root.dataset.turn = dir;
  location.hash = target.slug;
}
function pageTurn(dir) {
  const s = bySlug[cur]; if (!s || !s.pg) return;
  const t = seqOf(s)[s.i + (dir === 'next' ? 1 : -1)];
  if (turnable(s, t)) turnTo(t, dir);
  else if (dir === 'next' && t) { $('after').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
}
$('pgBar').addEventListener('click', e => {
  const a = e.target.closest('.pgp'); if (!a) return;
  const s = bySlug[cur], t = bySlug[a.dataset.slug];
  if (!s || !t || t === s) { e.preventDefault(); return; }
  e.preventDefault(); turnTo(t, t.pg > s.pg ? 'next' : 'prev');
});
$('aNext').addEventListener('click', e => {
  const s = bySlug[cur], t = s && seqOf(s)[s.i + 1];
  if (s && s.pg && turnable(s, t)) { e.preventDefault(); turnTo(t, 'next'); }
});
$('aPrev').addEventListener('click', e => {
  const s = bySlug[cur], t = s && seqOf(s)[s.i - 1];
  if (s && s.pg && turnable(s, t)) { e.preventDefault(); turnTo(t, 'prev'); }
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
    const s = bySlug[cur], t = seqOf(s)[s.i + (mx > 0 ? 1 : -1)], can = turnable(s, t);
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
// A real dialog: focus moves into it on open, Tab stays inside it, and goes back to «Aa» when it closes.
let sheetFrom = null;
function openSheet(on) {
  const was = !$('sheet').hidden;
  $('sheet').hidden = !on; $('scrim').hidden = !on; $('dock').classList.toggle('away', on);
  if (on && !was) { sheetFrom = document.activeElement; $('sheetX').focus({ preventScroll: true }); }
  if (!on && was && sheetFrom && sheetFrom.isConnected) { sheetFrom.focus({ preventScroll: true }); sheetFrom = null; }
}
$('aa').onclick = () => openSheet(true);
$('sheetX').onclick = () => openSheet(false);
$('sheet').addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const f = [...$('sheet').querySelectorAll('button, a[href], input, [tabindex]:not([tabindex="-1"])')].filter(x => !x.hidden && x.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});
$('scrim').onclick = () => openSheet(false);
addEventListener('keydown', e => { if (e.key === 'Escape') { openSheet(false); closeGloss(); closeE(); closeLinkPop(true); } });
$('smaller').onclick = () => { st.size--; applySize(); save(); };
$('bigger').onclick = () => { st.size++; applySize(); save(); };
{ const sw = $('skinSw'), root = document.documentElement, sync = () => sw.setAttribute('aria-checked', String(root.getAttribute('data-skin') === 'kids'));
  let seen = null; try { seen = localStorage.getItem('qisas-skin'); } catch (e) {}
  if (sw && seen) { $('skinRow').hidden = false; sync(); sw.onclick = () => { const on = root.getAttribute('data-skin') !== 'kids'; if (on) root.setAttribute('data-skin', 'kids'); else root.removeAttribute('data-skin'); try { localStorage.setItem('qisas-skin', on ? 'kids' : 'off'); } catch (e) {} sync(); }; } }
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
  $('gRef').textContent = ref;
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
// A coloured phrase of a smoothly narrated mushaf page opens «المصادر» at the source that supports it; the source's
// ↩︎ goes back to the phrase. The page reads without names, and whoever wants to check finds it at the bottom.
const flashEl = el => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); };
$('rBody').addEventListener('click', e => {
  const a = e.target.closest('a.sm'); if (!a) return;
  e.preventDefault();
  const li = $('rSources').querySelector(`#src-${a.dataset.s}`); if (!li) return;
  $('rSourcesWrap').open = true;
  li.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); flashEl(li);
});
$('rSources').addEventListener('click', e => {
  const b = e.target.closest('a.src-back'); if (!b) return;
  e.preventDefault();
  const a = $('rBody').querySelector(`a.sm[data-s="${b.dataset.s}"]`); if (!a) return;
  a.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); flashEl(a);
});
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
    const r = await fetch('/api/notes', { cache: 'no-store' });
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
    const r = await fetch('/api/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) });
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
    const r = await fetch('/api/notes/' + d.id, {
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

// The end of a story offers the same «احفظها صور» carousel as the button under the title.
$('saveImgs').hidden = typeof CAROUSEL === 'undefined';
$('saveImgs').onclick = () => { if (typeof CAROUSEL !== 'undefined' && !$('rBody').classList.contains('loading')) CAROUSEL.open(); };
// ---------- the story's link ----------
// «انسخ رابط القصة» at the end of a story and the share button in the top bar both hand out the story's own address.
const linkText = s => 'قصة سورة ' + s.name + ': ' + s.sub;
async function copyLink(s) {
  const url = storyUrl(s.slug);
  if (await copyText(url)) { toast('انتسخ رابط القصة. أرسله لمن تحب.'); count('share', 'link'); }
  else $('copied').textContent = url;
}
// The link as a QR code, for the way from a computer screen to a phone (the generator comes with the share cards).
function qrSvg(text) {
  if (typeof qrcode !== 'function') return '';
  try {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    const n = q.getModuleCount(); let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
    return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}" fill="#111"/></svg>`;
  } catch (e) { return ''; }
}
// On a computer the top-bar button opens a small card: the code to scan with the phone, and the link to copy.
// back: closed from the keyboard, so the keyboard goes back to the button that opened it
function closeLinkPop(back) { const el = $('linkPop'); if (!el) return; el.remove(); if (back === true) $('topLink').focus({ preventScroll: true }); }
function linkPop(s) {
  if ($('linkPop')) { closeLinkPop(); return; }
  const url = storyUrl(s.slug), qr = qrSvg(url);
  const el = document.createElement('div');
  el.id = 'linkPop'; el.className = 'link-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'رابط القصة');
  el.innerHTML = (qr ? `<div class="keep-qr">${qr}</div><p class="keep-d">صوّر الرمز بكاميرا جوالك، وتفتح لك القصة هناك.</p>` : '')
    + `<p class="link-url" dir="ltr">${esc(url)}</p><button class="btn primary small" type="button">انسخ الرابط</button>`;
  el.querySelector('button').onclick = () => { closeLinkPop(); copyLink(s); };
  document.body.appendChild(el);
  el.querySelector('button').focus({ preventScroll: true });
}
document.addEventListener('click', e => { if ($('linkPop') && !e.target.closest('#linkPop, #topLink')) closeLinkPop(); });
$('copyLink').onclick = () => { const s = bySlug[cur]; if (s) copyLink(s); };
$('topLink').onclick = async () => {
  const s = bySlug[cur]; if (!s) return;
  // a phone opens its own share sheet (WhatsApp is two taps away); a computer gets the code and the link
  if (navigator.share && !matchMedia('(hover: hover) and (pointer: fine)').matches) {
    try { await navigator.share({ title: s.title, text: linkText(s), url: storyUrl(s.slug) }); count('share', 'link'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  linkPop(s);
};
$('share').onclick = async () => {
  const s = bySlug[cur]; if (!s) return;
  const url = storyUrl(s.slug);
  if (HAS_SHARE && !$('rBody').classList.contains('loading')) { SHARE.openSeries(storySeries(s, url)); return; }
  if (navigator.share) { try { await navigator.share({ title: s.title, text: linkText(s), url }); count('share', 'link'); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  copyLink(s);
};

// ---------- routing ----------
// Sections bring their own screens: each says which links are its own (route), is told when one is shown (show),
// and says which of its screens hide the tab bar (deep).
const SECTIONS = [
  typeof Prophets !== 'undefined' && Prophets,
  typeof Kids !== 'undefined' && { views: Kids.views, route: Kids.route, show: (v, h) => Kids.show(v, h, { toast }), deep: Kids.deep },
  typeof NUJOOM !== 'undefined' && { views: ['nujoom'], route: h => NUJOOM.owns(h) && 'nujoom', show: (v, h) => { if (v === 'nujoom') NUJOOM.show(h, { confetti, toast }); }, deep: () => false },
  { views: ['rihla'], route: h => RIHLA.owns(h) && 'rihla', show: (v, h) => { if (v === 'rihla') RIHLA.show(h, { confetti, toast }); }, deep: (v, h) => v === 'rihla' && RIHLA.deep(h) },
  { views: ['teacher'], route: h => TEACHER.owns(h) && 'teacher', show: (v, h) => { if (v === 'teacher') TEACHER.show(h, { confetti, toast }); }, deep: (v, h) => v === 'teacher' && TEACHER.deep(h) },
  { views: ['tadabbur'], route: h => TADABBUR.owns(h) && 'tadabbur', show: (v, h) => { if (v === 'tadabbur') TADABBUR.show(h, { confetti, toast }); }, deep: () => false },
  MS && { views: MS.views, route: h => MS.route(h), show: (v, h) => MS.showView(v, h), deep: v => v === 'mpage' },
  { views: ['wonders'], route: h => Wonders.handles(h) && 'wonders', show: (v, h) => { if (v === 'wonders') Wonders.show(h); }, deep: (v, h) => v === 'wonders' && !Wonders.isHome(h) },
  { views: ['lataif'], route: h => LATAIF.owns(h) && 'lataif', show: (v, h) => { if (v === 'lataif') LATAIF.show(h, { confetti, toast, storyOf: n => firstOf(n) }); }, deep: (v, h) => v === 'lataif' && h.startsWith('lataif/l/') },
  { views: ['words'], route: h => (h === 'words' || h.startsWith('words/')) && 'words', show: (v, h) => { if (v === 'words') Words.show(h); }, deep: () => false },
  { views: ['site'], route: h => SITE.owns(h) && 'site', show: (v, h) => { if (v === 'site') SITE.show(h, { confetti }); }, deep: () => false },
  { views: ['extra'], route: h => EXTRA.owns(h) && 'extra', show: (v, h) => { if (v === 'extra') EXTRA.show(h, { confetti, toast }); }, deep: (v, h) => v === 'extra' && EXTRA.deep(h) },
  // «Coming soon» for a section or story the admin closed from the control panel (src/platform.js); route() sends them here.
  { views: ['soon'], route: () => null, show: (v, h) => { if (v === 'soon') PLATFORM.soon($('soon'), h, nameOf[PLATFORM.secOf(h)]); }, deep: () => false },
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
// Titles of every section, also the ones the admin hid (the «coming soon» screen names them).
const nameOf = Object.fromEntries(HUB.map(x => [x.h, x.t]));
// Sections the admin turned off leave the list (a «قريبًا» one stays, with its badge).
for (let i = HUB.length - 1; i >= 0; i--) if (PLATFORM.state(HUB[i].h) === 'off') HUB.splice(i, 1);
{ const own = document.querySelector('#tabs a[data-tab="prophets"]'); if (own) own.remove(); }
// The sections screen opens on six doors; each door holds a few sections. A section a door doesn't name (a new one)
// lands in «موضوعات وعلوم». #sections/<door> shows one door.
const DOORS = [
  ['qisas', 'قصص وشخصيات', 'الأنبياء، والسيرة، وناس وحيوانات وأماكن حكى عنها القرآن', ['prophets', 'sira', 'people', 'animals', 'places', 'names']],
  ['yawm', 'عِش مع الآية كل يوم', 'آية لليوم، وآية لموقفك، وأسئلة كبيرة، وختمتك', ['tadabbur', 'mawqif', 'asila', 'khatma']],
  ['asrar', 'أسرار الكلمة والآية', 'ليش هالكلمة بالذات؟ وليش ختمت الآية كذا؟ واختبر مفرداتك', ['lataif', 'limadha', 'wonders', 'ijaz', 'khawatim', 'words', 'sawa', 'gharib']],
  ['rabb', 'اعرف ربك', 'أسماؤه الحسنى، ووعوده، ودعوات القرآن، والجنة والنار', ['asma', 'wuud', 'fadl', 'qadfaalt', 'duas', 'akhira']],
  ['ulum', 'موضوعات وعلوم', 'موضوعات القرآن وأخلاقه، وكيف نزل ووصلنا', ['mawdui', 'khutuwat', 'shubuhat', 'mathal', 'insan', 'akhlaq', 'ulum']],
  ['sighar', 'للصغار والمعلمين', 'حكايات السور للأطفال، ودروس جاهزة للفصل', ['kids', 'teacher']],
];
const byH = Object.fromEntries(HUB.map(x => [x.h, x]));
{
  const used = new Set(DOORS.flatMap(d => d[3]));
  const rest = HUB.filter(x => !used.has(x.h)).map(x => x.h);
  DOORS.find(d => d[0] === 'ulum')[3].push(...rest);
  DOORS.forEach(d => { d[3] = d[3].filter(h => byH[h]); });
  PLATFORM.arrange(DOORS);
}
// With every section closed, the «الأقسام» tab and the home link to it go too.
if (!HUB.length) document.querySelectorAll('#tabs a[data-tab="sections"], .home-more a[href="#sections"]').forEach(a => a.remove());
// A section's own «back to sections» link goes back to the door it lives in, not the top of the list.
const doorOf = h => { const sec = h.split('/')[0]; const d = DOORS.find(x => x[3].includes(sec)); return d ? 'sections/' + d[0] : null; };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="#sections"]');
  if (!a || a.closest('#tabs') || view === 'sections') return;
  const d = doorOf(decodeURIComponent(location.hash.slice(1)));
  if (d) { e.preventDefault(); location.hash = d; }
});
// Every section's own home gets a way back to its door, even the sections that draw their own header
// (some fill in after a fetch, so it looks again a moment later).
function backToDoor(el, h) {
  const put = () => {
    if (location.hash.slice(1) !== h || el.querySelector('.sec-back, a[href="#sections"], a[href^="#sections/"]')) return;
    const d = doorOf(h); if (!d) return;
    el.insertAdjacentHTML('afterbegin', `<a class="sec-back sec-back-auto" href="#${d}">${ICON.back}الأقسام</a>`);
  };
  put(); requestAnimationFrame(put); setTimeout(put, 700); setTimeout(put, 1800);
}
const secCard = (x, big) => `<a class="sec-card${big ? '' : ' small'}${PLATFORM.state(x.h) === 'soon' ? ' site-keep is-soon' : ''}" href="#${x.h}"><span class="sec-art">${artSVG(x.art, 'sec-' + x.h)}</span><span class="sec-in">${PLATFORM.badge(x.h)}<span class="sec-t">${x.t}</span><span class="sec-s">${x.s}</span></span></a>`;
function renderSections(h) {
  // (a door whose sections are all switched off is gone too: its old address shows the list of doors)
  const door = DOORS.find(d => 'sections/' + d[0] === h && d[3].length);
  const head = $('sections').querySelector('.top');
  if (door) {
    head.innerHTML = `<div><a class="sec-back" href="#sections">${ICON.back}كل الأقسام</a><h1 class="h-title">${door[1]}</h1><p class="sec-lead">${door[2]}</p></div>`;
    $('secGrid').innerHTML = `<div class="sec-row">${door[3].map((k, i) => secCard(byH[k], i === 0)).join('')}</div>`;
    return;
  }
  head.innerHTML = `<div><p class="hello">${AR(HUB.length)} قسم في ${AR(DOORS.filter(d => d[3].length).length)} أبواب. اختر باب وادخل</p><h1 class="h-title">الأقسام</h1></div>`;
  $('secGrid').innerHTML = `<div class="door-list">${DOORS.filter(d => d[3].length).map(d => {
    const lead = byH[d[3][0]];
    return `<a class="door" href="#sections/${d[0]}"><span class="door-art">${artSVG(lead.art, 'sec-' + lead.h)}</span><span class="door-in"><b>${d[1]}</b><small>${d[2]}</small><span class="door-names">${d[3].map(k => byH[k].t).join(' · ')}</span></span><span class="door-n">${AR(d[3].length)}</span></a>`;
  }).join('')}</div>`;
}
const VIEWS = ['home', 'library', 'journey', 'sections', 'read'].concat(...SECTIONS.map(x => x.views));
const scrollMem = { home: 0, library: 0, journey: 0, sections: 0, prophets: 0 };
function route() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (bySlug[h]) return 'read';
  if (PLATFORM.blocked(h)) return 'soon';
  if (h === 'home' || h === 'library' || h === 'journey' || h === 'sections') return h;
  if (h.startsWith('sections/')) return 'sections';
  for (const x of SECTIONS) { const v = x.route(h); if (v) return v; }
  return 'home';
}
let lastHash = '', wantPin = false, shownOnce = false;
// A story address from the other language (An-Naml is told page by page in Arabic, in episodes in English):
// open the first part of the same surah instead of falling back to home.
function sameSurah(h) {
  if (!h || bySlug[h] || !/^[a-z-]+-(p?\d+)$/.test(h)) return null;
  const base = h.replace(/-(p?\d+)$/, '');
  const g = SURAHS.find(g => g.eps.some(e => e.slug.replace(/-(p?\d+)$/, '') === base));
  return g ? g.eps[0].slug : null;
}
function show() {
  if (location.hash === '#edit') { history.replaceState(null, '', '#' + (lastHash || 'home')); wantPin = true; }
  // The team's own phones stay out of the anonymous count: open the app once at #nocount (and at #count to undo it).
  let countNote = '';
  if (location.hash === '#nocount' || location.hash === '#count') {
    const off = location.hash === '#nocount';
    if (typeof COUNT !== 'undefined') COUNT.mute(off);
    countNote = off ? 'تمام، هالجهاز ما عاد ينحسب في أرقام الزوار.' : 'رجع هالجهاز ينحسب في أرقام الزوار.';
    history.replaceState(null, '', '#' + (lastHash || 'home'));
  }
  // A first-ever visit that names no place opens on the first story: no welcome screens before the content.
  if (!st.seen && !location.hash.slice(1)) history.replaceState(null, '', '#' + STORIES[0].slug);
  { const to = sameSurah(decodeURIComponent(location.hash.slice(1))); if (to) history.replaceState(null, '', '#' + to); }
  lastHash = location.hash.slice(1);
  const v = route();
  const h = decodeURIComponent(location.hash.slice(1));
  if (player) { player.dispose(); player = null; }
  openSheet(false); closeGloss(); closeE(); $('edAdd').hidden = true;
  // A share or picture sheet belongs to the screen it was opened on: going Back closes it.
  if (HAS_SHARE && SHARE.close) SHARE.close();
  if (typeof CAROUSEL !== 'undefined' && CAROUSEL.close) CAROUSEL.close();
  for (const k of VIEWS) $(k).hidden = k !== v;
  root.dataset.view = v;
  // (a story the page was already showing when the script arrived stays still: no entrance, and the reader's place is kept)
  const booted = v === 'read' && bootStory === h;
  if (!booted) bootStory = null;
  const el = $(v); el.classList.remove('enter'); void el.offsetWidth; if (!reduce && !booted) el.classList.add('enter');
  view = v;
  cur = v === 'read' ? h : null;
  closeLinkPop();
  $('tabs').classList.toggle('away', v === 'read' || SECTIONS.some(x => x.deep(v, h)));
  // Slid away while reading: also out of the keyboard's and screen reader's way.
  $('tabs').inert = $('tabs').classList.contains('away');
  // Wide screens: the tab bar becomes a side rail, and the page makes room for it only while it shows.
  root.dataset.rail = $('tabs').classList.contains('away') ? '0' : '1';
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === v));
  coverH = 0; $('topbar').classList.remove('solid'); $('coverArt').style.transform = '';
  if (v !== 'read') { root.style.removeProperty('--ink'); document.title = 'قصص السور'; }
  if (v === 'home') renderHome();
  if (v === 'library') renderLibrary();
  if (v === 'sections') renderSections(h);
  if (v === 'journey') requestAnimationFrame(renderJourney);
  if (!booted) scrollTo(0, v in scrollMem && !(v === 'sections' && h !== 'sections') ? scrollMem[v] : 0);
  if (v === 'read') { if (!st.seen) { st.seen = true; save(); } openStory(bySlug[h]); }
  // The first screen is drawn: from here on the page is the app's own (see data-boot in index.html).
  bootStory = null;
  root.removeAttribute('data-boot');
  if (booted) onScroll();
  // «أهلًا بك» sits above the story a first-ever visit lands on, and goes with the first move to another screen.
  if (shownOnce) root.removeAttribute('data-new');
  shownOnce = true;
  for (const x of SECTIONS) x.show(v, h);
  if (byH[h] && v !== 'read') backToDoor(el, h);
  RIHLA.track(h);
  trackPath(h);
  // («مع المصحف» is the surah stories read another way: it belongs to the library tab)
  { const tab = v === 'mushaf' ? 'library' : v === 'sections' || (v !== 'site' && v !== 'soon' && SECTIONS.some(x => x.views.includes(v))) ? 'sections' : v;
    document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab)); }
  if (SECTIONS.some(x => x.views.includes(v)) && !st.seen) { st.seen = true; save(); }
  applyEditing();
  if (wantPin) { wantPin = false; if (editing()) toast('التعديل مفتوح.'); else askPin(); }
  if (countNote) toast(countNote);
}
function go() {
  const turning = root.dataset.turn;
  // turning mushaf pages animates itself; a root cross-fade on top would swallow the next swipe for ~400 ms
  const pageTurn = /^m\d/.test(lastHash) && /^#m\d/.test(location.hash);
  if (document.startViewTransition && !reduce && !pageTurn) {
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
// The story's back arrow returns to the page the reader came from (library, a search, a section), not always home;
// turning to the next story keeps it pointing there.
addEventListener('hashchange', e => {
  const old = decodeURIComponent((String(e.oldURL || '').split('#')[1]) || '');
  if (old && !bySlug[old.split('/')[0]] && !bySlug[old] && !/^edit/.test(old)) $('backBtn').href = '#' + old;
  go();
});
// A back link (the story's arrow, a section's way back to its door) whose target is the page just before this one steps back
// in the history instead of adding a new entry, so the phone's own Back button doesn't then reopen the page just left.
{
  // each page visit is tagged with its place in this tab's history (history.state.qi), so a real Back (a tagged entry
  // coming back) is told apart from a link that happens to lead to the page before
  const seen = [], tag = (i, h) => { cur = i; seen[i] = h; try { history.replaceState({ ...(history.state || {}), qi: i }, ''); } catch (e) {} };
  let cur = 0;
  const here = () => decodeURIComponent(location.hash.slice(1));
  tag(0, here());
  addEventListener('hashchange', () => {
    const s = history.state;
    if (s && typeof s.qi === 'number' && seen[s.qi] === here()) { cur = s.qi; return; }
    seen.length = cur + 1; tag(cur + 1, here());
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('a#backBtn, a.sec-back');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    let to = decodeURIComponent((a.getAttribute('href') || '').replace(/^#/, ''));
    if (to === 'sections' && view !== 'sections') to = doorOf(here()) || to;
    if (cur > 0 && seen[cur] === here() && seen[cur - 1] === to && (history.state || {}).qi === cur) {
      e.preventDefault(); e.stopImmediatePropagation(); history.back();
    }
  }, true);
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('pagehide', saveNow);
addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); else applyEditing(); });

// ---------- install, and a way back ----------
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const UA = navigator.userAgent || '';
const IOS = /iphone|ipad|ipod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Inside another app's own browser (Instagram, Snapchat, TikTok, Facebook, X...) nothing can be installed or bookmarked.
const INAPP = /Instagram|FBAN|FBAV|FB_IAB|Snapchat|TikTok|musical_ly|BytedanceWebview|Twitter|Line\/|MicroMessenger|LinkedInApp|Pinterest|GSA\//i.test(UA);
const DESK = matchMedia('(hover: hover) and (pointer: fine)').matches && !IOS && !/android/i.test(UA);
let deferred = null;
function askInstall() {
  if (!deferred) return;
  const d = deferred; deferred = null; d.prompt();
  if (d.userChoice) d.userChoice.then(() => { if (cur && bySlug[cur]) keepCard(bySlug[cur]); }).catch(() => {});
}
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); deferred = e;
  const el = $('install');
  el.innerHTML = '<button type="button" class="link" id="doInstall">ثبّت التطبيق على جوالك</button> ويشتغل حتى بدون نت.';
  el.hidden = false;
  $('doInstall').onclick = () => { el.hidden = true; askInstall(); };
  if (cur && bySlug[cur]) keepCard(bySlug[cur]);
});
addEventListener('appinstalled', () => { count('install', 'app'); st.keepOff = today(); save(); $('keep').hidden = true; $('install').hidden = true; });
if (!standalone && IOS && !INAPP) {
  const el = $('install');
  el.textContent = 'تقدر تثبّته على جوالك: من زر المشاركة اختر «إضافة إلى الشاشة الرئيسية».';
  el.hidden = false;
}
// After a story is finished, one card offers a way to find the app again: installing it (Android), the two steps that
// do the same on an iPhone, opening it in the real browser when it sits inside another app's browser, or, on a
// computer, carrying on with the phone. It shows under the first few finished stories, until installed or closed.
function keepCard(s) {
  const el = $('keep');
  const eps = epsOf(s), doneN = STORIES.filter(x => isDone(x.slug)).length;
  if (standalone || st.keepOff || !isDone(s.slug) || doneN > 5 || (s.pg && s !== eps[eps.length - 1])) { el.hidden = true; el.innerHTML = ''; return; }
  const share = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6h14v-6"/></svg>';
  let h;
  if (INAPP) h = `<p class="keep-t">تبي ترجع لها بعدين؟</p><p class="keep-d">انت فاتحها من داخل تطبيق ثاني. انسخ الرابط وافتحه في متصفح جوالك، وهناك تقدر تحفظه وترجع له متى ما بغيت.</p>
    <div class="keep-acts"><button class="btn ghost small" type="button" data-keep="copy">انسخ الرابط</button></div>`;
  else if (deferred) h = `<p class="keep-t">خلّ القصص قريبة منك</p><p class="keep-d">ثبّت التطبيق على جوالك، ويفتح لك من الشاشة الرئيسية حتى بدون نت.</p>
    <div class="keep-acts"><button class="btn primary small" type="button" data-keep="install">ثبّت التطبيق</button></div>`;
  else if (IOS) h = `<p class="keep-t">خلّ القصص قريبة منك</p><p class="keep-d">حطّ التطبيق على شاشة جوالك في خطوتين:</p>
    <ol><li>اضغط زر المشاركة ${share} في المتصفح.</li><li>اختر «إضافة إلى الشاشة الرئيسية».</li></ol>`;
  else if (DESK) { const qr = qrSvg(storyUrl(seqOf(s)[s.i + 1] ? seqOf(s)[s.i + 1].slug : s.slug));
    h = `<div class="keep-row">${qr ? `<div class="keep-qr">${qr}</div>` : ''}<div><p class="keep-t">كمّل على جوالك</p><p class="keep-d">${qr ? 'صوّر الرمز بكاميرا الجوال، وتفتح لك القصة اللي بعدها هناك. أو ' : ''}احفظ الصفحة في المفضلة عشان ترجع لها.</p></div></div>`; }
  else h = `<p class="keep-t">خلّ القصص قريبة منك</p><p class="keep-d">من قائمة المتصفح اختر «إضافة إلى الشاشة الرئيسية»، أو احفظ الصفحة في المفضلة عشان ترجع لها.</p>`;
  el.className = 'keep';
  el.innerHTML = h + '<button class="keep-x" type="button" data-keep="off" aria-label="سكّر">×</button>';
  el.hidden = false;
}
$('keep').onclick = e => {
  const b = e.target.closest('[data-keep]'); if (!b) return;
  const k = b.dataset.keep, s = bySlug[cur];
  if (k === 'off') { st.keepOff = today(); save(); $('keep').hidden = true; }
  else if (k === 'install') askInstall();
  else if (k === 'copy' && s) copyLink(s);
};
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

Words.init({ confetti });
applySize();
applyTheme();
applyGloss();
applyEditing();
loadNotes();
// The address the visitor came in on, before the app settles on a screen (for the anonymous count).
let entry = '';
try { entry = decodeURIComponent(location.hash.slice(1)); } catch (e) {}
show();
if (typeof COUNT !== 'undefined' && !editing()) COUNT.open(!entry || /^(home|edit|count|nocount)$/.test(entry) ? 'app' : bySlug[entry] || sameSurah(entry) ? 'story' : /^kids(\/|$)/.test(entry) ? 'kids' : 'sec', knownDevice, st.days[st.days.length - 1]);
})();
