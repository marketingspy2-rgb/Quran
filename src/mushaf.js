// «مع المصحف»: the whole Quran read page by page with the Madinah mushaf, a second way of reading beside the surah
// stories. MUSHAF (built from content/pages) has one entry per mushaf page, page 1 to 604, and MUSHAF_START the page
// each surah begins on. app.js reads a page like any story (it has pg, and m: 1); this file draws the index screen
// (#mushaf), the doors to it on home and in the library, and the reader's labels for a page (juz, its surahs).
// The English edition has no mushaf pages, so MUSHAF_UI is undefined there and every door stays out.
const MUSHAF_UI = (() => {
'use strict';
if (typeof MUSHAF === 'undefined' || !Array.isArray(MUSHAF) || !MUSHAF.length) return undefined;
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// (the build leaves the title out of the page list: it is always «السورة: صفحة N»)
for (const p of MUSHAF) p.title = p.name + ': صفحة ' + AR(p.pg);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = id => document.getElementById(id);
let api = { isDone: () => false, last: () => null, storyOf: () => null, toast: () => {} };
const PKEY = 'qisas-mpage', SKEY = 'qisas-saved';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
// «محفوظاتي»: explanations the reader kept, newest first: [{ k: '59:5', pg: 546, at, v: verse words, t: first lines }]
const saved = () => { try { const a = JSON.parse(lsGet(SKEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const savedLabel = n => n === 1 ? 'شرح آية وحدة حفظته' : n === 2 ? 'شرح آيتين حفظتهم' : AR(n) + (n <= 10 ? ' آيات حفظت شرحها' : ' آية حفظت شرحها');
// (indexed at init, after src/platform.js has taken out the pages of any surah the admin hid)
const byPg = {}, JUZ = {}, NAMES = {};
const START = typeof MUSHAF_START !== 'undefined' ? MUSHAF_START : [];
function index() {
  for (const p of MUSHAF) {
    byPg[p.pg] = p;
    (JUZ[p.juz] = JUZ[p.juz] || []).push(p);
    NAMES[p.num] = p.name; for (const a of p.also || []) NAMES[a.num] = a.name;
  }
}
// The page a surah begins on (or, if that page is not written, the first page filed under it).
const pageOfSurah = num => byPg[START[num - 1]] || MUSHAF.find(p => p.num === num || (p.also || []).some(a => a.num === num)) || null;
const namesOf = p => [p.name].concat((p.also || []).map(a => a.name));
const pagesLabel = n => n === 1 ? 'صفحة وحدة' : n === 2 ? 'صفحتين' : n <= 10 ? AR(n) + ' صفحات' : AR(n) + ' صفحة';
const doneCount = list => list.filter(p => api.isDone(p.slug)).length;
// Where the reader is: the last page opened (unless finished, then the one after it), else page 1.
function resume() {
  const lp = +lsGet(PKEY) || 0;
  if (lp && byPg[lp]) return { p: byPg[lp], k: 'كمّل من مكانك' };
  const l = api.last() && MUSHAF.find(p => p.slug === api.last());
  if (!l) return { p: MUSHAF[0], k: 'ابدأ من أول المصحف', fresh: true };
  if (!api.isDone(l.slug)) return { p: l, k: 'كمّل من مكانك' };
  const nx = MUSHAF[MUSHAF.indexOf(l) + 1];
  return nx ? { p: nx, k: 'الصفحة اللي بعدها' } : { p: l, k: 'خلصت المصحف' };
}

// ---------- the doors: home and library ----------
function door(el, where) {
  if (!el) return;
  const r = resume(), n = doneCount(MUSHAF);
  el.innerHTML = `<a class="ms-door${where === 'lib' ? ' lib' : ''}" href="#mushaf">
    <span class="ms-door-pages" aria-hidden="true"><i></i><i></i><i><b>${AR(r.p.pg)}</b></i></span>
    <span class="ms-door-in"><b>اقرأ مع مصحفك، صفحة صفحة</b>
    <small>${r.fresh ? 'صفحات مصحف المدينة كما هي، واضغط مطوّل على أي آية يطلع لك شرحها.' : `${r.k}: صفحة ${AR(r.p.pg)}، ${esc(namesOf(r.p).join(' و'))}${n ? ` · قريت ${AR(n)} من ٦٠٤` : ''}`}</small></span></a>`;
}

// ---------- the index screen (#mushaf) ----------
function show(el) {
  if (!el) return;
  const r = resume(), n = doneCount(MUSHAF), pct = Math.round(n / MUSHAF.length * 100);
  const juz = Object.keys(JUZ).map(Number).sort((a, b) => a - b);
  el.innerHTML = `<header class="top"><h1 class="h-title">مع المصحف</h1></header>
  <div class="ms-intro"><p>صفحات مصحف المدينة كما هي. اضغط مطوّل على أي آية ويطلع لك شرحها، واسحب يمين ويسار تقلّب الصفحات.</p></div>
  <a class="ms-go" href="#m${r.p.pg}"><span class="ms-go-pg" aria-hidden="true">${AR(r.p.pg)}</span><span><span class="pill">${r.k}</span><b>صفحة ${AR(r.p.pg)}</b><small>${esc(namesOf(r.p).map(x => 'سورة ' + x).join('، '))} · ${esc(r.p.sub)}</small></span></a>
  <form class="ms-jump" id="msJump"><label for="msPg">افتح صفحة</label><input id="msPg" type="text" inputmode="numeric" autocomplete="off" placeholder="١ إلى ٦٠٤" aria-describedby="msErr"><button class="btn primary small" type="submit">افتح</button><p class="ms-err" id="msErr" aria-live="polite"></p></form>
  ${saved().length ? `<a class="ms-saved-link" href="#mahfuzat"><b>محفوظاتي</b><small>${savedLabel(saved().length)}</small></a>` : ''}
  ${n ? `<div class="ms-prog"><div class="ms-prog-h"><b>قريت ${AR(n)} من ٦٠٤ صفحة</b><span>${pct ? AR(pct) + '٪' : ''}</span></div><span class="bar"><i style="width:${pct}%"></i></span></div>` : ''}
  <h2 class="grp">الأجزاء</h2>
  <div class="ms-juz">${juz.map(j => {
    const list = JUZ[j], d = doneCount(list), t = list.find(p => !api.isDone(p.slug)) || list[0];
    return `<a class="ms-j${d === list.length ? ' done' : ''}" href="#m${t.pg}"><b>الجزء ${AR(j)}</b><small>صفحة ${AR(list[0].pg)} إلى ${AR(list[list.length - 1].pg)}</small>${d ? `<span class="ms-j-bar"><i style="width:${Math.round(d / list.length * 100)}%"></i></span>` : ''}</a>`;
  }).join('')}</div>
  <h2 class="grp">السور</h2>
  <div class="ms-surahs">${START.map((pg, i) => {
    const p = pageOfSurah(i + 1); if (!p) return '';
    return `<a href="#m${p.pg}"><span class="ms-s-n">${AR(i + 1)}</span><b>${esc(NAMES[i + 1] || '')}</b><small>صفحة ${AR(p.pg)}</small></a>`;
  }).join('')}</div>`;
  const f = $('msJump');
  f.onsubmit = e => {
    e.preventDefault();
    const v = +$('msPg').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    const p = byPg[v];
    if (!p) { $('msErr').textContent = 'اكتب رقم صفحة من ١ إلى ٦٠٤.'; $('msPg').focus(); return; }
    $('msErr').textContent = '';
    location.hash = 'm' + p.pg;
  };
}

// ---------- the reader's labels for a mushaf page ----------
// The juz is the page's own (a page of البقرة can sit in juz 2 or 3), and every surah on the page is named.
function reader(s, eps) {
  const names = namesOf(s);
  $('rKicker').textContent = 'سورة ' + names.join(' و') + ' · مع المصحف · الجزء ' + AR(s.juz);
  $('topTitle').textContent = 'صفحة ' + AR(s.pg) + ' · ' + names.join(' و');
  const chips = $('rChips'), pills = chips.querySelectorAll('.pill');
  if (pills[1] && !pills[1].id) pills[1].textContent = AR(eps.indexOf(s) + 1) + ' من ' + AR(eps.length) + ' في الجزء';
  // the surah story (the other way of reading) is one tap away
  const st = api.storyOf(s.num);
  if (st) chips.insertAdjacentHTML('beforeend', `<a class="pill ms-alt" href="#${st.slug}">قصة سورة ${esc(s.name)}</a>`);
  chips.insertAdjacentHTML('beforeend', `<a class="pill ms-alt ms-page" href="#m${s.pg}">صفحة المصحف</a>`);
  // the last page of the mushaf: say «you finished» only when every page was read
  if (!MUSHAF[s.i + 1]) {
    const f = $('aFinal'), n = doneCount(MUSHAF);
    if (f) f.textContent = n >= MUSHAF.length ? 'وبهذا خلصت المصحف صفحة صفحة. افتحه من جديد على صفحة ١، واقرأ «الحمد لله رب العالمين» بعين ثانية.'
      : `هذي آخر صفحة في المصحف. قريت ${AR(n)} من ${AR(MUSHAF.length)} صفحة: كمّل الباقي من «مع المصحف»، أو ابدأ من صفحة ١.`;
  }
}
// The page strip: the pages of this juz.
function barHead(bar, s, eps) {
  const h = bar.querySelector('.pgbar-h');
  if (h) h.innerHTML = `<b>صفحات الجزء ${AR(s.juz)} في المصحف</b><span>${AR(eps[0].pg)} إلى ${AR(eps[eps.length - 1].pg)}</span>`;
}
// At the last page of a juz: was every page of it read, or only reached?
function doneText(s, eps) {
  const read = doneCount(eps);
  $('aDone').textContent = read === eps.length ? 'خلصت الجزء ' + AR(s.juz) : 'وصلت لآخر الجزء ' + AR(s.juz);
  $('aDoneSub').textContent = read === eps.length ? `قريته كله مع المصحف، ${pagesLabel(eps.length)}` : `قريت ${AR(read)} من ${pagesLabel(eps.length)}، والباقي تلقاه في شريط الصفحات فوق`;
}
// The end-of-juz box and the gift box on a mushaf page: they speak of this juz and this page, not of the first surah
// of the juz (the page's own surahs are all named).
function take(s) {
  const juz = 'الجزء ' + AR(s.juz), names = namesOf(s).join(' و');
  return Object.assign({}, s, { name: juz, noteTitle: juz + ' مع المصحف', noteWhere: 'صفحة ' + AR(s.pg) + ' · ' + names });
}
const giftOf = s => {
  const lb = 'صفحة ' + AR(s.pg) + ' (' + namesOf(s).join(' و') + ')';
  return Object.assign({}, s, { name: 'صفحة ' + AR(s.pg) + ' مع المصحف', giftHead: 'أهدِ ' + lb + ' لأحد تحبه', giftText: 'أهديتك ' + lb + ' مع المصحف. اقرأها على راحتك.' });
};
// On a surah story: the same surah, page by page.
function storyLink(s) {
  const p = pageOfSurah(s.num);
  return p ? `<a class="pill ms-alt" href="#m${p.pg}">مع المصحف · صفحة ${AR(p.pg)}</a>` : '';
}

// ---------- the clean mushaf page (#m546, and #m546/59:5 opens that ayah) ----------
// The page drawn in the official King Fahd Complex page fonts (public/mushaf/f, one per page; the line layout is in
// public/mushaf/l, a file per juz). Holding an ayah for a moment opens its explanation over the blurred page; it stays open until ✕ or a
// tap outside, and the reader can keep it in «محفوظاتي».
const pad = n => String(n).padStart(3, '0');
const FONTS = {}, LAY = {}, HTML = {}, EXP = {};
const font = pg => FONTS[pg] || (FONTS[pg] = (() => { const f = new FontFace('qp' + pg, `url(mushaf/f/${pad(pg)}.woff2)`, { display: 'block' }); document.fonts.add(f); return f.load(); })());
// (the line layout comes one juz at a time: public/mushaf/l/j01.json … j30.json)
const juzOfPg = pg => pg <= 21 ? 1 : Math.min(30, Math.floor((pg - 22) / 20) + 2);
const layout = pg => { const j = juzOfPg(pg); return (LAY[j] || (LAY[j] = fetch(`mushaf/l/j${String(j).padStart(2, '0')}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }))).then(all => { if (!all[pg]) throw new Error('no page ' + pg); return all[pg]; }); };
const BISM = 'ﱁﱂﱃﱄ';   // بسم الله الرحمن الرحيم: the first ayah of the Fatiha, in the page 1 font
const keysOf = a => { const [su, a1, , a2] = a.split(':').map(Number); const out = []; for (let x = a1; x <= (a2 || a1); x++) out.push(su + ':' + x); return out; };
// Everything the page's story says about each ayah, in order (an ayah can be quoted in two parts); the lines before the
// first ayah go with it. Links to the sources stay in the full page.
function explain(p) {
  if (!p) return Promise.resolve({});
  return EXP[p.pg] || (EXP[p.pg] = fetch(`stories/${p.slug}.html`).then(r => r.ok ? r.text() : '').then(html => {
    const box = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html').body.firstChild;
    const out = {}, verse = {}, intro = [];
    let cur = null, first = null;
    for (const el of [...box.children]) {
      if (el.tagName !== 'P') continue;
      if (el.classList.contains('ayah')) {
        const ks = [...new Set([...el.querySelectorAll('.v[data-a]')].flatMap(v => keysOf(v.dataset.a)))];
        if (ks.length) { cur = ks; first = first || ks[0]; ks.forEach(k => { verse[k] = verse[k] || el.querySelector('.v').textContent.trim(); }); }
        continue;
      }
      el.querySelectorAll('a').forEach(a => a.replaceWith(...a.childNodes));
      if (cur) cur.forEach(k => (out[k] = out[k] || []).push(el.innerHTML)); else intro.push(el.innerHTML);
    }
    if (first && intro.length) out[first] = intro.concat(out[first] || []);
    return { out, verse };
  }).catch(() => ({ out: {}, verse: {} })));
}
const ICO = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>',
};
let PG = 0, LINES = null, pageEl = null, want = null;
function routeOf(h) {
  const m = /^m(\d{1,3})(?:\/(\d{1,3}:\d{1,3}))?$/.exec(h);
  return m && byPg[+m[1]] ? { pg: +m[1], k: m[2] || null } : null;
}
async function showPage(el, h) {
  const r = routeOf(h); if (!r) return;
  const p = byPg[r.pg];
  closePop(true);
  want = r.k;
  if (PG !== r.pg || !el.querySelector('.mp-sheet')) {
    PG = r.pg; LINES = null;
    el.innerHTML = `<div class="mp-sheet" id="mpSheet"><p class="mp-wait">صفحة ${AR(r.pg)}</p></div>${popHTML}`;
    wirePop(el);
    try {
      const [L] = await Promise.all([layout(r.pg), font(r.pg), layoutNeedsBism(r.pg)]);
      if (PG !== r.pg) return;
      LINES = L.l;
    } catch (e) {
      if (PG === r.pg) $('mpSheet').innerHTML = `<p class="mp-wait">ما قدرنا نفتح الصفحة الحين. <a href="#${p.slug}">اقرأ شرحها</a></p>`;
      return;
    }
  }
  lsSet(PKEY, r.pg);
  document.title = 'صفحة ' + AR(r.pg) + ' · ' + namesOf(p).join(' و');
  draw();
  hint();
  explain(p);
  // the pages on either side, ready for a swipe
  setTimeout(() => [r.pg + 1, r.pg - 1].forEach(n => { if (byPg[n]) { layout(n).catch(() => {}); font(n).catch(() => {}); } }), 600);
  if (want) { const k = want; want = null; requestAnimationFrame(() => openPop(k, true)); }
}
// pages with a basmala line need the page 1 font too
const layoutNeedsBism = pg => layout(pg).then(L => L.l.some(x => x.b) ? font(1) : null);
function draw() {
  const host = $('mpSheet'); if (!host || !LINES) return;
  const p = byPg[PG];
  const vw = innerWidth, vh = innerHeight, wide = vw >= 700;
  const H = wide ? vh - 40 : vh, W = wide ? Math.min(620, (H - 110) * .64) : vw;
  const px = Math.max(10, W * .035), top = 44, bot = 52;
  const fam = l => l.b ? 'qp1' : 'qp' + PG;
  const glyphs = l => l.b ? [[null, BISM.split('').join(' ')]] : l.r || [];
  // natural width of each line at 40px
  const m = document.createElement('div');
  m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;top:0;left:0';
  m.innerHTML = LINES.map(l => `<div style="display:inline-block;font:40px ${fam(l)}">${l.h ? '' : glyphs(l).map(r => r[1].replace(/ /g, '')).join('')}</div><br>`).join('');
  document.body.appendChild(m);
  const nat = [...m.querySelectorAll('div')].map(d => d.getBoundingClientRect().width); m.remove();
  const max = Math.max(...nat.filter((x, i) => !LINES[i].h)) || 1;
  const n = LINES.length, room = H - top - bot - (wide ? 28 : 18);
  let fs = 40 * (W - 2 * px) / max; fs = Math.min(fs, room / (n * 1.5));
  const lh = Math.min(room / n, fs * 2.3);
  const pw = wide ? Math.min(W, max * fs / 40 + 2 * px + 2) : vw;
  const names = namesOf(p);
  host.innerHTML = `<div class="mp-pg" id="mpPg" style="--fs:${fs}px;--lh:${lh}px;--px:${px}px;width:${pw}px">
    <div class="mp-top"><a class="mp-ic" href="#mushaf" aria-label="رجوع لمع المصحف">${ICO.back}</a><span>الجزء ${AR(p.juz)}</span><span class="mp-sp"></span><span>${esc(names.join(' و'))}</span><a class="mp-full" href="#${p.slug}">الشرح كامل</a></div>
    <div class="mp-lines">${LINES.map((l, i) => l.h ? `<div class="mp-ln mp-h"><span>سورة ${esc(NAMES[l.h] || '')}</span></div>`
      : `<div class="mp-ln${l.c || l.b ? ' c' : ''}" style="font-family:${fam(l)}">${glyphs(l).map(r => r[1].split(' ').map(g => `<span class="w"${r[0] ? ` data-k="${r[0]}"` : ''}>${g}</span>`).join('')).join('')}</div>`).join('')}</div>
    <div class="mp-bot"><button class="mp-ic" type="button" data-go="-1" aria-label="الصفحة اللي قبل"${byPg[PG - 1] ? '' : ' disabled'}>${ICO.prev}</button><span class="mp-no">${AR(PG)}</span><button class="mp-ic" type="button" data-go="1" aria-label="الصفحة اللي بعد"${byPg[PG + 1] ? '' : ' disabled'}>${ICO.next}</button></div></div>`;
  pageEl = $('mpPg');
  host.querySelectorAll('[data-go]').forEach(b => b.onclick = () => turn(+b.dataset.go));
}
function turn(d) { const n = PG + d; if (byPg[n]) location.replace('#m' + n); }
function hint() {
  if (lsGet('qisas-mhint')) return;
  lsSet('qisas-mhint', '1');
  setTimeout(() => api.toast('اضغط مطوّل على أي آية، ويطلع لك شرحها.'), 700);
}

// the explanation over the page
const popHTML = `<div class="mp-pop" id="mpPop" role="dialog" aria-modal="true" aria-labelledby="mpPn" tabindex="-1" hidden>
  <div class="mp-ph"><span class="mp-pn" id="mpPn"></span><span class="mp-ps" id="mpPs"></span><button class="mp-sv" id="mpSave" type="button" aria-pressed="false">${ICO.save}<span>احفظ</span></button><button class="mp-x" id="mpX" type="button" aria-label="إغلاق">✕</button></div>
  <div class="mp-pb" id="mpPb"><div class="mp-txt" id="mpTxt"></div><div class="mp-track"><i></i></div></div></div>`;
let timer = 0, open = null, x0 = 0, y0 = 0, t0 = 0, fromHash = false;
const marks = (k, cls) => pageEl && pageEl.querySelectorAll('.w[data-k]').forEach(w => w.classList.toggle(cls, w.dataset.k === k));
async function openPop(k, viaHash) {
  const p = byPg[PG], pop = $('mpPop'); if (!pop || !pageEl) return;
  open = k; fromHash = !!viaHash; marks(k, 'on'); marks(null, 'pre');
  const [su, a] = k.split(':');
  $('mpPn').textContent = 'الآية ' + AR(a);
  $('mpPs').textContent = NAMES[su] || '';
  saveBtn();
  const txt = $('mpTxt');
  txt.innerHTML = '<p class="mp-wait">لحظة…</p>';
  pop.style.setProperty('--pw', Math.min(pageEl.getBoundingClientRect().width - 16, innerWidth - 20) + 'px');
  pop.style.setProperty('--mh', Math.round(innerHeight * .74) + 'px');
  pop.hidden = false; void pop.offsetWidth; pop.classList.add('on');
  pageEl.classList.add('peek');
  try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  // its own page first; an ayah that crosses pages may be told on the page before or after
  let e = await explain(p), at = p;
  if (!e.out[k]) for (const q of [byPg[PG - 1], byPg[PG + 1]]) { const e2 = await explain(q); if (e2.out[k]) { e = e2; at = q; break; } }
  if (open !== k) return;
  const paras = e.out[k];
  txt.innerHTML = paras ? paras.map(x => `<p>${x}</p>`).join('') + `<p class="mp-more"><a href="#${at.slug}">${at === p ? 'الشرح كامل والمصادر' : 'من شرح صفحة ' + AR(at.pg) + '، اقرأه كامل'}</a></p>`
    : `<p>شرح هالآية في قصة الصفحة كاملة.</p><p class="mp-more"><a href="#${p.slug}">اقرأ شرح الصفحة</a></p>`;
  txt.scrollTop = 0; requestAnimationFrame(paint);
  pop.focus({ preventScroll: true });
}
function paint() {
  const t = $('mpTxt'), pb = $('mpPb'); if (!t) return;
  const sh = t.scrollHeight, ch = t.clientHeight, y = t.scrollTop, r = ch / (sh || 1), maxS = Math.max(0, sh - ch);
  pb.style.setProperty('--more', maxS && y < maxS - 4 ? 1 : 0); pb.style.setProperty('--up', y > 4 ? 1 : 0);
  pb.style.setProperty('--th', Math.min(100, r * 100) + '%');
  pb.style.setProperty('--tt', (maxS ? y / maxS : 0) * (pb.clientHeight - 20) * (1 - r) + 'px');
}
function closePop(quiet) {
  clearTimeout(timer); timer = 0;
  marks(null, 'pre'); marks(null, 'on');
  if (pageEl) pageEl.classList.remove('peek');
  const pop = $('mpPop');
  if (pop && open) { pop.classList.remove('on'); setTimeout(() => { if (!open) pop.hidden = true; }, 200); }
  if (open && fromHash && !quiet && /^#m\d+\//.test(location.hash)) history.replaceState(null, '', '#m' + PG);
  open = null; fromHash = false;
}
// saving the open explanation in «محفوظاتي»
function saveBtn() {
  const b = $('mpSave'); if (!b) return;
  const on = saved().some(x => x.k === open);
  b.setAttribute('aria-pressed', String(on));
  b.querySelector('span').textContent = on ? 'محفوظة' : 'احفظ';
}
async function toggleSave() {
  const k = open; if (!k) return;
  let list = saved();
  if (list.some(x => x.k === k)) { list = list.filter(x => x.k !== k); lsSet(SKEY, JSON.stringify(list)); saveBtn(); api.toast('شلتها من محفوظاتي.'); return; }
  const e = await explain(byPg[PG]);
  const plain = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
  const t = plain((e.out[k] || []).join(' '));
  const cut = (x, n) => x.length <= n ? x : x.slice(0, x.lastIndexOf(' ', n) > n * .6 ? x.lastIndexOf(' ', n) : n) + '…';
  list.unshift({ k, pg: PG, at: Date.now(), v: cut(e.verse[k] || '', 140), t: cut(t, 220) });
  lsSet(SKEY, JSON.stringify(list.slice(0, 500)));
  saveBtn();
  api.toast('انحفظت في محفوظاتي. تلقاها في «رحلتي».');
}
function wirePop(el) {
  const pop = $('mpPop');
  $('mpX').onclick = () => closePop();
  $('mpSave').onclick = toggleSave;
  $('mpTxt').addEventListener('scroll', paint, { passive: true });
  el.onpointerdown = e => {
    if (open) { if (!pop.contains(e.target)) { closePop(); e.preventDefault(); } return; }
    x0 = e.clientX; y0 = e.clientY; t0 = Date.now();
    const w = e.target.closest && e.target.closest('.w[data-k]'); if (!w) return;
    const k = w.dataset.k;
    marks(k, 'pre');
    timer = setTimeout(() => { timer = 0; openPop(k); }, 350);
  };
  el.onpointermove = e => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 12) { clearTimeout(timer); timer = 0; marks(null, 'pre'); } };
  el.onpointerup = e => {
    if (timer) { clearTimeout(timer); timer = 0; marks(null, 'pre'); }
    if (open || e.target.closest('button, a')) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    // a sideways swipe turns the page: to the right is the next page, as in a printed mushaf
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - t0 < 900) turn(dx > 0 ? 1 : -1);
  };
  el.onpointercancel = () => { if (timer) { clearTimeout(timer); timer = 0; marks(null, 'pre'); } };
  el.oncontextmenu = e => e.preventDefault();
}
addEventListener('keydown', e => {
  if (!PG || !$('mpage') || $('mpage').hidden) return;
  if (e.key === 'Escape' && open) { closePop(); return; }
  if (open) return;
  if (e.key === 'ArrowLeft') turn(1); else if (e.key === 'ArrowRight') turn(-1);
});
addEventListener('resize', () => { if ($('mpage') && !$('mpage').hidden && LINES) { closePop(true); draw(); } });

// ---------- «محفوظاتي» (#mahfuzat) ----------
function showSaved(el) {
  const list = saved();
  document.title = 'محفوظاتي';
  el.innerHTML = `<header class="top"><div><a class="sec-back" href="#journey">${ICO.back}رحلتي</a><h1 class="h-title">محفوظاتي</h1></div></header>
  ${list.length ? `<div class="sv-list">${list.map(x => {
    const [su, a] = x.k.split(':');
    return `<div class="sv-item"><a class="sv-card" href="#m${x.pg}/${x.k}"><span class="sv-k">${esc(NAMES[su] || '')} · الآية ${AR(a)} · صفحة ${AR(x.pg)}</span>${x.v ? `<span class="sv-v">${esc(x.v)}</span>` : ''}${x.t ? `<span class="sv-t">${esc(x.t)}</span>` : ''}</a><button class="sv-x" type="button" data-k="${x.k}" aria-label="احذفها من محفوظاتي">✕</button></div>`;
  }).join('')}</div>`
  : `<div class="sv-empty"><p>لسه ما حفظت شي. افتح أي صفحة من المصحف، اضغط مطوّل على آية، واحفظ شرحها من زر «احفظ».</p><a class="btn primary" href="#m${resume().p.pg}">افتح المصحف</a></div>`}`;
  el.querySelectorAll('.sv-x').forEach(b => b.onclick = () => {
    lsSet(SKEY, JSON.stringify(saved().filter(x => x.k !== b.dataset.k)));
    showSaved(el);
  });
}
// «رحلتي» (the reader's own corner) gets a way to them
function journeyLink() {
  const box = document.querySelector('#journey .rh-jlinks');
  if (box && !box.querySelector('a[href="#mahfuzat"]')) box.insertAdjacentHTML('beforeend', '<a href="#mahfuzat"><b>محفوظاتي</b><small>شروح الآيات اللي حفظتها من المصحف</small></a>');
}
const route = h => h === 'mushaf' ? 'mushaf' : h === 'mahfuzat' ? 'mahfuzat' : routeOf(h) ? 'mpage' : null;
function showView(v, h) {
  if (v !== 'mpage') closePop(true);
  if (v === 'mushaf') show($('mushaf'));
  else if (v === 'mpage') showPage($('mpage'), h);
  else if (v === 'mahfuzat') showSaved($('mahfuzat'));
}

return { init: a => { api = Object.assign(api, a); index(); journeyLink(); }, owns: h => h === 'mushaf', route, showView, views: ['mushaf', 'mpage', 'mahfuzat'], show, door, reader, barHead, doneText, take, giftOf, storyLink, juzOf: s => JUZ[s.juz] };
})();
