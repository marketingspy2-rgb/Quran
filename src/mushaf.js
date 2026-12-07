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
let api = { isDone: () => false, last: () => null, storyOf: () => null };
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
    <span class="ms-door-in"><span class="ms-door-k">طريقة ثانية للقراءة</span><b>اقرأ مع مصحفك، صفحة صفحة</b>
    <small>${r.fresh ? 'افتح مصحف المدينة، وكل صفحة فيه لها قصة هنا: من أي آية لأي آية، بالترتيب.' : `${r.k}: صفحة ${AR(r.p.pg)}، ${esc(namesOf(r.p).join(' و'))}${n ? ` · قريت ${AR(n)} من ٦٠٤` : ''}`}</small></span></a>`;
}

// ---------- the index screen (#mushaf) ----------
function show(el) {
  if (!el) return;
  const r = resume(), n = doneCount(MUSHAF), pct = Math.round(n / MUSHAF.length * 100);
  const juz = Object.keys(JUZ).map(Number).sort((a, b) => a - b);
  el.innerHTML = `<header class="top"><h1 class="h-title">مع المصحف</h1></header>
  <div class="ms-intro"><p>افتح مصحف المدينة على أي صفحة، وافتح نفس الصفحة هنا. القصة تقول لك من أي آية لأي آية، وتمشي معك آية آية بالترتيب: الكلمة الغريبة، والقصة، واللطيفة. ولما تخلص الصفحة تربطك باللي بعدها.</p></div>
  <a class="ms-go" href="#${r.p.slug}"><span class="ms-go-pg" aria-hidden="true">${AR(r.p.pg)}</span><span><span class="pill">${r.k}</span><b>صفحة ${AR(r.p.pg)}</b><small>${esc(namesOf(r.p).map(x => 'سورة ' + x).join('، '))} · ${esc(r.p.sub)}</small></span></a>
  <form class="ms-jump" id="msJump"><label for="msPg">افتح صفحة</label><input id="msPg" type="text" inputmode="numeric" autocomplete="off" placeholder="١ إلى ٦٠٤" aria-describedby="msErr"><button class="btn primary small" type="submit">افتح</button><p class="ms-err" id="msErr" aria-live="polite"></p></form>
  ${n ? `<div class="ms-prog"><div class="ms-prog-h"><b>قريت ${AR(n)} من ٦٠٤ صفحة</b><span>${pct ? AR(pct) + '٪' : ''}</span></div><span class="bar"><i style="width:${pct}%"></i></span></div>` : ''}
  <h2 class="grp">الأجزاء</h2>
  <div class="ms-juz">${juz.map(j => {
    const list = JUZ[j], d = doneCount(list), t = list.find(p => !api.isDone(p.slug)) || list[0];
    return `<a class="ms-j${d === list.length ? ' done' : ''}" href="#${t.slug}"><b>الجزء ${AR(j)}</b><small>صفحة ${AR(list[0].pg)} إلى ${AR(list[list.length - 1].pg)}</small>${d ? `<span class="ms-j-bar"><i style="width:${Math.round(d / list.length * 100)}%"></i></span>` : ''}</a>`;
  }).join('')}</div>
  <h2 class="grp">السور</h2>
  <div class="ms-surahs">${START.map((pg, i) => {
    const p = pageOfSurah(i + 1); if (!p) return '';
    return `<a href="#${p.slug}"><span class="ms-s-n">${AR(i + 1)}</span><b>${esc(NAMES[i + 1] || '')}</b><small>صفحة ${AR(p.pg)}</small></a>`;
  }).join('')}</div>`;
  const f = $('msJump');
  f.onsubmit = e => {
    e.preventDefault();
    const v = +$('msPg').value.trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    const p = byPg[v];
    if (!p) { $('msErr').textContent = 'اكتب رقم صفحة من ١ إلى ٦٠٤.'; $('msPg').focus(); return; }
    $('msErr').textContent = '';
    location.hash = p.slug;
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
  return p ? `<a class="pill ms-alt" href="#${p.slug}">مع المصحف · صفحة ${AR(p.pg)}</a>` : '';
}

return { init: a => { api = Object.assign(api, a); index(); }, owns: h => h === 'mushaf', show, door, reader, barHead, doneText, take, giftOf, storyLink, juzOf: s => JUZ[s.juz] };
})();
