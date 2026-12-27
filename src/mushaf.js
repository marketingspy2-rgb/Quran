// «مع المصحف»: the whole Quran read page by page with the Madinah mushaf, a second way of reading beside the surah
// stories. MUSHAF (built from content/pages) has one entry per mushaf page, page 1 to 604, and MUSHAF_START the page
// each surah begins on. app.js reads a page like any story (it has pg, and m: 1); this file draws the index screen
// (#mushaf), the doors to it on home and in the library, and the reader's labels for a page (juz, its surahs).
// The English edition has no mushaf pages, so MUSHAF_UI is undefined there and every door stays out.
const MUSHAF_UI = (() => {
'use strict';
if (typeof MUSHAF === 'undefined' || !Array.isArray(MUSHAF) || !MUSHAF.length) return undefined;
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const toN = t => +String(t).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '') || 0;
// (the build leaves the title out of the page list: it is always «السورة: صفحة N»)
for (const p of MUSHAF) p.title = p.name + ': صفحة ' + AR(p.pg);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = id => document.getElementById(id);
let api = { isDone: () => false, last: () => null, storyOf: () => null, toast: () => {} };
const PKEY = 'qisas-mpage', SKEY = 'qisas-saved';
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
// «محفوظاتي»: explanations the reader kept, newest first: [{ k: '59:5', pg: 546, at, v: verse words, t: first lines }]
// three coloured bookmarks, each a place to come back to (one ayah per colour); the reader picks each one's colour
const MKEY = 'qisas-marks';
const PAL = [['أحمر', '#E0524A'], ['برتقالي', '#EE8A2E'], ['أصفر', '#E3B728'], ['أخضر', '#3FA866'], ['أزرق', '#3D82D6'], ['بنفسجي', '#8A5CC9']];
const marks = () => {
  let m = null; try { m = JSON.parse(lsGet(MKEY) || 'null'); } catch (e) {}
  if (!Array.isArray(m) || m.length !== 3) m = [{}, {}, {}];
  const used = new Set(), seen = new Set();
  return m.map((x, i) => {
    x = x && typeof x === 'object' ? x : {};
    const o = {};
    let c = Number.isInteger(x.c) && PAL[x.c] && !used.has(x.c) ? x.c : [0, 4, 3][i];
    if (used.has(c)) c = PAL.findIndex((_, j) => !used.has(j));
    used.add(c); o.c = c;
    if (typeof x.k === 'string' && /^\d{1,3}:\d{1,3}$/.test(x.k) && byPg[+x.pg] && !seen.has(x.k)) { seen.add(x.k); o.k = x.k; o.pg = +x.pg; o.t = x.t; }
    return o;
  });
};
const setMarks = m => lsSet(MKEY, JSON.stringify(m));
const mcol = x => (PAL[x.c] || PAL[0])[1], mname = x => (PAL[x.c] || PAL[0])[0];
let pendingFlash = -1;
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
function marksList() {
  const m = marks().map((x, i) => ({ x, i })).filter(o => o.x.k && byPg[o.x.pg]);
  return m.length ? `<div class="ms-marks">${m.map(({ x }) => { const [su, a] = x.k.split(':'); return `<a class="ms-mark" href="#m${x.pg}" style="--mc:${mcol(x)}"><i aria-hidden="true"></i><span><b>${esc(NAMES[su] || '')} · الآية ${esc(AR(a))}</b><small>${mname(x)} · صفحة ${AR(x.pg)}</small></span></a>`; }).join('')}</div>` : '';
}
function show(el) {
  if (!el) return;
  const r = resume(), n = doneCount(MUSHAF), pct = Math.round(n / MUSHAF.length * 100);
  const juz = Object.keys(JUZ).map(Number).sort((a, b) => a - b);
  el.innerHTML = `<header class="top"><h1 class="h-title">مع المصحف</h1></header>
  <div class="ms-intro"><p>صفحات مصحف المدينة كما هي. اضغط مطوّل على أي آية ويطلع لك شرحها، واسحب يمين ويسار تقلّب الصفحات.</p></div>
  <a class="ms-go" href="#m${r.p.pg}"><span class="ms-go-pg" aria-hidden="true">${AR(r.p.pg)}</span><span><span class="pill">${r.k}</span><b>صفحة ${AR(r.p.pg)}</b><small>${esc(namesOf(r.p).map(x => 'سورة ' + x).join('، '))} · ${esc(r.p.sub)}</small></span></a>
  <form class="ms-jump" id="msJump"><label for="msPg">افتح صفحة</label><input id="msPg" type="text" inputmode="numeric" autocomplete="off" placeholder="١ إلى ٦٠٤" aria-describedby="msErr"><button class="btn primary small" type="submit">افتح</button><p class="ms-err" id="msErr" aria-live="polite"></p></form>
  ${marksList()}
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
// The page as the printed Madinah mushaf shows it, in the official King Fahd Complex page fonts (public/mushaf/f, one
// per page; the line layout is in public/mushaf/l, a file per juz): cream paper, the juz and the surahs in the top
// corners, 15 full-width lines, gold ayah numbers, the surah title in the Complex's own frame and calligraphy
// (QCF2BSML, public/mushaf/bsml.woff2), and the page number in a cartouche with the hizb mark. Holding an ayah for a
// moment lays a green band on it and opens its explanation in a large window over the blurred page; it stays open
// until ✕ or a tap outside, can be kept in «محفوظاتي», and shared as a picture. A plain tap shows the bars.
const pad = n => String(n).padStart(3, '0');
const FONTS = {}, LAY = {}, EXP = {};
// (?e=1441: the 1441 edition replaced the 1421 files under the same names; a browser that kept an old file for a few minutes must not mix the two)
const font = pg => FONTS[pg] || (FONTS[pg] = (() => { const f = new FontFace('qp' + pg, `url(mushaf/f/${pad(pg)}.woff2?e=1441)`, { display: 'block' }); document.fonts.add(f); return f.load().catch(e => { delete FONTS[pg]; throw e; }); })());
const bsml = () => FONTS.bs || (FONTS.bs = (() => { const f = new FontFace('qbs', 'url(mushaf/bsml.woff2)', { display: 'block' }); document.fonts.add(f); return f.load(); })());
const FRAME = '\uFC20';   // the title frame in QCF2BSML
// The surah name for the title band and the window: «سورة …» as one glyph of the Complex's QCF4_QBSML font
// (public/mushaf/names.woff2, U+F100 + surah - 1), the bold naskh of the printed headers; QCF2BSML's own names are
// a small thuluth whose marks run into each other at this size.
const names = () => FONTS.sn || (FONTS.sn = (() => { const f = new FontFace('qsn', 'url(mushaf/names.woff2)', { display: 'block' }); document.fonts.add(f); return f.load(); })());
const SN = s => String.fromCharCode(0xF100 + s - 1);
// The page each quarter of a hizb begins on (240 quarters, Hafs, Madinah mushaf; from quran-meta, MIT).
const HIZB_PAGES = [1,5,7,9,11,14,17,19,22,24,27,29,32,34,37,39,42,44,46,49,51,54,56,59,62,64,67,69,72,74,77,79,82,84,87,89,92,94,97,100,102,104,106,109,112,114,117,119,121,124,126,129,132,134,137,140,142,144,146,148,151,154,156,158,162,164,167,170,173,175,177,179,182,184,187,189,192,194,196,199,201,204,206,209,212,214,217,219,222,224,226,228,231,233,236,238,242,244,247,249,252,254,256,259,262,264,267,270,272,275,277,280,282,284,287,289,292,295,297,299,302,304,306,309,312,315,317,319,322,324,326,329,332,334,336,339,342,344,347,350,352,354,356,359,362,364,367,369,371,374,377,379,382,384,386,389,392,394,396,399,402,404,407,410,413,415,418,420,422,425,426,429,431,433,436,439,442,444,446,449,451,454,456,459,462,464,467,469,472,474,477,479,482,484,486,488,491,493,496,499,502,505,507,510,513,515,517,519,522,524,526,529,531,534,536,539,542,544,547,550,553,554,558,560,562,564,566,569,572,575,577,579,582,585,587,589,591,594,596,600];
const HIZB = {};
HIZB_PAGES.forEach((pg, i) => { if (!HIZB[pg]) HIZB[pg] = ['', '١/٤ ', '١/٢ ', '٣/٤ '][i % 4] + 'الحزب ' + AR(Math.floor(i / 4) + 1); });
// (the line layout comes one juz at a time: public/mushaf/l/j01.json … j30.json)
const juzOfPg = pg => pg <= 21 ? 1 : Math.min(30, Math.floor((pg - 22) / 20) + 2);
const layout = pg => { const j = juzOfPg(pg); return (LAY[j] || (LAY[j] = fetch(`mushaf/l/j${String(j).padStart(2, '0')}.json?e=1441`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete LAY[j]; throw e; }))).then(all => { if (!all[pg]) throw new Error('no page ' + pg); return all[pg]; }); };
// the basmala line: one glyph of the page 1 font (QCF4 has three forms; the layout names the one printed)
const BISM = b => String.fromCharCode(b > 1 ? b : 0xF8D6);
const keysOf = a => { const [su, a1, , a2] = a.split(':').map(Number); const out = []; for (let x = a1; x <= (a2 || a1); x++) out.push(su + ':' + x); return out; };
const pageKeys = L => { const o = []; for (const l of L) for (const r of l.r || []) if (!o.includes(r[0])) o.push(r[0]); return o; };
// Everything the page's story says about each ayah, in order (an ayah can be quoted in two parts); the lines before the
// first ayah go with it. Each source marker stays as a button that opens its source inside the popup (nothing in the
// popup leads out of the mushaf); the sources an ayah's paragraphs cite come with it. A verse paragraph is one the build marked as an
// ayah of the story's surah, or one that holds nothing but a verse of this page: on a page where a new surah begins,
// that surah's ayat are quoted the same way but the build only knows the story's own surah.
function explain(p) {
  if (!p) return Promise.resolve({ out: {}, verse: {}, src: {}, srcs: {} });
  return EXP[p.pg] || (EXP[p.pg] = Promise.all([fetch(`stories/${p.slug}.html`).then(r => r.ok ? r.text() : ''), ...[p.pg, p.pg - 1, p.pg + 1].map(g => g >= 1 && g <= 604 ? layout(g).catch(() => null) : null)]).then(([html, L, Lp, Ln]) => {
    const box = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html').body.firstChild;
    const on = new Set(L ? pageKeys(L.l) : []);
    // the pages either side: an ayah crossing onto them, or told before this page's first one, is explained here for them
    const kp = Lp ? pageKeys(Lp.l) : [], kn = Ln ? pageKeys(Ln.l) : [], edge = new Set([kp[kp.length - 1], kn[0]]), adj = new Set(kp.concat(kn));
    const out = {}, verse = {}, intro = [], src = {}, srcs = {}, introS = [];
    box.querySelectorAll('.sources li[id^="src-"]').forEach(li => { li.querySelectorAll('.src-back').forEach(a => a.remove()); srcs[li.id.slice(4)] = li.innerHTML.trim(); });
    let cur = null, first = null;
    for (const el of [...box.children]) {
      // a heading (### in content/pages) opens the next group of paragraphs of the ayah being told
      if (el.tagName === 'H2') { const h = `<h4 class="mp-h">${el.innerHTML}</h4>`; if (cur) cur.forEach(k => (out[k] = out[k] || []).push(h)); else intro.push(h); continue; }
      if (el.tagName !== 'P') continue;
      const vs = [...el.querySelectorAll('.v[data-a]')];
      let ks = [...new Set(vs.flatMap(v => keysOf(v.dataset.a)))];
      // the printed ayah number wins when the build matched the words to another ayah that ends the same way
      const an = el.querySelector('.anum'), su0 = ks[0] && ks[0].split(':')[0], n0 = an && toN(an.textContent);
      if (n0 && su0 && ks.length === 1 && vs.length === 1 && el.querySelectorAll('.v').length === 1 && on.has(su0 + ':' + n0) && ks[0] !== su0 + ':' + n0) ks = [su0 + ':' + n0];
      const bare = vs.length && !el.classList.contains('cond') && vs.reduce((t, v) => t.replace(v.textContent, ''), el.textContent).replace(/[\s.،:؛!؟«»"()\d٠-٩]/g, '') === '';
      if (el.classList.contains('ayah') || (bare && ks.some(k => on.has(k)))) {
        // a verse of another page quoted in passing: what follows still belongs to the ayah being told
        if (on.size) {
          if (ks.some(k => on.has(k))) ks = ks.filter(k => on.has(k));
          else if (ks.some(k => edge.has(k)) || (!cur && ks.some(k => adj.has(k)))) ks = ks.filter(k => adj.has(k));
          else continue;
        }
        if (ks.length) { cur = ks; first = first || ks[0]; ks.forEach(k => { verse[k] = verse[k] || el.querySelector('.v').textContent.trim(); }); }
        continue;
      }
      const ss = [];
      el.querySelectorAll('a').forEach(a => {
        if (a.classList.contains('sm') && a.dataset.s && srcs[a.dataset.s]) { ss.push(a.dataset.s); const b = document.createElement('button'); b.type = 'button'; b.className = 'mp-sm'; b.dataset.s = a.dataset.s; b.append(...a.childNodes); a.replaceWith(b); }
        else a.replaceWith(...a.childNodes);
      });
      if (cur) cur.forEach(k => { (out[k] = out[k] || []).push(el.innerHTML); (src[k] = src[k] || []).push(...ss); }); else { intro.push(el.innerHTML); introS.push(...ss); }
    }
    if (first && intro.length) { out[first] = intro.concat(out[first] || []); src[first] = introS.concat(src[first] || []); }
    return { out, verse, src, srcs };
  }).catch(() => ({ out: {}, verse: {}, src: {}, srcs: {} })));
}
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICO = {
  back: svg('M9 5l7 7-7 7'), prev: svg('M9 5l7 7-7 7'), next: svg('M15 5l-7 7 7 7'),
  list: svg('M4 7h16M4 12h16M4 17h10'),
  save: svg('M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z'),
  x: svg('M6 6l12 12M18 6L6 18'),
  share: svg('M12 4v11M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'),
  dl: svg('M12 4v11M8 11l4 4 4-4M5 19h14'),
  link: svg('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'),
  down: svg('M6 9l6 6 6-6'),
  mark: svg('M4 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM9 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM14 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM9 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0z'),
  pen: svg('M4 20h4L19 9l-4-4L4 16v4z'),
};
// the page number cartouche (wider when it carries the hizb)
const CART = w => `<svg viewBox="0 0 ${w} 38" preserveAspectRatio="none" aria-hidden="true"><path d="M18 2 H${w - 18} q8 0 14 8 l4 9 l-4 9 q-6 8 -14 8 H18 q-8 0 -14 -8 l-4 -9 l4 -9 q6 -8 14 -8z" fill="#EFE3C8" stroke="#9C7E4E" stroke-width="1.4"/><path d="M22 7 H${w - 22} q6 0 10 6 l3 6 l-3 6 q-4 6 -10 6 H22 q-6 0 -10 -6 l-3 -6 l3 -6 q4 -6 10 -6z" fill="#FBF6EA" stroke="#9C7E4E" stroke-width="1"/><circle cx="9" cy="19" r="2.4" fill="#9C7E4E"/><circle cx="${w - 9}" cy="19" r="2.4" fill="#9C7E4E"/></svg>`;
let PG = 0, LINES = null, NEXTK = null, pageEl = null, want = null, turnDir = 0, chrome = false;
function routeOf(h) {
  const m = /^m(\d{1,3})(?:\/(\d{1,3}:\d{1,3}))?$/.exec(h);
  return m && byPg[+m[1]] ? { pg: +m[1], k: m[2] || null } : null;
}
async function showPage(el, h) {
  const r = routeOf(h); if (!r) return;
  const p = byPg[r.pg];
  closePop(true); closeShare();
  want = r.k;
  if (PG !== r.pg || !el.querySelector('.mp-read')) {
    const fresh = !el.querySelector('.mp-read');
    PG = r.pg; LINES = null; NEXTK = null;
    if (fresh) {
      el.innerHTML = shellHTML;
      wire(el);
      chrome = !want;   // coming in: the bars show the way back until the first tap or turn
    }
    el.classList.toggle('chrome', chrome);
    const st0 = $('mpStage'), wt = setTimeout(() => { if (PG === r.pg && !LINES) st0.innerHTML = `<p class="mp-wait">صفحة ${AR(r.pg)}</p>`; }, fresh ? 0 : 450);
    try {
      const [L] = await Promise.all([layout(r.pg), font(r.pg), layoutNeedsBism(r.pg), bsml().catch(() => null), names().catch(() => null)]);
      // is the page's last ayah finished here? (its number is drawn only then)
      const nx = byPg[r.pg + 1] ? await layout(r.pg + 1).catch(() => null) : null;
      clearTimeout(wt);
      if (PG !== r.pg) return;
      LINES = L.l; NEXTK = nx ? pageKeys(nx.l)[0] : null;
    } catch (e) {
      clearTimeout(wt);
      if (PG === r.pg) $('mpStage').innerHTML = `<p class="mp-wait">ما قدرنا نفتح الصفحة الحين. <button type="button" class="mp-retry">جرّب مرة ثانية</button></p>`;
      return;
    }
  }
  lsSet(PKEY, r.pg);
  document.title = 'صفحة ' + AR(r.pg) + ' · ' + pageNames(p).join(' و');
  draw();
  hint();
  explain(p);
  // the pages on either side, ready for a swipe
  setTimeout(() => [r.pg + 1, r.pg - 1].forEach(n => { if (byPg[n]) { layout(n).catch(() => {}); font(n).catch(() => {}); if (byPg[n + 1]) layout(n + 1).catch(() => {}); } }), 300);
  if (want) { const k = want; want = null; requestAnimationFrame(() => openPop(k, true)); }
}
// pages with a basmala line need the page 1 font too
const layoutNeedsBism = pg => layout(pg).then(L => L.l.some(x => x.b) ? font(1) : null);
const shellHTML = `<div class="mp-read" id="mpRead"><div class="mp-hdr" id="mpHdr"></div><div class="mp-stage" id="mpStage"></div><div class="mp-ftr" id="mpFtr"></div></div>
  <div class="mp-bar t"><a class="mp-ib" href="#mushaf" aria-label="فهرس المصحف">${ICO.list}</a><span class="mp-tt" id="mpTt"></span><span class="mp-mks" id="mpMks"></span><a class="mp-pill" href="#mahfuzat">${ICO.save}<span class="mp-pl">محفوظاتي</span></a></div>
  <div class="mp-bar b"><button class="mp-ib" type="button" data-go="-1" aria-label="الصفحة اللي قبل">${ICO.prev}</button><button class="mp-tt" id="mpFull" type="button"></button><button class="mp-ib" type="button" data-go="1" aria-label="الصفحة اللي بعد">${ICO.next}</button></div>
  <div class="mp-scrim" id="mpScrim"></div>
  <div class="mp-pop" id="mpPop" role="dialog" aria-modal="true" aria-labelledby="mpPs" tabindex="-1" hidden>
    <div class="mp-ph"><span class="mp-num" id="mpPn"></span><span class="mp-pt"><b id="mpPs"></b><small id="mpPw"></small></span><button class="mp-cb" id="mpShare" type="button" aria-label="شارك">${ICO.share}</button><button class="mp-cb mp-mkb" id="mpMark" type="button" aria-expanded="false" aria-controls="mpMk" aria-label="علّم الآية بلون">${ICO.mark}</button><button class="mp-cb mp-sv" id="mpSave" type="button" aria-pressed="false" aria-label="احفظ">${ICO.save}</button><button class="mp-cb" id="mpX" type="button" aria-label="إغلاق">${ICO.x}</button></div>
    <div class="mp-mk" id="mpMk" hidden></div>
    <div class="mp-prog"><i id="mpProg"></i></div>
    <div class="mp-mid"><div class="mp-txt" id="mpTxt"></div><div class="mp-fade"></div><button class="mp-more" id="mpMore" type="button">كمّل القراءة${ICO.down}</button></div>
    <div class="mp-pf"><button type="button" data-step="-1">${ICO.prev}الآية السابقة</button><button type="button" data-step="1">الآية التالية${ICO.next}</button></div></div>
  <div class="mp-shr" id="mpShr" role="dialog" aria-modal="true" aria-label="شارك الآية" hidden></div>`;
// every surah on the page: the page's own, those inside it, and one that begins on it and goes on to the next page
const pageNames = p => { const o = namesOf(p); START.forEach((pg, i) => { if (pg === p.pg && NAMES[i + 1] && !o.includes(NAMES[i + 1])) o.push(NAMES[i + 1]); }); return o; };
function draw() {
  const host = $('mpStage'); if (!host || !LINES) return;
  const p = byPg[PG], names = pageNames(p);
  $('mpHdr').innerHTML = `<span>الجزء ${AR(p.juz)}</span><span>${esc(names.join(' و'))}</span>`;
  $('mpTt').textContent = 'سورة ' + names.join(' و');
  $('mpFull').textContent = 'صفحة ' + AR(PG) + ' · شرحها';
  document.querySelectorAll('#mpage [data-go]').forEach(b => b.disabled = !byPg[PG + +b.dataset.go]);
  const hz = HIZB[PG], cw = hz ? 196 : 70;
  $('mpFtr').innerHTML = `<div class="mp-cart" style="width:${cw}px">${CART(cw)}<span>${hz ? `<i>${hz}</i>` : ''}<i>${AR(PG)}</i></span></div>`;
  const W = host.clientWidth, H = host.clientHeight, px = W * .028;
  const fam = l => l.b ? 'qp1' : 'qp' + PG;
  const glyphs = l => l.b ? [[null, BISM(l.b)]] : l.r || [];
  // natural width of each line at 40px
  const m = document.createElement('div');
  m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;top:0;left:0';
  m.innerHTML = LINES.map(l => `<div style="display:inline-block;font:40px ${fam(l)}">${l.h ? '' : glyphs(l).map(r => r[1].replace(/ /g, '')).join('')}</div><br>`).join('');
  document.body.appendChild(m);
  const nat = [...m.querySelectorAll('div')].map(d => d.getBoundingClientRect().width); m.remove();
  // each line must fit: a full line by its glyphs, a centred line with the gaps between its words too
  const need = LINES.map((l, i) => l.h ? 0 : nat[i] / 40 + (l.c || l.b ? (glyphs(l).reduce((a, r) => a + r[1].split(' ').length, 0) - 1) * .22 : 0));
  const max = Math.max(...need) || 1;
  const n = Math.max(15, LINES.length);
  let fs = (W - 2 * px) / max; fs = Math.min(fs, H / (n * 1.55));
  const lh = H / n;
  // the ayah number glyph: the last piece of each ayah that ends on this page
  const ends = new Set(pageKeys(LINES).filter(k => k !== NEXTK)), lastTok = {};
  LINES.forEach((l, li) => (l.r || []).forEach((r, ri) => { lastTok[r[0]] = li + '.' + ri + '.' + (r[1].split(' ').length - 1); }));
  host.innerHTML = `<div class="mp-pg" id="mpPg" style="--fs:${fs}px;--lh:${lh}px;--pw:${W - 2 * px}px;width:${W - 2 * px}px">${LINES.map((l, li) => l.h
    ? `<div class="mp-h" role="heading" aria-level="2" aria-label="سورة ${esc(NAMES[l.h] || '')}"><i></i><span class="mp-fr" aria-hidden="true">${FRAME}</span><b aria-hidden="true">${SN(l.h)}</b></div>`
    : `<div class="mp-ln${l.c || l.b ? ' c' : ''}" style="font-family:${fam(l)}">${glyphs(l).map((r, ri) => r[1].split(' ').map((g, gi) => `<span class="w${r[0] && ends.has(r[0]) && lastTok[r[0]] === li + '.' + ri + '.' + gi ? ' mp-an' : ''}"${r[0] ? ` data-k="${r[0]}"` : ''}>${g}</span>`).join('')).join('')}</div>`).join('')}</div>`;
  pageEl = $('mpPg');
  if (turnDir) { const d = turnDir; turnDir = 0; pageEl.classList.add(d > 0 ? 'turn-l' : 'turn-r'); }
  if (open) { band(open); pageEl.classList.add('peek'); }
  drawMarks(); barMarks();
  if (pendingFlash >= 0) { const i = pendingFlash; pendingFlash = -1; setTimeout(() => flashMark(i), 250); }
}
// a soft green band behind the ayah on each of its lines, like a highlighter
function bandsOf(k, cls, color) {
  const pg = pageEl, pr = pg.getBoundingClientRect();
  pg.querySelectorAll('.mp-ln').forEach(ln => {
    const ws = [...ln.querySelectorAll(`.w[data-k="${k}"]`)]; if (!ws.length) return;
    const rs = ws.map(w => w.getBoundingClientRect()), lr = ln.getBoundingClientRect();
    const x0 = Math.min(...rs.map(r => r.left)), x1 = Math.max(...rs.map(r => r.right)), pd = lr.height * .14;
    const b = document.createElement('div'); b.className = cls;
    b.style.cssText = `left:${x0 - pr.left - pd}px;width:${x1 - x0 + 2 * pd}px;top:${lr.top - pr.top + lr.height * .08}px;height:${lr.height * .84}px` + (color ? `;--mc:${color}` : '');
    pg.appendChild(b);
  });
}
function band(k, pre) {
  const pg = pageEl; if (!pg) return;
  pg.querySelectorAll('.mp-band').forEach(b => b.remove());
  if (k) bandsOf(k, 'mp-band' + (pre ? ' pre' : ''));
}
// the reader's coloured marks stay on their ayat
function drawMarks() {
  const pg = pageEl; if (!pg) return;
  pg.querySelectorAll('.mp-mark').forEach(b => b.remove());
  // an ayah that runs onto the next page keeps its colour on both
  const on = new Set(LINES ? pageKeys(LINES) : []);
  marks().forEach((x, i) => { if (x.k && on.has(x.k)) bandsOf(x.k, 'mp-mark m' + i, mcol(x)); });
}
// the three marks in the top bar: one tap goes to the page and ayah
function barMarks() {
  const box = $('mpMks'); if (!box) return;
  box.innerHTML = marks().map((x, i) => `<button type="button" class="mp-mkd${x.k ? '' : ' off'}" data-i="${i}" style="--mc:${mcol(x)}" aria-label="${x.k ? `العلامة ${mname(x)}: ${esc(NAMES[x.k.split(':')[0]] || '')} الآية ${AR(x.k.split(':')[1])}، صفحة ${AR(x.pg)}` : `العلامة ${mname(x)}، فاضية`}"${x.k ? '' : ' disabled'}></button>`).join('');
}
function goMark(i) {
  const x = marks()[i]; if (!x || !x.k) return;
  setChrome(false);
  if (x.pg === PG) flashMark(i); else { pendingFlash = i; location.hash = '#m' + x.pg; }
}
function flashMark(i) { if (!pageEl) return; pageEl.querySelectorAll('.mp-mark.m' + i).forEach(b => { b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }); }
// the colour strip under the popup header
function markStrip(edit, focus) {
  const box = $('mpMk'), btn = $('mpMark'); if (!box || !btn) return;
  const m = marks(), on = m.findIndex(x => x.k === open);
  btn.style.setProperty('--mc', on >= 0 ? mcol(m[on]) : '');
  btn.classList.toggle('on', on >= 0);
  if (box.hidden) return;
  box.innerHTML = edit
    ? m.map((x, i) => `<div class="mk-row" role="radiogroup" aria-label="لون العلامة ${AR(i + 1)}">${PAL.map((c, ci) => `<button type="button" class="mk-c" role="radio" aria-checked="${x.c === ci}" aria-label="${c[0]}" data-i="${i}" data-c="${ci}" style="--mc:${c[1]}"${ci !== x.c && m.some((y, j) => j !== i && y.c === ci) ? ' disabled' : ''}></button>`).join('')}</div>`).join('') + '<button type="button" class="mk-done">تم</button>'
    : `<div class="mk-row">${m.map((x, i) => `<button type="button" class="mk-s" aria-pressed="${x.k === open}" data-i="${i}" style="--mc:${mcol(x)}"${x.k && x.k !== open ? ` aria-label="${mname(x)}، الآن على ${esc(NAMES[x.k.split(':')[0]] || '')} الآية ${AR(x.k.split(':')[1])}"` : ''}><i></i>${mname(x)}</button>`).join('')}<button type="button" class="mk-ed" aria-label="غيّر الألوان">${ICO.pen}</button></div>`;
  // keep the keyboard and screen reader where they were
  const f = focus && box.querySelector(focus); if (f) f.focus();
}
function setMark(i) {
  const m = marks(), x = m[i]; if (!x || !open) return;
  if (x.k === open) { delete x.k; delete x.pg; api.toast('شلت العلامة.'); }
  else { m.forEach(y => { if (y.k === open) { delete y.k; delete y.pg; } }); x.k = open; x.pg = PG; x.t = Date.now(); api.toast('علّمتها بال' + mname(x) + '.'); }
  setMarks(m); drawMarks(); barMarks(); markStrip(false, `.mk-s[data-i="${i}"]`);
}
function turn(d) { const n = PG + d; if (!byPg[n]) return; turnDir = d; setChrome(false); location.replace('#m' + n); }
function setChrome(on) { chrome = on; const v = $('mpage'); if (v) v.classList.toggle('chrome', on); }
function hint() {
  if (lsGet('qisas-mhint')) return;
  lsSet('qisas-mhint', '1');
  setTimeout(() => api.toast('اضغط مطوّل على أي آية، ويطلع لك شرحها.'), 700);
}

// the explanation over the page
let timer = 0, open = null, x0 = null, y0 = 0, t0 = 0, held = false, drag = false, lx = 0, lt = 0, vx = 0, fromHash = false, at = null;
async function openPop(k, viaHash) {
  const p = byPg[PG], pop = $('mpPop'); if (!pop || !pageEl || !LINES || !pageKeys(LINES).includes(k)) return;
  open = k; fromHash = !!viaHash; band(k);
  const [su, a] = k.split(':');
  $('mpPn').innerHTML = `<span>${AR(a)}</span>`;
  $('mpPs').textContent = SN(+su); $('mpPs').setAttribute('aria-label', 'سورة ' + (NAMES[su] || ''));
  $('mpPw').textContent = 'الآية ' + AR(a) + ' · صفحة ' + AR(PG);
  const ks = pageKeys(LINES), i = ks.indexOf(k);
  document.querySelectorAll('#mpPop [data-step]').forEach(b => b.disabled = !ks[i + +b.dataset.step]);
  saveBtn();
  $('mpMk').hidden = true; $('mpMark').setAttribute('aria-expanded', 'false'); markStrip();
  const txt = $('mpTxt');
  txt.innerHTML = '<p class="mp-wait">لحظة…</p>';
  pop.hidden = false; void pop.offsetWidth; pop.classList.add('on');
  setChrome(false);
  $('mpage').classList.add('peek'); pageEl.classList.add('peek');
  try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  // its own page first; an ayah that crosses pages may be told on the page before or after
  let e = await explain(p), from = p;
  if (!e.out[k]) for (const q of [byPg[PG - 1], byPg[PG + 1]]) { const e2 = await explain(q); if (e2.out[k]) { e = e2; from = q; break; } }
  if (open !== k) return;
  at = from;
  const paras = e.out[k];
  // everything stays inside the popup: the ayah's sources fold open under it; an ayah told together with its neighbour
  // opens that neighbour's explanation
  const nums = [...new Set(e.src[k] || [])];
  if (paras) txt.innerHTML = paras.map(x => isH(x) ? x : `<p>${x}</p>`).join('') + `<div class="mp-end">انتهى شرح الآية</div>`
    + (at !== p ? `<p class="mp-src">من شرح صفحة ${AR(at.pg)}</p>` : '')
    + (nums.length ? `<details class="mp-srcs"><summary>المصادر</summary><ol>${nums.map(n => `<li data-s="${n}">${e.srcs[n]}</li>`).join('')}</ol></details>` : '');
  else {
    const own = (await explain(p)).out, near = ks.slice(i + 1).find(x => own[x]) || ks.slice(0, i).reverse().find(x => own[x]);
    if (open !== k) return;
    txt.innerHTML = near ? `<p>هالآية شرحها مع الآية ${AR(near.split(':')[1])}.</p><p class="mp-src"><button type="button" class="mp-near" data-k="${near}">افتح شرح الآية ${AR(near.split(':')[1])}</button></p>`
      : '<p>هالآية شرحها مع الآيات اللي حولها في الصفحة اللي قبل أو بعد.</p>';
  }
  $('mpShare').disabled = !paras;
  txt.scrollTop = 0; requestAnimationFrame(cue);
  pop.focus({ preventScroll: true });
}
// how much of the explanation is left: a gold line under the title, and «كمّل القراءة» over a fade until the end
function cue() {
  const t = $('mpTxt'); if (!t) return;
  const max = t.scrollHeight - t.clientHeight;
  $('mpProg').style.width = (max > 4 ? Math.min(1, t.scrollTop / max) * 100 : 100) + '%';
  $('mpPop').classList.toggle('done', t.scrollTop >= max - 8);
}
function closePop(quiet) {
  clearTimeout(timer); timer = 0;
  const v = $('mpage'); if (v) v.classList.remove('peek');
  if (pageEl) pageEl.classList.remove('peek');
  const pop = $('mpPop');
  if (pop && open) { pop.classList.remove('on'); setTimeout(() => { if (!open) { pop.hidden = true; band(null); } }, 260); }
  if (open && !quiet && /^#m\d+\//.test(location.hash)) history.replaceState(null, '', '#m' + PG);
  open = null; fromHash = false;
}
// saving the open explanation in «محفوظاتي»
function saveBtn() {
  const b = $('mpSave'); if (!b) return;
  const on = saved().some(x => x.k === open);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'محفوظة، اضغط لشيلها' : 'احفظ');
}
const isH = x => x.startsWith('<h4 class="mp-h">');
const plain = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
async function toggleSave() {
  const k = open; if (!k) return;
  let list = saved();
  if (list.some(x => x.k === k)) { list = list.filter(x => x.k !== k); lsSet(SKEY, JSON.stringify(list)); saveBtn(); api.toast('شلتها من محفوظاتي.'); return; }
  const e = await explain(at || byPg[PG]);
  const t = plain((e.out[k] || []).filter(x => !isH(x)).join(' '));
  const cut = (x, n) => x.length <= n ? x : x.slice(0, x.lastIndexOf(' ', n) > n * .6 ? x.lastIndexOf(' ', n) : n) + '…';
  list.unshift({ k, pg: PG, at: Date.now(), v: cut(e.verse[k] || '', 140), t: cut(t, 220) });
  lsSet(SKEY, JSON.stringify(list.slice(0, 500)));
  saveBtn();
  api.toast('انحفظت في محفوظاتي.');
}
function wire(el) {
  $('mpX').onclick = () => closePop();
  $('mpScrim').onclick = () => closePop();
  $('mpSave').onclick = toggleSave;
  $('mpMark').onclick = () => { const b = $('mpMk'); b.hidden = !b.hidden; $('mpMark').setAttribute('aria-expanded', String(!b.hidden)); markStrip(); };
  $('mpMk').addEventListener('click', e => {
    const s = e.target.closest('.mk-s'), c = e.target.closest('.mk-c');
    if (s) setMark(+s.dataset.i);
    else if (e.target.closest('.mk-ed')) markStrip(true, '.mk-c[aria-checked="true"]');
    else if (e.target.closest('.mk-done')) markStrip(false, '.mk-ed');
    else if (c && !c.disabled) { const m = marks(); m[+c.dataset.i].c = +c.dataset.c; setMarks(m); drawMarks(); barMarks(); markStrip(true, `.mk-c[data-i="${c.dataset.i}"][data-c="${c.dataset.c}"]`); }
  });
  $('mpMks').addEventListener('click', e => { const d = e.target.closest('.mp-mkd'); if (d) goMark(+d.dataset.i); });
  // a tap anywhere on the page (its margins too) shows or hides the bars
  [$('mpHdr'), $('mpFtr')].forEach(x => x && x.addEventListener('click', () => { if (!open) setChrome(!chrome); }));
  $('mpShare').onclick = () => { if (open) SHARE.open(open); };
  $('mpFull').onclick = () => { const ks = LINES && pageKeys(LINES); if (ks && ks.length) openPop(ks[0]); };
  $('mpTxt').addEventListener('click', e => {
    const n = e.target.closest('.mp-near'); if (n) { openPop(n.dataset.k); return; }
    const m = e.target.closest('.mp-sm'); if (!m) return;
    const d = $('mpTxt').querySelector('.mp-srcs'), li = d && d.querySelector(`li[data-s="${m.dataset.s}"]`); if (!li) return;
    d.open = true; d.querySelectorAll('li.on').forEach(x => x.classList.remove('on')); li.classList.add('on');
    li.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  $('mpStage').addEventListener('click', e => { if (e.target.closest('.mp-retry')) { PG = 0; showPage(el, location.hash.slice(1)); } });
  $('mpMore').onclick = () => { const t = $('mpTxt'); t.scrollBy({ top: t.clientHeight * .8, behavior: 'smooth' }); };
  $('mpTxt').addEventListener('scroll', cue, { passive: true });
  el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => turn(+b.dataset.go));
  el.querySelectorAll('[data-step]').forEach(b => b.onclick = () => { const ks = pageKeys(LINES), k = ks[ks.indexOf(open) + +b.dataset.step]; if (k) openPop(k); });
  const st = $('mpStage');
  // hold an ayah to open its explanation; a sideways swipe turns the page; a plain tap shows or hides the bars
  st.onpointerdown = e => {
    if (open) return;
    // while the next page is still loading, the old page has already slid out: leave it, a swipe still turns (below)
    const ready = !!LINES;
    if (ready && pageEl && pageEl.style.transform) { pageEl.classList.remove('drag'); pageEl.style.transform = ''; pageEl.style.opacity = ''; }
    if (!(e.target.closest && e.target.closest('a,button'))) try { st.setPointerCapture(e.pointerId); } catch (_) {}
    x0 = lx = e.clientX; y0 = e.clientY; t0 = Date.now(); lt = e.timeStamp; vx = 0; held = false; drag = false;
    const w = e.target.closest && e.target.closest('.w[data-k]'); clearTimeout(timer); timer = 0;
    if (!w || !ready) return;
    const k = w.dataset.k;
    timer = setTimeout(() => { timer = 0; held = true; band(k, true); setTimeout(() => openPop(k), 110); }, 350);
  };
  st.onpointermove = e => {
    if (x0 == null || held || open) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (timer && Math.hypot(dx, dy) > 12) { clearTimeout(timer); timer = 0; }
    if (!drag && !timer && LINES && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { drag = true; if (pageEl) pageEl.classList.remove('snap', 'turn-l', 'turn-r'); }
    if (drag && pageEl) {
      // past the first or last page the page only gives a little
      const end = !byPg[PG + (dx > 0 ? 1 : -1)], x = end ? dx * .25 : dx;
      pageEl.classList.add('drag'); pageEl.style.transform = `translateX(${x}px)`; pageEl.style.opacity = end ? '' : String(1 - Math.min(.5, Math.abs(dx) / innerWidth * .6));
      vx = (e.clientX - lx) / Math.max(1, e.timeStamp - lt); lx = e.clientX; lt = e.timeStamp;
    }
  };
  st.onpointerup = st.onpointercancel = e => {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    const was = drag; drag = false;
    if (was && pageEl && (held || open)) { pageEl.classList.remove('drag'); pageEl.style.transform = ''; pageEl.style.opacity = ''; }
    if (held || open) return;
    // a sideways swipe turns the page: to the right is the next page, as in a printed mushaf
    if (was && pageEl) {
      const d = dx > 0 ? 1 : -1, pg = pageEl;
      pg.classList.remove('drag'); pg.classList.add('snap');
      if (byPg[PG + d] && e.type === 'pointerup' && Math.abs(dx) > Math.abs(dy) * 1.2 && (Math.abs(dx) > innerWidth * .2 || (Math.abs(dx) > 40 && e.timeStamp - lt < 100 && Math.abs(vx) > .35 && Math.sign(vx) === d))) {
        pg.style.transform = `translateX(${d * innerWidth}px)`; pg.style.opacity = '0';
        setTimeout(() => turn(d), 150);
      } else { pg.style.transform = ''; pg.style.opacity = ''; }
      return;
    }
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx > 0 ? 1 : -1);
    else if (e.type === 'pointerup' && Math.hypot(dx, dy) < 10) setChrome(!chrome);
  };
  st.oncontextmenu = e => e.preventDefault();
}
addEventListener('keydown', e => {
  if (!PG || !$('mpage') || $('mpage').hidden) return;
  if (e.key === 'Escape') { if ($('mpShr') && !$('mpShr').hidden) closeShare(); else if (open) closePop(); return; }
  if (open) return;
  if (e.key === 'ArrowLeft') turn(1); else if (e.key === 'ArrowRight') turn(-1);
});
let rz = 0;
addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if ($('mpage') && !$('mpage').hidden && LINES) draw(); }, 150); });

// ---------- «شارك»: an ayah and its explanation as pictures for social media ----------
// A picture of the ayah's own lines from the mushaf page (green band, the rest faded) with a line of the explanation,
// or a carousel of the whole explanation with its headings and coloured verses. Drawn on a canvas in the page's own fonts, so
// the picture matches what the reader sees; shared with the link that opens this ayah (#m546/59:5).
const SHARE = (() => {
  const C = { paper: '#FCF9F1', ink: '#1C1814', soft: '#93795A', gold: '#9C7E4E', beige: '#EADCBD', light: '#FBF6EA', band: 'rgba(120,228,170,.45)' };
  const V = 'Vazirmatn', HEAD = '#2D5A8C', VERSE = '#1E7A55';
  let K = null, PGN = 0, L = null, paras = [], rich = [], mode = 'pic', size = 'story', imgs = [];
  const el = () => $('mpShr');
  const link = () => `${location.origin}${location.pathname}#m${PGN}/${K}`;
  const ref = () => { const [s, a] = K.split(':'); return `سورة ${NAMES[s] || ''} · الآية ${AR(a)}`; };
  const META = /الصفحة|التفسير|المفسر|الآية الجاية|ذكرنا|سبق|[:：]$/;
  const sentences = () => paras.flatMap(p => p.split(/(?<=[.؟!])\s+/)).map(x => x.trim()).filter(x => x.length > 25 && x.length < 260 && !/[:：]$/.test(x));
  const lead = (max = 230) => { const all = sentences(), ss = all.filter(x => !META.test(x)); const src = ss.length ? ss : all; let t = ''; for (const x of src) { if ((t + ' ' + x).length > max) break; t = (t + ' ' + x).trim(); } return t || (src[0] || ''); };
  function wrap(ctx, text, w) {
    const out = []; let line = '';
    for (const word of text.split(/\s+/)) { const t = line ? line + ' ' + word : word; if (ctx.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; }
    if (line) out.push(line);
    return out;
  }
  // a justified Arabic line: the gaps grow, the words keep their shape (the last line of a paragraph stays to the right)
  function justify(ctx, line, xr, y, w, last) {
    const ws = line.split(' ');
    ctx.textAlign = 'right';
    if (last || ws.length < 2) { ctx.fillText(line, xr, y); return; }
    const widths = ws.map(t => ctx.measureText(t).width), gap = (w - widths.reduce((a, b) => a + b, 0)) / (ws.length - 1);
    if (gap > ctx.measureText(' ').width * 3.2) { ctx.fillText(line, xr, y); return; }
    let x = xr; ws.forEach((t, i) => { ctx.fillText(t, x, y); x -= widths[i] + gap; });
  }
  // the explanation as the popup shows it: headings, and paragraphs as words whose pieces know if they are verse (.qv)
  function toRich(html) {
    if (isH(html)) return { h: plain(html) };
    const d = document.createElement('div'); d.innerHTML = html;
    const words = []; let glue = false;
    const walk = n => {
      if (n.nodeType === 3) {
        const v = !!(n.parentElement && n.parentElement.closest('.qv'));
        n.textContent.replace(/\s+/g, ' ').split(/( )/).forEach(t => {
          if (t === ' ') { glue = false; return; }
          if (!t) return;
          if (glue && words.length) words[words.length - 1].push({ t, v }); else words.push([{ t, v }]);
          glue = true;
        });
      } else n.childNodes.forEach(walk);
    };
    walk(d);
    return words.length ? { w: words } : null;
  }
  const wW = (ctx, wd) => wd.reduce((a, p) => a + ctx.measureText(p.t).width, 0);
  function wrapW(ctx, words, w) {
    const out = []; let line = [], lw = 0; const sp = ctx.measureText(' ').width;
    for (const wd of words) { const x = wW(ctx, wd); if (line.length && lw + sp + x > w) { out.push(line); line = [wd]; lw = x; } else { lw += (line.length ? sp : 0) + x; line.push(wd); } }
    if (line.length) out.push(line);
    return out;
  }
  function justifyW(ctx, line, xr, y, w, last, ink, verse) {
    const ws = line.map(wd => wW(ctx, wd)), sp = ctx.measureText(' ').width;
    let gap = line.length > 1 ? (w - ws.reduce((a, b) => a + b, 0)) / (line.length - 1) : 0;
    if (last || line.length < 2 || gap > sp * 3.2) gap = sp;
    ctx.textAlign = 'right'; let x = xr;
    line.forEach((wd, i) => { let px = x; wd.forEach(p => { ctx.fillStyle = p.v ? verse : ink; ctx.fillText(p.t, px, y); px -= ctx.measureText(p.t).width; }); x -= ws[i] + gap; });
  }
  // a centred navy heading with a short line on each side, as in the popup
  function heading(ctx, text, cx, y, w, fs) {
    ctx.font = `700 ${fs}px ${V}`; ctx.fillStyle = HEAD; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.direction = 'rtl';
    const lines = wrap(ctx, text, w - 2 * (fs * 1.6 + 24));
    lines.forEach((ln, i) => ctx.fillText(ln, cx, y + fs * 1.5 * i + fs));
    const tw = Math.max(...lines.map(l => ctx.measureText(l).width)), my = y + fs * .62, lw = fs * 1.6;
    ctx.globalAlpha = .45; ctx.fillRect(cx - tw / 2 - 24 - lw, my, lw, 3); ctx.fillRect(cx + tw / 2 + 24, my, lw, 3); ctx.globalAlpha = 1;
    return lines.length * fs * 1.5;
  }
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  function frame(ctx, W, H) {
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(169,140,95,.5)'; ctx.lineWidth = 3; rr(ctx, 34, 34, W - 68, H - 68, 34); ctx.stroke();
    ctx.strokeStyle = 'rgba(169,140,95,.25)'; ctx.lineWidth = 1.5; rr(ctx, 48, 48, W - 96, H - 96, 26); ctx.stroke();
  }
  // the surah title, drawn like the page: the Complex's frame glyph over a beige band, the calligraphic name inside
  function title(ctx, cx, cy, w) {
    const bw = w / 8, s = +K.split(':')[0];
    ctx.save();
    ctx.fillStyle = C.beige; ctx.fillRect(cx - w / 2 + w * .006, cy - bw * .43, w * .988, bw * .86);
    ctx.fillStyle = '#FDF9F0'; ctx.beginPath(); ctx.ellipse(cx, cy, w * .245, bw * .33, 0, 0, Math.PI * 2); ctx.fill();
    ctx.font = `${bw}px qbs`; ctx.fillStyle = C.gold; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fw = ctx.measureText(FRAME).width; ctx.save(); ctx.translate(cx, cy); ctx.scale(w / fw, 1); ctx.fillText(FRAME, 0, 0); ctx.restore();
    ctx.font = `${bw * .6}px qsn`; ctx.fillStyle = '#2E2418'; ctx.direction = 'rtl'; ctx.fillText(SN(s), cx, cy);
    ctx.restore();
  }
  // the ayah's own lines from the page, the ayah on a green band and the rest of each line faded
  function mushaf(ctx, xr, y, w, maxH) {
    const fam = 'qp' + PGN, rows = L.filter(l => l.r && l.r.some(r => r[0] === K));
    const toks = rows.map(l => l.r.flatMap(r => r[1].split(' ').map(g => ({ g, k: r[0] }))));
    const kt = toks[toks.length - 1].filter(t => t.k === K), numTok = K !== NEXTK && kt.length ? kt[kt.length - 1] : null;
    ctx.font = `100px ${fam}`;
    const nat = toks.map(r => r.reduce((a, t) => a + ctx.measureText(t.g).width, 0));
    const fullW = Math.max(...L.filter(l => l.r && !l.c).map(l => l.r.reduce((a, r) => a + ctx.measureText(r[1].replace(/ /g, '')).width, 0))) || Math.max(...nat);
    let fs = 100 * w / fullW;
    if (rows.length * fs * 1.9 > maxH) fs = maxH / (rows.length * 1.9);
    const lh = fs * 1.9;
    ctx.font = `${fs}px ${fam}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.direction = 'ltr';
    toks.forEach((r, i) => {
      const cy = y + lh * i + lh / 2, ws = r.map(t => ctx.measureText(t.g).width), sum = ws.reduce((a, b) => a + b, 0);
      const full = !rows[i].c, gap = full && r.length > 1 ? (w - sum) / (r.length - 1) : fs * .22;
      let x = full ? xr : xr - (w - (sum + gap * (r.length - 1))) / 2;
      const pos = r.map((t, j) => { x -= ws[j]; const p = x; x -= gap; return p; });
      const on = r.map((t, j) => t.k === K ? j : -1).filter(j => j >= 0);
      if (on.length) {
        const a = Math.min(...on.map(j => pos[j])), b = Math.max(...on.map(j => pos[j] + ws[j])), pd = lh * .16;
        ctx.fillStyle = C.band; rr(ctx, a - pd, cy - lh * .42, b - a + 2 * pd, lh * .84, lh * .28); ctx.fill();
      }
      ctx.lineJoin = 'round';   // the QCF4 letters carry their own weight; only the ayah number gets the page's thin stroke
      r.forEach((t, j) => { const col = t === numTok ? '#6E4712' : t.k === K ? C.ink : 'rgba(30,26,21,.28)'; ctx.fillStyle = col; ctx.fillText(t.g, pos[j], cy); if (t === numTok) { ctx.strokeStyle = col; ctx.lineWidth = fs * .018; ctx.strokeText(t.g, pos[j], cy); } });
    });
    ctx.direction = 'rtl';
    return rows.length * lh;
  }
  function refLine(ctx, cx, y, sz) {
    ctx.font = `600 ${sz}px ${V}`; ctx.fillStyle = C.gold; ctx.textAlign = 'center'; ctx.direction = 'rtl'; ctx.textBaseline = 'middle';
    ctx.fillText(ref() + ' · صفحة ' + AR(PGN), cx, y);
  }
  function divider(ctx, cx, y, w) {
    const g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
    g.addColorStop(0, 'rgba(169,140,95,0)'); g.addColorStop(.5, 'rgba(169,140,95,.8)'); g.addColorStop(1, 'rgba(169,140,95,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - w / 2, y, w, 2);
    ctx.save(); ctx.translate(cx, y + 1); ctx.rotate(Math.PI / 4); ctx.fillStyle = C.gold; ctx.fillRect(-7, -7, 14, 14); ctx.restore();
  }
  function para(ctx, text, xr, y, w, fs, lhK, color, maxLines) {
    ctx.font = `500 ${fs}px ${V}`; ctx.fillStyle = color; ctx.direction = 'rtl'; ctx.textBaseline = 'alphabetic';
    let lines = wrap(ctx, text, w); if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] += '…'; }
    lines.forEach((ln, i) => justify(ctx, ln, xr, y + fs * lhK * i + fs, w, i === lines.length - 1));
    return lines.length * fs * lhK;
  }
  const canvas = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d'); ctx.direction = 'rtl'; return [c, ctx]; };
  // 1: the picture (story 1080×1920 or post 1080×1350)
  function picture() {
    const W = 1080, story = size === 'story', H = story ? 1920 : 1350, [c, ctx] = canvas(W, H), pd = 96, w = W - 2 * pd;
    frame(ctx, W, H);
    // the block is drawn on a scratch canvas, then centred between the frame and the reference line
    const [s, sx] = canvas(W, H); let y = 0;
    title(sx, W / 2, y + w / 16, w); y += w / 8 + (story ? 60 : 36);
    y += mushaf(sx, W - pd, y, w, story ? 560 : 400) + (story ? 60 : 36);
    divider(sx, W / 2, y, 300); y += story ? 70 : 50;
    // the explanation gets only the lines that fit above the reference line, so the two never overlap
    const top = story ? 150 : 110, bot = H - (story ? 220 : 170), pfs = story ? 46 : 40;
    const room = Math.max(1, Math.floor((bot - top - y - 20) / (pfs * 1.95)));
    y += para(sx, lead(story ? 420 : 230), W - pd - 10, y, w - 20, pfs, 1.95, '#2E271E', Math.min(story ? 11 : 5, room));
    const off = Math.max(top, top + (bot - top - y) / 2);
    ctx.drawImage(s, 0, 0, W, y + 20, 0, off, W, y + 20);
    refLine(ctx, W / 2, H - (story ? 150 : 110), story ? 34 : 30);
    return [c];
  }
  // 2: the carousel: the ayah first, then the explanation in slides, then where to read the rest
  function carousel() {
    const W = 1080, H = 1350, out = [], pd = 100, w = W - 2 * pd;
    let [c, ctx] = canvas(W, H); frame(ctx, W, H);
    let y = 150; title(ctx, W / 2, y, w); y += w / 8 * .7 + 60;
    y += mushaf(ctx, W - pd, y, w, 520) + 50;
    divider(ctx, W / 2, y, 300);
    ctx.font = `600 38px ${V}`; ctx.fillStyle = '#5E4B30'; ctx.textAlign = 'center'; ctx.fillText('شرحها في الصور الجاية ←', W / 2, y + 90);
    refLine(ctx, W / 2, H - 110, 30); out.push(c);
    const fs = 40, lhK = 1.95, hfs = 46, top = 170, bottom = H - 150, mctx = canvas(10, 10)[1];
    let slide = null, sy = 0;
    const start = () => { [c, ctx] = canvas(W, H); frame(ctx, W, H); refLine(ctx, W / 2, 110, 28); slide = c; sy = top; out.push(c); };
    const setF = x => { x.font = `500 ${fs}px ${V}`; x.direction = 'rtl'; x.textBaseline = 'alphabetic'; };
    for (const it of rich) {
      if (it.h) {
        mctx.font = `700 ${hfs}px ${V}`;
        const hh = wrap(mctx, it.h, w - 2 * (hfs * 1.6 + 24)).length * hfs * 1.5;
        // a heading never ends a slide: it needs room for itself and two lines under it
        if (!slide || sy + (sy > top ? hfs * .9 : 0) + hh + fs * lhK * 2.4 > bottom) start();
        if (sy > top) sy += hfs * .9;
        ctx.fillStyle = HEAD; sy += heading(ctx, it.h, W / 2, sy, w, hfs) + fs * .7;
        continue;
      }
      setF(mctx);
      let lines = wrapW(mctx, it.w, w);
      while (lines.length) {
        if (!slide || sy + fs * lhK * 2 > bottom) start();
        const fit = Math.max(1, Math.floor((bottom - sy) / (fs * lhK)));
        const part = lines.slice(0, fit); lines = lines.slice(fit);
        setF(ctx);
        part.forEach((ln, i) => justifyW(ctx, ln, W - pd, sy + fs * lhK * i + fs, w, !lines.length && i === part.length - 1, '#2E271E', VERSE));
        sy += part.length * fs * lhK + (lines.length ? 0 : fs * .9);
        if (lines.length) slide = null;
      }
    }
    [c, ctx] = canvas(W, H); frame(ctx, W, H);
    title(ctx, W / 2, 470, w);
    ctx.font = `700 52px ${V}`; ctx.fillStyle = '#3B2F20'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('اقرأ شرح الصفحة كامل', W / 2, 700);
    ctx.font = `500 38px ${V}`; ctx.fillStyle = C.soft; ctx.fillText('مع المصحف صفحة صفحة', W / 2, 775);
    refLine(ctx, W / 2, H - 110, 30); out.push(c);
    const keep = out.length > 20 ? out.slice(0, 19).concat(out[out.length - 1]) : out;
    keep.forEach((cv, i) => { if (!i) return; const x = cv.getContext('2d'); x.font = `600 28px ${V}`; x.fillStyle = C.soft; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(AR(i + 1) + ' / ' + AR(keep.length), W / 2, H - 70); });
    return keep;
  }
  function render() {
    const e = el(); if (!e) return;
    try { imgs = mode === 'car' ? carousel() : picture(); } catch (err) { imgs = []; }
    const box = e.querySelector('.mp-prev');
    if (!imgs.length) { box.innerHTML = '<p class="mp-wait">ما قدرنا نرسم الصورة.</p>'; return; }
    const urls = imgs.map(cv => cv.toDataURL('image/jpeg', .88));
    box.innerHTML = imgs.length > 1 ? `<div class="mp-strip">${urls.map((u, i) => `<img src="${u}" alt="صورة ${AR(i + 1)} من ${AR(urls.length)}">`).join('')}</div><span class="mp-cnt">${AR(imgs.length)} صور</span>` : `<img src="${urls[0]}" alt="صورة الآية للمشاركة">`;
    e.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    e.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === size)));
    e.querySelector('.mp-opts').hidden = mode === 'car';
  }
  async function open(k) {
    const e = el(); if (!e || !LINES) return;
    K = k; PGN = PG; L = LINES;
    const ex = await explain(at || byPg[PG]);
    // ﷺ in words: the app font has no glyph for it, and the fallback comes out as a smudge on the canvas
    const items = (ex.out[k] || []).map(x => x.replace(/\uFDFA/g, 'صلى الله عليه وسلم'));
    paras = items.filter(x => !isH(x)).map(plain).filter(Boolean);
    rich = items.map(toRich).filter(Boolean);
    e.innerHTML = `<div class="mp-sh"><b>شارك الآية</b><button class="mp-cb" type="button" data-x aria-label="إغلاق">${ICO.x}</button></div>
      <div class="mp-seg" role="group" aria-label="نوع المشاركة"><button type="button" data-mode="pic">صورة</button><button type="button" data-mode="car">كاروسيل</button></div>
      <div class="mp-prev"><p class="mp-wait">لحظة…</p></div>
      <div class="mp-opts" role="group" aria-label="المقاس"><button type="button" data-size="story">ستوري</button><button type="button" data-size="post">بوست</button></div>
      <div class="mp-acts"><button class="sec" type="button" data-copy aria-label="انسخ الرابط">${ICO.link}</button><button class="sec" type="button" data-dl aria-label="احفظ الصور">${ICO.dl}</button><button class="go" type="button" data-share>${ICO.share}شارك</button></div>`;
    e.hidden = false; void e.offsetWidth; e.classList.add('on');
    await Promise.all(['500', '600', '700'].map(w => document.fonts.load(`${w} 40px ${V}`, 'ا')).concat(bsml().catch(() => null), names().catch(() => null)));
    render();
  }
  function close() { const e = el(); if (!e || e.hidden) return; e.classList.remove('on'); setTimeout(() => { if (!e.classList.contains('on')) e.hidden = true; }, 360); }
  async function files() {
    const blobs = await Promise.all(imgs.map(cv => new Promise(r => cv.toBlob(r, 'image/jpeg', .92))));
    const [s, a] = K.split(':');
    return blobs.map((b, i) => new File([b], `${NAMES[s] || s}-${a}${blobs.length > 1 ? '-' + (i + 1) : ''}.jpg`, { type: 'image/jpeg' }));
  }
  const copy = t => { try { navigator.clipboard.writeText(t).catch(() => {}); } catch (e) {} };
  function download(fs) { fs.forEach((f, i) => setTimeout(() => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, i * 250)); }
  async function doShare() {
    if (!imgs.length) return;
    const fs = await files(), text = `${ref()}\n${link()}`;
    if (navigator.canShare && navigator.canShare({ files: fs })) { try { await navigator.share({ files: fs, text }); } catch (e) {} return; }
    download(fs); copy(text); api.toast('انحفظت الصور، والرابط انتسخ.');
  }
  document.addEventListener('click', e => {
    const s = el(); if (!s || s.hidden || !s.contains(e.target)) return;
    const t = e.target.closest('button'); if (!t) return;
    if ('x' in t.dataset) return close();
    if (t.dataset.mode) { mode = t.dataset.mode; return render(); }
    if (t.dataset.size) { size = t.dataset.size; return render(); }
    if ('copy' in t.dataset) { copy(link()); return api.toast('انتسخ رابط الآية.'); }
    if ('dl' in t.dataset) { files().then(download); return api.toast(imgs.length > 1 ? 'تنحفظ ' + AR(imgs.length) + ' صور.' : 'انحفظت الصورة.'); }
    if ('share' in t.dataset) return doShare();
  });
  return { open, close };
})();
const closeShare = () => SHARE.close();

// ---------- «محفوظاتي» (#mahfuzat) ----------
function showSaved(el) {
  const list = saved();
  document.title = 'محفوظاتي';
  el.innerHTML = `<header class="top"><div><a class="sec-back" href="#m${resume().p.pg}">${ICO.back}المصحف</a><h1 class="h-title">محفوظاتي</h1></div></header>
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
  if (v !== 'mpage') { closePop(true); closeShare(); }
  if (v === 'mushaf') show($('mushaf'));
  else if (v === 'mpage') showPage($('mpage'), h);
  else if (v === 'mahfuzat') showSaved($('mahfuzat'));
}

return { init: a => { api = Object.assign(api, a); index(); journeyLink(); }, owns: h => h === 'mushaf', route, showView, views: ['mushaf', 'mpage', 'mahfuzat'], show, door, reader, barHead, doneText, take, giftOf, storyLink, juzOf: s => JUZ[s.juz] };
})();
