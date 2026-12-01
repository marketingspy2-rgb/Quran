// قصص الأنبياء: one prophet or Quranic story gathered from every surah that tells it.
// The section is self-contained: it adds its own tab and screens to the page, keeps its own saved progress,
// and loads its data (prophets/index.json, one HTML file per chapter, quran/N.json for the verse sheet) on demand.
// app.js only asks it which screen a link belongs to (route) and tells it when a screen is shown (show).
const Prophets = (() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const E = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => E[c]);
const VIEWS = ['prophets', 'pduas', 'pstory', 'pread'];

// ---------- look: a palette and a motif per story, drawn by art.js ----------
const LOOK = {
  adam: ['rise', '#12261C', '#3C7A52', '#F2E3B3'], idris: ['stars', '#0C1230', '#3B4FA0', '#F4E7B0'], nuh: ['waves', '#06203A', '#1F6E9C', '#DDF1F7'],
  hud: ['dots', '#3A2413', '#B9793A', '#F6DFA8'], salih: ['hills', '#3B1712', '#B4533A', '#F7D2A8'], ibrahim: ['rays', '#1B1236', '#6A4BB0', '#FBE2A0'],
  lut: ['quake', '#2A1414', '#8E3B3B', '#F3C9A0'], shuayb: ['bars', '#1F2A22', '#6E8B4E', '#F2E6B8'], ismail: ['one', '#2B1D12', '#B98A4A', '#FFF0CF'],
  'ishaq-yaqub': ['orbit', '#101A33', '#41679E', '#F1E3BE'], yusuf: ['stars', '#161033', '#5B3FA8', '#FFD98A'], ayyub: ['rings', '#0E2B2B', '#2F8C84', '#E3F5EA'],
  dhulkifl: ['one', '#1E2430', '#5E6F8C', '#EDEFF5'], yunus: ['waves', '#04141F', '#145A6B', '#BFEDE6'], musa: ['split', '#0A1B33', '#2D6FA3', '#FBE9B5'],
  'bani-israil': ['path', '#3A2A18', '#C08B4C', '#FBEBC6'], 'musa-khidr': ['halves', '#0F2A33', '#2F7F8F', '#F0E6C2'], ilyas: ['hills', '#18261F', '#4F8266', '#EFE9C9'],
  alyasa: ['rise', '#25203A', '#6E63A8', '#EFE6F6'], dawud: ['hills', '#22252B', '#6B7686', '#F4D9A0'], sulayman: ['rope', '#122B26', '#2E8F74', '#FBE6A6'],
  'zakariyya-yahya': ['rise', '#2A1F2E', '#8A5D94', '#F6E3EE'], maryam: ['dawn', '#2A1B33', '#B0647E', '#FBE0C8'], isa: ['one', '#102733', '#3F8FA6', '#F5F1DC'],
  'muhammad-makkah': ['stars', '#0D1322', '#35507A', '#F8E7B6'], 'muhammad-madinah': ['dawn', '#11261D', '#2F8A5F', '#FBEFC2'],
  'ashab-al-kahf': ['moon', '#12142B', '#44508C', '#EDE6CF'], 'dhul-qarnayn': ['bars', '#2A1D14', '#A2623A', '#F5D7A6'], qarun: ['dots', '#2B2108', '#B8922E', '#FFE89A'],
  luqman: ['one', '#1F2A1C', '#62864F', '#F3EDCB'], 'sahib-al-jannatayn': ['rise', '#14291A', '#4F9A55', '#F3EBB5'], 'ashab-al-jannah': ['dawn', '#1E2A16', '#7C9A3F', '#FBE7AE'],
  'ashab-al-qaryah': ['path', '#2A1C22', '#9A5870', '#F6DFD0'], 'mumin-al-firawn': ['rays', '#231A10', '#B07A35', '#FCE9BC'], 'ashab-al-ukhdud': ['quake', '#2B0F0A', '#C2481F', '#FFC98A'],
  'ashab-al-fil': ['dots', '#20262B', '#59788A', '#F0E2C0'], saba: ['waves', '#16301F', '#4B9A63', '#F2E9B8'], 'ashab-as-sabt': ['waves', '#0C2233', '#3A7CA0', '#E4EEF0'],
  'ihya-al-mawta': ['spiral', '#132016', '#4E8A58', '#F3F0CC'], 'harut-marut': ['orbit', '#1A1028', '#6A3F8F', '#E9D7F2'], 'qisas-qasira': ['bars', '#1C2330', '#5A6E94', '#F0E7CF'],
};
const artNo = {};
Object.keys(LOOK).forEach((id, i) => { const [m, ...p] = LOOK[id]; artNo[id] = 1000 + i; ART[1000 + i] = { m, p }; });
const art = id => artSVG(artNo[id] || 1099, 'p-' + id);

// ---------- places (pins on the map) ----------
// named: the Quran names the place itself. The rest are where the mufassirin put the story.
const PLACES = {
  makkah:  { n: 'مكة', lon: 39.83, lat: 21.42, named: 1, dx: 8, dy: 4, note: 'مذكورة بالاسم في القرآن: «مكة» في سورة الفتح، و«بكة» في آل عمران.' },
  madinah: { n: 'المدينة', lon: 39.61, lat: 24.47, named: 1, dx: 8, dy: 4, note: 'مذكورة بالاسم في القرآن: «المدينة» في التوبة، و«يثرب» في الأحزاب.' },
  misr:    { n: 'مصر', lon: 31.2, lat: 29.9, named: 1, dx: 8, dy: 4, note: 'مذكورة بالاسم في القرآن، في يونس ويوسف والزخرف.' },
  sina:    { n: 'الطور', lon: 33.97, lat: 28.54, named: 1, dx: 6, dy: 14, note: 'طور سيناء مذكور بالاسم في القرآن، في سورة المؤمنون والتين.' },
  madyan:  { n: 'مدين', lon: 35.2, lat: 28.3, named: 1, dx: -8, dy: 7, a: 'end', note: 'مدين مذكورة بالاسم في القرآن. وموقعها شمال غرب الجزيرة على قول أهل التفسير والبلدان.' },
  hijr:    { n: 'الحِجر', lon: 37.95, lat: 26.79, named: 1, dx: -8, dy: 5, a: 'end', note: 'الحِجر مذكور بالاسم في سورة الحجر، وهو ديار ثمود.' },
  ahqaf:   { n: 'الأحقاف', lon: 51.2, lat: 18.4, named: 1, dx: 0, dy: -9, a: 'middle', note: 'الأحقاف مذكورة بالاسم في سورة الأحقاف. وتحديد مكانها على قول المفسرين.' },
  saba:    { n: 'سبأ', lon: 45.33, lat: 15.46, named: 1, dx: 8, dy: 4, note: 'سبأ مذكورة بالاسم في القرآن، في النمل وسبأ.' },
  quds:    { n: 'الأرض المقدسة', lon: 35.23, lat: 31.78, named: 1, dx: 8, dy: 2, note: 'القرآن ذكر «الأرض المقدسة» في المائدة و«المسجد الأقصى» في الإسراء.' },
  iraq:    { n: 'بابل', lon: 44.42, lat: 32.54, named: 1, dx: 8, dy: 4, note: 'بابل مذكورة بالاسم في سورة البقرة. وأرض قوم إبراهيم عليه السلام هنا على قول المفسرين.' },
  ninawa:  { n: 'نينوى', lon: 43.15, lat: 36.36, named: 0, dx: 8, dy: 4, note: 'القرآن ما سمّى المكان. نينوى على قول المفسرين.' },
  sadum:   { n: 'قرى قوم لوط', lon: 35.5, lat: 30.95, named: 0, dx: -8, dy: 6, a: 'end', note: 'القرآن ما سمّى القرى. وموقعها عند البحر الميت على قول المفسرين.' },
  judi:    { n: 'الجودي', lon: 42.4, lat: 37.35, named: 1, dx: -8, dy: 4, a: 'end', note: 'الجودي مذكور بالاسم في سورة هود. وتحديد مكانه على قول المفسرين.' },
  sham:    { n: 'الشام', lon: 36.5, lat: 33.6, named: 0, dx: -8, dy: 4, a: 'end', note: 'القرآن قال «الأرض التي باركنا فيها»، وهي الشام على قول المفسرين.' },
  yaman:   { n: 'اليمن', lon: 44.2, lat: 14.1, named: 0, dx: -8, dy: 6, a: 'end', note: 'القرآن ما سمّى المكان. اليمن على قول المفسرين.' },
};

// ---------- saved state (this device only) ----------
const KEY = 'qisas-prophets-v1';
const ps = { p: {}, last: null, sel: null };
try { Object.assign(ps, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const saveNow = () => { try { localStorage.setItem(KEY, JSON.stringify(ps)); } catch (e) {} };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
const pk = (id, n) => id + '/' + n;
const prog = k => ps.p[k] || (ps.p[k] = { max: 0, pos: 0, done: false });
const chDone = (id, n) => !!(ps.p[pk(id, n)] && ps.p[pk(id, n)].done);
const doneCount = s => s.ch.filter((_, i) => chDone(s.id, i + 1)).length;
const storyDone = s => doneCount(s) === s.ch.length;
const nextCh = s => { const i = s.ch.findIndex((_, k) => !chDone(s.id, k + 1)); return i < 0 ? 1 : i + 1; };

function minutes(n) {
  if (n <= 1) return 'دقيقة';
  if (n === 2) return 'دقيقتين';
  if (n <= 10) return AR(n) + ' دقائق';
  if (n < 60) return AR(n) + ' دقيقة';
  const h = Math.floor(n / 60), m = Math.round((n % 60) / 5) * 5;
  return (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : AR(h) + ' ساعات') + (m ? ' و' + AR(m) + ' دقيقة' : '');
}
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n <= 10 ? AR(n) + ' ' + few : AR(n) + ' ' + many;
const ORDW = ['', 'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر', 'التاسع عشر', 'العشرون'];
const chName = n => 'الفصل ' + (ORDW[n] || AR(n));
const WLABEL = { main: 'قصة كاملة', scene: 'مشهد', mention: 'ذكر' };
const CHEV = '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg>';

// ---------- the screens (added to the page once) ----------
$('tabs').insertAdjacentHTML('beforeend', '<a href="#prophets" data-tab="prophets"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="18" r="2"/><circle cx="12" cy="8" r="2"/><circle cx="19" cy="15" r="2"/><path d="M6.2 16.4l4.6-6.8M13.8 9.2l3.6 4.4"/></svg><span>الأنبياء</span></a>');
$('tabs').insertAdjacentHTML('beforebegin', `
<section class="view tabbed" id="prophets" hidden>
  <header class="top"><div><p class="hello">من آدم إلى محمد ﷺ</p><h1 class="h-title">قصص الأنبياء</h1></div></header>
  <div id="pHome"></div>
</section>
<section class="view tabbed" id="pduas" hidden>
  <a class="p-back" href="#prophets"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>قصص الأنبياء</a>
  <header class="top"><div><p class="hello">بنص القرآن، كلمة كلمة</p><h1 class="h-title">أدعية الأنبياء</h1></div></header>
  <div class="chips" id="pdChips"></div>
  <div id="pdList"></div>
  <p class="draft-note">الشرح مسودة، ولسه ما راجعه مختص شرعي. نص الدعاء من المصحف مباشرة.</p>
</section>
<article class="view" id="pstory" hidden>
  <div class="cover"><div class="cover-art" id="psArt"></div><div class="cover-shade"></div>
    <div class="cover-text"><p class="cover-kicker" id="psKicker"></p><h1 class="p-title" id="psTitle"></h1><p class="cover-sub" id="psSub"></p><div class="cover-chips" id="psChips"></div></div></div>
  <div class="sheet-body"><div class="p-wrap" id="psBody"></div></div>
  <div class="topbar" id="psTop"><a class="round" href="#prophets" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a><p class="topbar-title" id="psTopT"></p><button class="round" id="psShare" type="button" aria-label="شارك"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg></button></div>
</article>
<article class="view" id="pread" hidden>
  <div class="cover"><div class="cover-art" id="prArt"></div><div class="cover-shade"></div>
    <div class="cover-text"><p class="cover-kicker" id="prKicker"></p><h1 class="p-ch-title" id="prTitle"></h1><p class="cover-sub" id="prSub"></p><div class="cover-chips" id="prChips"></div></div></div>
  <div class="sheet-body">
    <div id="prBody" class="prose"></div>
    <div class="finish" id="prAfter">
      <div class="finish-card"><div class="finish-art" id="prFinArt"></div><div class="finish-in"><div class="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><p class="finish-t" id="prDone"></p><p class="finish-s" id="prDoneSub"></p></div></div>
      <a class="next-card" id="prNext" href="#"><div class="next-art" id="prNextArt"></div><div class="next-in"><span class="kicker" id="prNextK"></span><span class="t" id="prNextT"></span><span class="s" id="prNextS"></span></div>${CHEV}</a>
      <div class="acts"><a class="btn primary" id="prAll" href="#">كل الفصول</a><a class="btn ghost" href="#prophets">قصص الأنبياء</a></div>
      <p class="p-draft">مسودة، ولسه ما راجعها مختص شرعي. الآيات من نص المصحف مباشرة، اضغط على أي آية وتشوف مكانها.</p>
    </div>
  </div>
  <div class="topbar" id="prTop"><a class="round" id="prBack" href="#prophets" aria-label="رجوع"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></a><p class="topbar-title" id="prTopT"></p><button class="round" id="prAa" type="button" aria-label="إعدادات القراءة"><span class="aa">Aa</span></button></div>
  <div class="dock" id="prDock"><div class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="ring-bg"/><circle cx="18" cy="18" r="15.5" class="ring-fg" id="prRing"/></svg></div><div class="dock-text"><span id="prPct">٠٪</span><span class="dock-left" id="prLeft"></span></div></div>
</article>
<div class="scrim soft" id="psScrim" hidden></div>
<div class="sheet pv-sheet" id="psSheet" role="dialog" aria-modal="true" aria-labelledby="pssT" hidden>
  <div class="grab"></div><button class="round g-x" id="pssX" type="button" aria-label="سكّر"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <p class="g-ref" id="pssK"></p><h2 class="pv-t" id="pssT"></h2><div class="pv-body" id="pssBody"></div>
</div>
<div class="scrim soft" id="pvScrim" hidden></div>
<div class="sheet pv-sheet" id="pvSheet" role="dialog" aria-modal="true" aria-labelledby="pvT" hidden>
  <div class="grab"></div><button class="round g-x" id="pvX" type="button" aria-label="سكّر"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
  <p class="g-ref" id="pvK"></p><h2 class="pv-t" id="pvT"></h2><div class="pv-body" id="pvBody"></div><div class="pv-foot" id="pvFoot"></div>
</div>`);
// A door to the section from the home screen.
// (Home no longer lists sections one by one; «قصص الأنبياء» is a door on the sections screen.)

// ---------- data ----------
let D = null, loading = null;
const byId = {};
function load() {
  if (D) return Promise.resolve(D);
  if (!loading) loading = fetch('prophets/index.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    D = d; d.stories.forEach((s, i) => { s.i = i; byId[s.id] = s; });
    D.prophets = d.stories.filter(s => s.kind === 'prophet'); D.others = d.stories.filter(s => s.kind !== 'prophet');
    return D;
  }).catch(e => { loading = null; throw e; });
  return loading;
}
const cache = {};
function getText(url) {
  if (!cache[url]) cache[url] = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }).catch(e => { delete cache[url]; throw e; });
  return cache[url];
}
const failed = el => { el.innerHTML = '<p class="p-err">ما قدرنا نفتح القسم. تأكد من الاتصال وجرّب مرة ثانية.</p>'; };

// ---------- routing ----------
let view = null, cur = null, curCh = 0;
function route(h) {
  if (h === 'prophets') return 'prophets';
  if (h === 'prophets/duas') return 'pduas';
  if (/^p\/[a-z-]+\/\d+$/.test(h)) return 'pread';
  if (/^p\/[a-z-]+$/.test(h)) return 'pstory';
  return null;
}
const deep = v => v === 'pstory' || v === 'pread';
function setInk(id) {
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  const ink = id && /^#[0-9a-f]{6}$/i.test(bg) ? inkFor(artNo[id], bg) : null;
  if (ink) root.style.setProperty('--ink', ink); else root.style.removeProperty('--ink');
}
function show(v, h) {
  closeVerses(); closeSurah();
  view = VIEWS.includes(v) ? v : null; cur = null; curCh = 0;
  if (!view) return;
  if (deep(v)) document.querySelectorAll('#tabs a').forEach(a => a.classList.remove('on'));
  else document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === 'prophets'));
  const parts = h.split('/');
  if (v === 'pstory' || v === 'pread') { cur = parts[1]; curCh = +parts[2] || 0; setInk(cur); }
  document.title = 'قصص الأنبياء · قصص السور';
  const target = v === 'prophets' ? $('pHome') : v === 'pduas' ? $('pdList') : v === 'pstory' ? $('psBody') : $('prBody');
  const mine = h;
  load().then(() => {
    if (decodeURIComponent(location.hash.slice(1)) !== mine) return;
    if (v === 'prophets') renderHome();
    else if (v === 'pduas') renderDuas();
    else if (!byId[cur]) { location.hash = 'prophets'; }
    else if (v === 'pstory') renderStory(byId[cur]);
    else if (curCh < 1 || curCh > byId[cur].ch.length) { location.hash = 'p/' + cur; }
    else openChapter(byId[cur], curCh);
  }).catch(() => failed(target));
}

// ---------- cards ----------
function storyCard(s) {
  const dn = doneCount(s), n = s.ch.length;
  let badge = '';
  if (dn === n) badge = '<span class="card-badge"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>';
  else if (n > 1) badge = `<span class="card-badge">${dn ? AR(dn) + '/' + AR(n) : count(n, 'فصل', 'فصلين', 'فصول', 'فصل')}</span>`;
  const bar = dn && dn < n ? `<span class="card-prog"><i style="width:${Math.round(dn / n * 100)}%"></i></span>` : '';
  return `<a class="card" href="#p/${s.id}"><span class="card-art">${art(s.id)}${badge}<span class="card-name">${esc(s.name)}</span>${bar}</span><span class="card-sub">${esc(s.tagline)}</span></a>`;
}
function upNext() {
  const last = ps.last && ps.last.split('/'), ls = last && byId[last[0]];
  if (ls && !storyDone(ls)) { const n = chDone(ls.id, +last[1]) ? nextCh(ls) : +last[1]; return { s: ls, n, k: 'كمّل من مكانك' }; }
  const s = D.prophets.find(x => !storyDone(x)) || D.others.find(x => !storyDone(x));
  if (!s) return null;
  return { s, n: nextCh(s), k: D.stories.some(x => doneCount(x)) ? 'اللي بعدها' : 'ابدأ من هنا' };
}

// ---------- home of the section ----------
function renderHome() {
  const up = upNext();
  let html = '';
  if (up) {
    const s = up.s, c = s.ch[up.n - 1], p = ps.p[pk(s.id, up.n)], pct = p && !p.done ? Math.round(p.max * 100) : 0;
    html += `<a class="hero" href="#p/${s.id}/${up.n}">${art(s.id)}<span class="hero-shade"></span><span class="hero-in">
      <span class="pill">${up.k}</span><span class="hero-t">${esc(s.name)}</span>
      <span class="hero-s">${chName(up.n)} من ${AR(s.ch.length)} · ${esc(c.t)}</span>
      ${pct > 3 ? `<span class="bar"><i style="width:${pct}%"></i></span>` : ''}
      <span class="hero-row"><span class="hero-go">${PLAY}${pct > 3 ? 'كمّل' : 'ابدأ القصة'}</span><span class="hero-meta">${minutes(c.min)}</span></span></span></a>`;
  } else {
    html += `<a class="hero" href="#prophets/duas">${art('muhammad-madinah')}<span class="hero-shade"></span><span class="hero-in"><span class="pill">ما شاء الله</span><span class="hero-t">خلصت القصص كلها</span><span class="hero-s">ترجع لأي قصة متى ما بغيت، أو مر على أدعية الأنبياء.</span></span></a>`;
  }
  html += `<p class="p-lead">القرآن ما حكى قصة النبي في مكان واحد. وزّعها على سور كثيرة، وكل سورة تاخذ منها اللي يخدم موضوعها. هنا نجمع لك القصة من كل السور بترتيب أحداثها، ونوريك ليش كل سورة حكتها بطريقتها.</p>`;

  // timeline
  const total = D.prophets.reduce((n, s) => n + s.min, 0) + D.others.reduce((n, s) => n + s.min, 0);
  html += `<section class="p-sec"><h2>الخط الزمني</h2><p class="p-d">${count(D.prophets.length, 'قصة', 'قصتين', 'قصص', 'قصة')} من آدم إلى محمد ﷺ. اسحب واختر.</p>
    <div class="tl" id="pTl">${D.prophets.map(s => `<button class="tl-node${storyDone(s) ? ' done' : ''}" type="button" data-id="${s.id}" aria-pressed="false"><span class="tl-dot">${art(s.id)}</span><span class="tl-name">${esc(s.name)}</span></button>`).join('')}</div>
    <div id="pTlCard"></div>
    <p class="tl-foot">الترتيب تقريبي على المشهور عند أهل العلم (وهو قريب من ترتيب ابن كثير في «قصص الأنبياء»). القرآن ما رتب الأنبياء بالسنين، وبعضهم ما نعرف زمنه بالضبط.</p></section>`;

  // map
  html += `<section class="p-sec"><h2>على الخريطة</h2><p class="p-d">وين صارت القصص. اضغط على أي نقطة.</p><div class="map" id="pMap">${mapSVG()}</div>
    <div class="map-key"><span><i></i>مذكور بالاسم في القرآن</span><span><i class="o"></i>على قول المفسرين</span></div>
    <div class="map-info" id="pMapInfo"></div></section>`;

  // the mushaf
  const per = {};
  for (const s of D.stories) for (const a of s.apps) (per[a.s] = per[a.s] || new Set()).add(s.id);
  let cells = '';
  for (let n = 1; n <= 114; n++) {
    const k = per[n] ? per[n].size : 0, h = !k ? '' : k === 1 ? 'h1' : k <= 3 ? 'h2' : k <= 7 ? 'h3' : 'h4';
    cells += `<button type="button" class="${h}" data-s="${n}" ${k ? '' : 'disabled'} aria-label="سورة ${esc(D.surahNames[n])}${k ? '، ' + count(k, 'قصة', 'قصتين', 'قصص', 'قصة') : ''}">${AR(n)}</button>`;
  }
  html += `<section class="p-sec"><h2>القصص في المصحف</h2><p class="p-d">كل مربع سورة. كل ما غمق اللون، كثرت القصص اللي فيها. اضغط على السورة وتشوف وش حكت وليش.</p><div class="mg" id="pMg">${cells}</div>
    <div class="mg-key"><span>قصة</span><i style="background:color-mix(in srgb,var(--brand) 22%,var(--surface))"></i><i style="background:color-mix(in srgb,var(--brand) 48%,var(--surface))"></i><i style="background:color-mix(in srgb,var(--brand) 76%,var(--surface))"></i><i style="background:var(--brand)"></i><span>أكثر من سبع قصص</span></div></section>`;

  if (D.duas.length) html += `<section class="p-sec"><a class="p-banner" href="#prophets/duas">${art('zakariyya-yahya')}<span class="p-banner-in"><span class="pill">${AR(D.duas.length)} دعاء</span><h2>أدعية الأنبياء</h2><p>وش قالوا لربهم في أصعب لحظاتهم، بنص القرآن، ومتى قالوه.</p></span></a></section>`;

  const row = (t, d, list) => list.length ? `<section class="shelf"><div class="shelf-h"><h2>${t}</h2></div><p class="shelf-d">${d}</p><div class="row">${list.map(storyCard).join('')}</div></section>` : '';
  html += row('قصص قرآنية', 'ناس وأقوام حكى القرآن قصتهم، غير الأنبياء', D.others);
  const going = D.stories.filter(s => doneCount(s) && !storyDone(s));
  html += row('بديتها', 'كمّل من وين وقفت', going);
  html += row('أطول القصص', 'القصص اللي أخذت أكبر مساحة في القرآن', D.stories.slice().sort((a, b) => b.min - a.min).slice(0, 8));
  html += row('على السريع', 'قصص تخلصها في جلسة وحدة', D.stories.filter(s => s.min <= 15));
  html += `<p class="draft-note">القصص مسودات، ولسه ما راجعها مختص شرعي. الآيات منقولة من نص المصحف مباشرة، وكل نقل عن مفسر أو حديث متحقق منه آليًا، والمصادر في آخر كل قصة. القسم كله ${minutes(total)} قراءة.</p>`;
  $('pHome').innerHTML = html;

  const sel = byId[ps.sel] && byId[ps.sel].kind === 'prophet' ? ps.sel : (up && up.s.kind === 'prophet' ? up.s.id : D.prophets[0].id);
  pick(sel, false);
  const firstPlace = Object.keys(PLACES).find(p => placeStories(p).length);
  if (firstPlace) pickPlace(byId[sel] && byId[sel].places[0] || firstPlace);
}
function pick(id, user) {
  const s = byId[id]; if (!s) return;
  ps.sel = id; if (user) save();
  let el = null;
  document.querySelectorAll('#pTl .tl-node').forEach(b => { const on = b.dataset.id === id; b.setAttribute('aria-pressed', String(on)); if (on) el = b; });
  const dn = doneCount(s), n = s.ch.length, idx = D.prophets.indexOf(s) + 1;
  const surahs = new Set(s.apps.map(a => a.s)).size;
  $('pTlCard').innerHTML = `<div class="tl-card"><a class="tl-art" href="#p/${s.id}" aria-hidden="true" tabindex="-1">${art(s.id)}</a><div class="tl-in">
    <p class="tl-k">${AR(idx)} من ${AR(D.prophets.length)}${s.people ? ' · ' + esc(s.people) : ''}</p><h3>${esc(s.title)}</h3><p class="tl-s">${esc(s.tagline)}</p>
    <div class="p-chips"><span>${count(surahs, 'سورة وحدة', 'سورتين', 'سور', 'سورة')}</span><span>${count(n, 'فصل', 'فصلين', 'فصول', 'فصل')}</span><span>${minutes(s.min)}</span>${dn ? `<span>خلصت ${AR(dn)} من ${AR(n)}</span>` : ''}</div>
    <a class="btn primary small" href="#p/${s.id}">${dn === n ? 'افتحها مرة ثانية' : dn ? 'كمّل القصة' : 'افتح القصة'}</a></div></div>`;
  if (el) { const box = $('pTl'), r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollBy({ left: r.left + r.width / 2 - (b.left + b.width / 2), behavior: user && !reduce ? 'smooth' : 'auto' }); }
}

// ---------- map ----------
const MX = lon => ((lon - 27) * 12).toFixed(1), MY = lat => ((39.5 - lat) * 12).toFixed(1);
const poly = pts => pts.map(([lon, lat], i) => (i ? 'L' : 'M') + MX(lon) + ' ' + MY(lat)).join('') + 'Z';
const line = pts => pts.map(([lon, lat], i) => (i ? 'L' : 'M') + MX(lon) + ' ' + MY(lat)).join('');
// A rough outline of the region, enough to place the stories. Seas are drawn over the land.
const SEAS = [
  [[24, 32], [25, 31.6], [27.2, 31.4], [29.9, 31.2], [31, 31.5], [32.3, 31.3], [33, 31.1], [34.3, 31.3], [34.75, 32], [35, 32.8], [35.5, 33.9], [35.9, 35.5], [36.2, 36.6], [34.6, 36.8], [32.5, 36.1], [30.6, 36.8], [29.1, 36.7], [28.2, 36.6], [27.4, 37], [27.2, 38.4], [26.7, 39.3], [26.2, 41], [24, 41]],
  [[32.5, 29.95], [32.6, 29], [33.3, 28], [33.9, 27.2], [34.9, 25], [35.5, 23.9], [37, 21], [37.2, 19.6], [38.6, 18], [39.5, 15.6], [41, 14.5], [42.7, 13], [43.3, 12.6], [43.5, 12.7], [43.25, 13.3], [42.95, 14.8], [42.55, 16.9], [41.1, 19.1], [39.2, 21.5], [38.05, 24.1], [36.5, 26.2], [35.7, 27.35], [34.9, 28], [34.98, 29.5], [34.86, 29.5], [34.4, 28.1], [34.25, 27.75], [33.6, 28.3], [33, 29], [32.68, 29.9]],
  [[43.4, 12.6], [45, 12.8], [48, 14], [49.1, 14.5], [52.2, 16.2], [54.1, 17], [55.5, 17.8], [57.7, 19.5], [58.6, 20.5], [59.8, 22.5], [58.6, 23.6], [57, 24.2], [56.35, 25.2], [56.4, 26.2], [56.6, 26.9], [57.1, 26.9], [57.3, 25.9], [57.8, 25.65], [60, 25.3], [62, 25.2], [62, 9], [51.1, 9], [51.3, 11.8], [49, 11.3], [47, 11.1], [45, 10.5], [43.6, 11.4], [43.2, 11.8]],
  [[56.4, 26.2], [56, 25.8], [55.3, 25.3], [54.4, 24.5], [52.6, 24.2], [51.6, 24.4], [51.55, 25.3], [51.25, 26.15], [50.8, 25.5], [50.75, 24.8], [50.2, 25.6], [50.1, 26.4], [49.65, 27], [48.6, 28.2], [48, 29.35], [48.6, 29.95], [49.6, 30.1], [50.8, 28.9], [52.6, 27.4], [54.5, 26.6], [56.3, 27.15], [56.6, 26.9]],
  [[49, 41], [48.9, 38.4], [49.9, 37.4], [51.5, 36.7], [53.9, 36.9], [53.7, 39], [53, 41]],
  [[35.45, 31.75], [35.6, 31.5], [35.55, 31.1], [35.4, 31.1], [35.42, 31.5]],
];
const RIVERS = [
  [[31.2, 31.4], [31.25, 30.05], [30.9, 28], [31.2, 27.2], [32.7, 26.1], [32.65, 25.7], [32.9, 24.1], [31.5, 22], [30.5, 19.4], [31.9, 18.1], [33.3, 19.5], [34, 17.7], [32.5, 15.6], [34.2, 11.5]],
  [[40.2, 37.9], [43.1, 36.35], [43.7, 34.6], [44.4, 33.3], [45.8, 32.5], [47.15, 31.85], [47.4, 31], [48.5, 30]],
  [[38.8, 38.9], [38, 37], [39, 35.95], [40.15, 35.3], [40.9, 34.45], [42.4, 34.1], [43.3, 33.4], [44.4, 32.5], [46.25, 31.05], [47.4, 31]],
];
const placeStories = p => D.stories.filter(s => s.places.includes(p));
function mapSVG() {
  let g = `<rect class="land" width="384" height="348"/>` + SEAS.map(s => `<path class="sea" d="${poly(s)}"/>`).join('') + RIVERS.map(r => `<path class="river" d="${line(r)}"/>`).join('');
  for (const [id, p] of Object.entries(PLACES)) {
    if (!placeStories(id).length) continue;
    const x = +MX(p.lon), y = +MY(p.lat);
    g += `<g class="pin${p.named ? '' : ' unnamed'}" data-p="${id}" tabindex="0" role="button" aria-label="${esc(p.n)}"><circle cx="${x}" cy="${y}" r="16" fill="transparent"/><circle class="halo" cx="${x}" cy="${y}" r="13"/><circle class="c" cx="${x}" cy="${y}" r="5"/><text x="${x - p.dx}" y="${y + p.dy}" text-anchor="${p.a === 'end' ? 'end' : p.a === 'middle' ? 'middle' : 'start'}">${esc(p.n)}</text></g>`;
  }
  return `<svg viewBox="0 0 384 348" role="img" aria-label="خريطة تقريبية لأماكن القصص">${g}</svg>`;
}
function pickPlace(id) {
  const p = PLACES[id]; if (!p || !$('pMapInfo')) return;
  const list = placeStories(id); if (!list.length) return;
  document.querySelectorAll('#pMap .pin').forEach(el => el.classList.toggle('on', el.dataset.p === id));
  $('pMapInfo').innerHTML = `<h3>${esc(p.n)}</h3><p>${esc(p.note)}</p><div class="p-links">${list.map(s => `<a href="#p/${s.id}"><i>${art(s.id)}</i>${esc(s.name)}</a>`).join('')}</div>`;
}

// ---------- a surah: which stories it tells, and why ----------
function openSurah(n) {
  const rows = [];
  for (const s of D.stories) for (const a of s.apps) if (a.s === n) rows.push({ s, a });
  rows.sort((x, y) => x.a.a - y.a.a);
  const note = D.surahNotes[n];
  $('pssK').textContent = count(new Set(rows.map(r => r.s.id)).size, 'قصة وحدة', 'قصتين', 'قصص', 'قصة') + ' في هالسورة';
  $('pssT').textContent = 'سورة ' + D.surahNames[n];
  $('pssBody').innerHTML = (note ? `<p class="ps-note">${esc(note.note)}</p>${note.src ? `<p class="ps-src">اعتمدنا على: ${esc(note.src)}</p>` : ''}` : '') +
    rows.map(({ s, a }) => `<div class="ps-row"><a href="#p/${s.id}">${esc(s.name)}</a><button type="button" data-r="${a.s}:${a.a}${a.b !== a.a ? '-' + a.b : ''}">${a.b !== a.a ? 'الآيات ' + AR(a.a) + '–' + AR(a.b) : 'الآية ' + AR(a.a)}</button><p>${esc(a.angle)}</p></div>`).join('') +
    (D.surahSlug[n] ? `<div class="ps-row"><a href="#${D.surahSlug[n]}">اقرأ قصة سورة ${esc(D.surahNames[n])} كاملة</a></div>` : '');
  $('pssBody').scrollTop = 0;
  $('psSheet').hidden = false; $('psScrim').hidden = false;
}
function closeSurah() { $('psSheet').hidden = true; $('psScrim').hidden = true; }

// ---------- the verses sheet: any reference, with its place in the mushaf ----------
const qcache = {};
const getSurah = n => qcache[n] || (qcache[n] = fetch(`quran/${n}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete qcache[n]; throw e; }));
const MAXV = 40;
async function openVerses(ref, mark) {
  const m = ref.match(/^(\d+):(\d+)(?:-(\d+))?$/); if (!m || !D) return;
  const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a;
  $('pvK').textContent = 'من المصحف';
  $('pvT').textContent = 'سورة ' + D.surahNames[s] + ' · ' + (b !== a ? 'الآيات ' + AR(a) + '–' + AR(b) : 'الآية ' + AR(a));
  $('pvBody').innerHTML = '<div class="skel" style="width:92%"></div><div class="skel" style="width:70%"></div>';
  $('pvFoot').innerHTML = '';
  $('pvSheet').hidden = false; $('pvScrim').hidden = false;
  let q;
  try { q = await getSurah(s); } catch (e) { $('pvBody').innerHTML = '<p>ما قدرنا نجيب الآيات. تأكد من الاتصال.</p>'; return; }
  let upto = Math.min(b, a + MAXV - 1);
  const draw = () => {
    let html = '<p>';
    for (let n = a; n <= upto; n++) {
      let t = esc(q.v[n - 1]);
      if (mark) { const k = esc(mark), i = t.indexOf(k); if (i >= 0) t = t.slice(0, i) + '<mark>' + k + '</mark>' + t.slice(i + k.length); }
      html += `<span class="v">${t}</span> <i class="an">${AR(n)}</i> `;
    }
    html += '</p>';
    if (upto < b) html += `<button class="btn ghost small" type="button" id="pvMore">كمّل الآيات (باقي ${AR(b - upto)})</button>`;
    $('pvBody').innerHTML = html;
    if (upto < b) $('pvMore').onclick = () => { upto = Math.min(b, upto + MAXV); draw(); };
  };
  draw(); $('pvBody').scrollTop = 0;
  const p1 = q.first + q.p[a - 1], p2 = q.first + q.p[b - 1];
  $('pvFoot').innerHTML = `<span>مصحف المدينة · ${p1 === p2 ? 'صفحة ' + AR(p1) : 'الصفحات ' + AR(p1) + '–' + AR(p2)}</span>` + (D.surahSlug[s] ? `<a class="btn ghost small" href="#${D.surahSlug[s]}">قصة سورة ${esc(D.surahNames[s])}</a>` : '');
}
function closeVerses() { $('pvSheet').hidden = true; $('pvScrim').hidden = true; }
$('pvX').onclick = closeVerses; $('pvScrim').onclick = closeVerses;
$('pssX').onclick = closeSurah; $('psScrim').onclick = closeSurah;
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('pvSheet').hidden) closeVerses(); else closeSurah(); } });
for (const id of ['pvSheet', 'psSheet']) { // swipe down on the handle area to close
  const sh = $(id); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { if (e.target.closest('.pv-body') && e.target.closest('.pv-body').scrollTop > 0) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0 && !e.target.closest('.pv-body')) sh.style.transform = `translateY(${dy}px)`; }, { passive: true });
  sh.addEventListener('touchend', e => { if (y0 != null && dy > 80 && !e.target.closest('.pv-body')) (id === 'pvSheet' ? closeVerses : closeSurah)(); sh.style.transform = ''; y0 = null; });
}
// Any element that carries a reference opens the sheet.
document.addEventListener('click', e => {
  const el = e.target.closest('[data-r]');
  if (!el || !view || !getSelection().isCollapsed) return;
  const v = el.classList.contains('pv') && !el.querySelector('.an') && el.dataset.part !== '0' ? el.textContent : el.dataset.mark || '';
  openVerses(el.dataset.r, v);
});
document.addEventListener('keydown', e => {
  const el = e.target.closest && e.target.closest('.pv[data-r]');
  if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.click(); }
});
$('pHome').addEventListener('click', e => {
  const n = e.target.closest('.tl-node'); if (n) return pick(n.dataset.id, true);
  const p = e.target.closest('.pin'); if (p) return pickPlace(p.dataset.p);
  const c = e.target.closest('#pMg button'); if (c) return openSurah(+c.dataset.s);
});
$('pHome').addEventListener('keydown', e => { const p = e.target.closest && e.target.closest('.pin'); if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickPlace(p.dataset.p); } });

// ---------- one story: its chapters, where it comes in the mushaf, and why ----------
let showAllApps = false;
function renderStory(s) {
  const n = s.ch.length, dn = doneCount(s), nx = nextCh(s), surahs = new Set(s.apps.map(a => a.s)).size;
  const idx = s.kind === 'prophet' ? D.prophets.indexOf(s) + 1 : 0;
  $('psArt').innerHTML = art(s.id);
  $('psKicker').textContent = (idx ? 'قصص الأنبياء · ' + AR(idx) + ' من ' + AR(D.prophets.length) : 'قصص قرآنية') + (s.people ? ' · ' + s.people : '');
  $('psTitle').textContent = s.title; $('psTopT').textContent = s.name;
  $('psSub').textContent = s.tagline;
  $('psChips').innerHTML = `<span class="pill">${minutes(s.min)}</span>${s.count ? `<span class="pill">الاسم ورد ${count(s.count, 'مرة', 'مرتين', 'مرات', 'مرة')}</span>` : ''}`;
  document.title = s.title + ' · قصص الأنبياء';

  let html = `<div class="stats p-stats"><div class="stat"><b>${AR(s.apps.length)}</b><span>موضع في القرآن</span></div><div class="stat"><b>${AR(surahs)}</b><span>سورة</span></div><div class="stat"><b>${AR(n)}</b><span>فصل</span></div><div class="stat"><b>${AR(s.verses)}</b><span>استشهاد بآية</span></div></div>
    <a class="btn primary p-go" href="#p/${s.id}/${nx}">${dn === n ? 'اقرأها من جديد' : dn || (ps.p[pk(s.id, nx)] && ps.p[pk(s.id, nx)].max > 0.03) ? 'كمّل: ' + chName(nx) : 'ابدأ القصة'}</a>`;

  html += `<h2 class="p-h">الفصول</h2><p class="p-hd">القصة بترتيب أحداثها، وكل فصل يجمع المشهد من كل السور اللي حكته.</p>`;
  s.ch.forEach((c, i) => {
    const k = i + 1, p = ps.p[pk(s.id, k)], done = p && p.done, going = p && !done && p.max > 0.03;
    html += `<a class="ch${done ? ' done' : k === nx && dn < n ? ' next' : ''}" href="#p/${s.id}/${k}"><span class="ch-n">${done ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : AR(k)}</span><span class="ch-in"><span class="ch-t">${esc(c.t)}</span>${c.d ? `<span class="ch-d">${esc(c.d)}</span>` : ''}<span class="ch-m">${minutes(c.min)}</span>${going ? `<span class="ch-bar"><i style="width:${Math.round(p.max * 100)}%"></i></span>` : ''}</span></a>`;
  });

  // where it comes in the mushaf
  const w = {};
  for (const a of s.apps) { const r = { mention: 1, scene: 2, main: 3 }; if (!w[a.s] || r[a.w] > r[w[a.s]]) w[a.s] = a.w; }
  let fp = ''; for (let k = 1; k <= 114; k++) fp += `<i class="${w[k] || ''}"></i>`;
  const order = { main: 0, scene: 1, mention: 2 };
  const apps = s.apps.slice().sort((x, y) => order[x.w] - order[y.w] || x.s - y.s || x.a - y.a);
  const LIMIT = 6, shown = showAllApps ? apps : apps.slice(0, LIMIT);
  html += `<h2 class="p-h">وين جت في المصحف، وليش</h2><p class="p-hd">${surahs === 1 ? 'القصة جت في سورة وحدة.' : `القصة موزعة على ${count(surahs, 'سورة', 'سورتين', 'سور', 'سورة')}، وكل سورة أخذت منها اللي يخدم موضوعها.`} اضغط على الموضع وتطلع لك آياته.</p>
    <div class="fp" aria-hidden="true">${fp}</div><div class="fp-x"><span>الفاتحة</span><span>بصمة القصة في المصحف</span><span>الناس</span></div>` +
    shown.map(a => `<div class="ap ${a.w}"><button class="ap-h" type="button" data-r="${a.s}:${a.a}${a.b !== a.a ? '-' + a.b : ''}"><span class="ap-s">${esc(D.surahNames[a.s])}</span><span class="ap-a">${a.b !== a.a ? AR(a.a) + '–' + AR(a.b) : AR(a.a)} · صفحة ${AR(a.page)}</span><span class="ap-w">${WLABEL[a.w]}</span></button><p class="ap-angle">${esc(a.angle)}</p></div>`).join('') +
    (apps.length > LIMIT && !showAllApps ? `<button class="btn ghost small ap-more" type="button" id="psMore">اعرض كل المواضع (${AR(apps.length)})</button>` : '');

  if (s.compare.length) html += `<h2 class="p-h">نفس المشهد، بكلمات مختلفة</h2><p class="p-hd">القرآن يعيد المشهد في سورة ثانية ويغيّر كلمة. والتغيير له سبب.</p><div class="cmps">` +
    s.compare.map(c => `<div class="cmp"><h3>${esc(c.title)}</h3>${c.items.map(it => `<button class="cmp-it" type="button" data-r="${it.r}" data-mark="${it.part ? esc(it.text) : ''}"><span class="cmp-l">${esc(it.label)}</span><span class="v">${esc(it.text)}</span></button>`).join('')}<p class="cmp-n">${esc(c.note)}</p></div>`).join('') + `</div>`;

  if (s.places.length || s.placeNote) html += `<h2 class="p-h">المكان</h2><div class="p-place">${s.places.length ? `<b>${s.places.map(p => esc(PLACES[p].n)).join('، ')}</b><br>` : ''}${esc(s.placeNote || 'القرآن ما حدد المكان.')}</div>`;
  if (s.related.length) html += `<h2 class="p-h">قصص مرتبطة</h2>` + s.related.map(r => { const o = byId[r.id]; return `<a class="rel" href="#p/${o.id}"><span class="rel-art">${art(o.id)}</span><span class="rel-in"><span class="rel-t">${esc(o.name)}</span><span class="rel-s">${esc(r.why)}</span></span>${CHEV}</a>`; }).join('');
  html += `<details class="sources"><summary>المصادر <span>· مسودة، لسه ما راجعها مختص شرعي</span></summary><ul>${s.sources.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>
    <p class="p-draft">الآيات منقولة من نص المصحف مباشرة. وكل كلام بين «» منقول بنصه من التفسير أو من الصحيحين ومتحقق منه آليًا.</p>`;
  $('psBody').innerHTML = html;
  const more = $('psMore'); if (more) more.onclick = () => { showAllApps = true; const y = scrollY; renderStory(s); scrollTo(0, y); };
}
$('psShare').onclick = async () => {
  const s = byId[cur]; if (!s) return;
  const url = location.href.split('#')[0] + '#p/' + s.id;
  if (typeof SHARE !== 'undefined') return SHARE.open({ k: 'title', label: 'قصص الأنبياء', title: s.title, text: s.tagline, link: 'p/' + s.id, src: 'قصص الأنبياء، قصص السور', id: 'p' + s.id, plain: { title: s.title, text: s.title + ': ' + s.tagline, url } });
  if (navigator.share) { try { await navigator.share({ title: s.title, text: s.title + ': ' + s.tagline, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); } catch (e) {}
};

// ---------- reading a chapter ----------
let coverH = 0;
async function openChapter(s, n) {
  const c = s.ch[n - 1], k = pk(s.id, n), p = prog(k), resumeAt = p.done ? 0 : p.pos;
  ps.last = k; save();
  $('prArt').innerHTML = art(s.id); $('prFinArt').innerHTML = art(s.id);
  $('prKicker').textContent = s.name + ' · ' + chName(n) + ' من ' + AR(s.ch.length);
  $('prTitle').textContent = c.t; $('prTopT').textContent = s.name + ' · ' + AR(n) + '/' + AR(s.ch.length);
  $('prSub').textContent = c.d || '';
  $('prChips').innerHTML = `<span class="pill">${minutes(c.min)}</span>`;
  $('prBack').href = '#p/' + s.id; $('prAll').href = '#p/' + s.id;
  document.title = c.t + ' · ' + s.name;
  const body = $('prBody');
  body.classList.add('loading');
  body.innerHTML = Array.from({ length: 7 }, (_, i) => `<div class="skel" style="width:${[96, 88, 92, 70, 94, 84, 60][i]}%"></div>`).join('');
  $('prAfter').classList.toggle('done', p.done);
  $('prDone').textContent = n === s.ch.length ? 'خلصت قصة ' + s.name : 'خلصت ' + chName(n);
  $('prDoneSub').textContent = '';
  const nx = $('prNext');
  if (n < s.ch.length) {
    const d = s.ch[n]; nx.hidden = false; nx.href = `#p/${s.id}/${n + 1}`;
    $('prNextArt').innerHTML = art(s.id); $('prNextK').textContent = chName(n + 1); $('prNextT').textContent = d.t; $('prNextS').textContent = d.d || minutes(d.min);
  } else {
    const list = s.kind === 'prophet' ? D.prophets.concat(D.others) : D.others, o = list[list.indexOf(s) + 1];
    nx.hidden = !o;
    if (o) { nx.href = '#p/' + o.id; $('prNextArt').innerHTML = art(o.id); $('prNextK').textContent = 'القصة اللي بعدها'; $('prNextT').textContent = o.name; $('prNextS').textContent = o.tagline; }
  }
  updateDock();
  let html;
  try { html = await getText(`prophets/${s.id}-${n}.html`); }
  catch (e) { if (cur === s.id && curCh === n) { body.classList.remove('loading'); body.innerHTML = '<p>ما قدرنا نفتح الفصل. تأكد من الاتصال وجرّب مرة ثانية.</p>'; } return; }
  if (cur !== s.id || curCh !== n || view !== 'pread') return;
  body.innerHTML = html;
  body.classList.remove('loading');
  if (resumeAt > 0.01) requestAnimationFrame(() => scrollTo(0, resumeAt * (root.scrollHeight - root.clientHeight)));
  updateDock();
}
function updateDock() {
  const s = byId[cur]; if (!s || view !== 'pread') return;
  const c = s.ch[curCh - 1], f = Math.min(1, root.scrollTop / Math.max(1, root.scrollHeight - root.clientHeight));
  $('prRing').style.strokeDashoffset = (97.4 * (1 - f)).toFixed(1);
  const pct = Math.round(f * 100);
  $('prPct').textContent = pct ? AR(pct) + '٪' : minutes(c.min);
  const left = Math.ceil(c.min * (1 - f));
  $('prLeft').textContent = chDone(s.id, curCh) ? 'خلصته' : !pct ? 'قراءة' : left <= 0 ? 'وصلت للنهاية' : 'باقي ' + minutes(left);
}
function finish(s, n) {
  const p = prog(pk(s.id, n)); if (p.done) return;
  p.done = true; p.max = 1; saveNow();
  $('prDoneSub').textContent = storyDone(s) ? `خلصت فصولها كلها · ${AR(D.stories.filter(storyDone).length)} من ${AR(D.stories.length)} قصة` : `${AR(doneCount(s))} من ${AR(s.ch.length)} فصول`;
  $('prAfter').classList.add('done');
  if (window.qisasConfetti && (storyDone(s) || n === 1)) window.qisasConfetti(LOOK[s.id].slice(1).concat(['#ffffff']));
  updateDock();
}
let lastY = 0;
function onScroll() {
  if (view === 'pstory') { if (!coverH) coverH = $('pstory').querySelector('.cover').offsetHeight; $('psTop').classList.toggle('solid', scrollY > coverH - 70); return; }
  if (view !== 'pread') return;
  if (!coverH) coverH = $('pread').querySelector('.cover').offsetHeight;
  const y = scrollY;
  if (!reduce && y < coverH) $('prArt').style.transform = `translateY(${(y * 0.35).toFixed(1)}px)`;
  $('prTop').classList.toggle('solid', y > coverH - 70);
  // like the surah stories: the dock steps aside while reading down, and comes back on the way up or at the end
  const atEnd = y + innerHeight > root.scrollHeight - 40;
  if (y > lastY + 6 && y > coverH && !atEnd) $('prDock').classList.add('tuck');
  else if (y < lastY - 6 || atEnd || y < coverH) $('prDock').classList.remove('tuck');
  lastY = y;
  updateDock();
  const s = byId[cur];
  if (!s || $('prBody').classList.contains('loading')) return;
  const p = prog(pk(cur, curCh)), f = root.scrollTop / Math.max(1, root.scrollHeight - root.clientHeight);
  p.pos = f; if (f > p.max) p.max = f;
  if (!p.done && $('prAfter').getBoundingClientRect().top < innerHeight * 0.72) finish(s, curCh);
  save();
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('hashchange', () => { coverH = 0; showAllApps = false; $('psTop').classList.remove('solid'); $('prTop').classList.remove('solid'); $('prArt').style.transform = ''; });
addEventListener('pagehide', saveNow);
$('prAa').onclick = () => $('aa').click();
$('themes').addEventListener('click', () => setTimeout(() => { if (cur) setInk(cur); }, 0));

// ---------- supplications ----------
let duaWho = 'all';
function renderDuas() {
  const who = [...new Set(D.duas.map(d => d.who))];
  $('pdChips').innerHTML = `<button class="chip" type="button" data-w="all" aria-selected="${duaWho === 'all'}">الكل</button>` + who.map(w => `<button class="chip" type="button" data-w="${w}" aria-selected="${w === duaWho}">${esc(byId[w].name)}</button>`).join('');
  let html = '', last = null;
  for (const d of D.duas) {
    if (duaWho !== 'all' && d.who !== duaWho) continue;
    if (d.who !== last) { html += `<h2 class="dua-g"><i>${art(d.who)}</i><a href="#p/${d.who}">${esc(byId[d.who].name)}</a></h2>`; last = d.who; }
    html += `<div class="dua"><p class="dua-w">${esc(d.when)}</p><button class="dua-t" type="button" data-r="${d.r}" data-mark="${esc(d.text)}">${esc(d.text)}</button>${d.note ? `<p class="dua-n">${esc(d.note)}</p>` : ''}<div class="dua-f"><span>${esc(d.label)}</span><button type="button" class="dua-c" data-t="${esc(d.text)}" data-l="${esc(d.label)}">انسخ</button></div></div>`;
  }
  $('pdList').innerHTML = html;
}
$('pdChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; duaWho = b.dataset.w; renderDuas(); scrollTo(0, 0); });
$('pdList').addEventListener('click', async e => {
  const b = e.target.closest('.dua-c'); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.t + ' [' + b.dataset.l + ']'); b.textContent = 'انتسخ'; setTimeout(() => { b.textContent = 'انسخ'; }, 1600); } catch (err) {}
});

return { views: VIEWS, route, show, deep };
})();
