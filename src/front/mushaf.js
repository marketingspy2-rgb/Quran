// The mushaf: the whole app. The page and its hold-to-read explanation are the approved «آية» design (src/mushaf.js).
// Nothing leads out of it: an ayah's sources unfold under its explanation, then everything else written about it, and each
// opens in the same window, in the same dress (the layer). What belongs to no single ayah is in the index: the surahs, the
// juz, the topics, the saved. «رجوع» goes one step back, ✕ closes everything onto the page and lights the ayah for a moment.
const MUSHAF = (() => {
'use strict';
let byPg = {}, START = [], NAMES = {};
function init() { byPg = IX.page; START = M.surahs.map(s => s.pg); M.surahs.forEach(s => (NAMES[s.n] = s.name)); }
const numsOf = p => { const o = [p.num].concat((p.also || []).map(a => a.num)); START.forEach((pg, i) => { if (pg === p.pg && !o.includes(i + 1)) o.push(i + 1); }); return o; };
const pageNames = p => numsOf(p).map(n => NAMES[n]);
const surahsLabel = names => names.length === 1 ? 'سورة ' + names[0] : (names.length === 2 ? 'سورتا ' : 'سور ') + names.join(' و');
const PKEY = 'p2-mpage', SKEY = 'p2-saved';
const saved = () => jget(SKEY, []);
// three coloured marks, one ayah each, to come back to; the reader picks each one's colour out of six (as live since PR #157)
const MKEY = 'p2-marks';
const PAL = [['أحمر', 'حمراء', '#E0524A'], ['برتقالي', 'برتقالية', '#EE8A2E'], ['أصفر', 'صفراء', '#E3B728'], ['أخضر', 'خضراء', '#3FA866'], ['أزرق', 'زرقاء', '#3D82D6'], ['بنفسجي', 'بنفسجية', '#8A5CC9']];
const marks = () => {
  let m = jget(MKEY, null);
  if (!Array.isArray(m) || m.length !== 3) m = [{}, {}, {}];
  const used = new Set(), seen = new Set();
  return m.map((x, i) => {
    x = x && typeof x === 'object' ? x : {};
    let c = Number.isInteger(x.c) && PAL[x.c] && !used.has(x.c) ? x.c : [0, 4, 3][i];
    if (used.has(c)) c = PAL.findIndex((_, j) => !used.has(j));
    used.add(c);
    const o = { c };
    if (typeof x.k === 'string' && /^\d{1,3}:\d{1,3}$/.test(x.k) && byPg[+x.pg] && NAMES[x.k.split(':')[0]] && !seen.has(x.k)) { seen.add(x.k); o.k = x.k; o.pg = +x.pg; }
    return o;
  });
};
const mcol = x => PAL[x.c][2], mname = x => PAL[x.c][0], mfem = x => PAL[x.c][1];
const mwhere = x => { const [su, a] = x.k.split(':'); return `سورة ${NAMES[su]}، الآية ${AR(a)}`; };
const marksOn = () => marks().map((x, i) => [x, i]).filter(([x]) => x.k);
const unmark = i => { const m = marks(); m[i] = { c: m[i].c }; jset(MKEY, m); };
let flashNext = -1;
const FONTS = {}, LAY = {}, EXP = {};
const face = (key, name, url) => FONTS[key] || (FONTS[key] = (() => { const f = new FontFace(name, `url(${url})`, { display: 'block' }); document.fonts.add(f); return f.load().catch(e => { document.fonts.delete(f); delete FONTS[key]; throw e; }); })());
// ?e=1441: the edition of the print the fonts and lines follow (phones that kept the older edition's files fetch these)
const font = pg => face(pg, 'qp' + pg, `mushaf/f/${pad3(pg)}.woff2?e=1441`);
const bsml = () => face('bs', 'qbs', 'mushaf/bsml.woff2');
// «سورة …» as one glyph of the Complex's QCF4_QBSML font (U+F100 + surah - 1); the frame comes from QCF2BSML
const names = () => face('sn', 'qsn', 'mushaf/names.woff2');
const SN = s => String.fromCharCode(0xF100 + s - 1), FRAME = '\uFC20';
const HIZB_PAGES = [1,5,7,9,11,14,17,19,22,24,27,29,32,34,37,39,42,44,46,49,51,54,56,59,62,64,67,69,72,74,77,79,82,84,87,89,92,94,97,100,102,104,106,109,112,114,117,119,121,124,126,129,132,134,137,140,142,144,146,148,151,154,156,158,162,164,167,170,173,175,177,179,182,184,187,189,192,194,196,199,201,204,206,209,212,214,217,219,222,224,226,228,231,233,236,238,242,244,247,249,252,254,256,259,262,264,267,270,272,275,277,280,282,284,287,289,292,295,297,299,302,304,306,309,312,315,317,319,322,324,326,329,332,334,336,339,342,344,347,350,352,354,356,359,362,364,367,369,371,374,377,379,382,384,386,389,392,394,396,399,402,404,407,410,413,415,418,420,422,425,426,429,431,433,436,439,442,444,446,449,451,454,456,459,462,464,467,469,472,474,477,479,482,484,486,488,491,493,496,499,502,505,507,510,513,515,517,519,522,524,526,529,531,534,536,539,542,544,547,550,553,554,558,560,562,564,566,569,572,575,577,579,582,585,587,589,591,594,596,600];
const HIZB = {};
HIZB_PAGES.forEach((pg, i) => { if (!HIZB[pg]) HIZB[pg] = ['', '١/٤ ', '١/٢ ', '٣/٤ '][i % 4] + 'الحزب ' + AR(Math.floor(i / 4) + 1); });
const juzOfPg = pg => pg <= 21 ? 1 : Math.min(30, Math.floor((pg - 22) / 20) + 2);   // how the layout files are grouped
const layout = pg => { const j = juzOfPg(pg); return (LAY[j] || (LAY[j] = getJSON(`mushaf/l/j${pad2(j)}.json?e=1441`).catch(e => { delete LAY[j]; throw e; }))).then(all => { if (!all[pg]) throw new Error('no page ' + pg); return all[pg]; }); };
// the basmala line: one glyph of the page 1 font (QCF4 has three forms; the layout names the one printed)
const BISM = b => String.fromCharCode(b > 1 ? b : 0xF8D6);
const keysOf = a => { const [su, a1, , a2] = a.split(':').map(Number); const out = []; for (let x = a1; x <= (a2 || a1); x++) out.push(su + ':' + x); return out; };
const pageKeys = L => { const o = []; for (const l of L) for (const r of l.r || []) if (!o.includes(r[0])) o.push(r[0]); return o; };
const inRange = (p, k) => { const [s, a] = k.split(':').map(Number); return cmpK(p.from, [s, a]) <= 0 && cmpK([s, a], p.to) <= 0; };
// the line that closes a page's sources, where the page has it: its examples from today are ours
const OURS = 'الأمثلة من حياتنا اليوم من عندنا، وليست منقولة عن المفسرين.';
// what the page's explanation says about each ayah (the live explain(), reading the packed page files). Two fixes
// found by the review: verse lines that follow one another share the explanation that comes after them (before, only
// the last one got it, and 380 ayat showed none), and a verse line counts as an ayah of this page when the page's own
// explanation covers it, even if the page font draws it on the next page (56 ayat)
function explain(p) {
  // (a surah hidden from the control panel until it is published: its pages open, without their explanation)
  if (!p || HID.has(p.num)) return Promise.resolve({ out: {}, verse: {}, src: {}, own: '', ok: true });
  return EXP[p.pg] || (EXP[p.pg] = Promise.all([getText(`stories/${p.slug}.html`), layout(p.pg).catch(() => null)]).then(([html, L]) => {
    const box = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html').body.firstChild;
    const on = new Set(L ? pageKeys(L.l) : []), mine = k => on.has(k) || inRange(p, k);
    const out = {}, verse = {}, src = {};
    box.querySelectorAll('details.sources li[id]').forEach(li => { li.querySelectorAll('.src-back').forEach(x => x.remove()); src[li.id.slice(4)] = li.innerHTML.trim(); });
    const own = [...box.querySelectorAll('details.sources .src-x')].some(x => x.textContent.trim() === OURS) ? OURS : '';
    const add = (ks, h) => ks.forEach(k => (out[k] = out[k] || []).push(h));
    let cur = null, first = null, textSince = true, pending = [], intro = [];
    for (const el of [...box.children]) {
      // a heading waits: it opens the next ayah's explanation, or the next paragraph's
      if (el.tagName === 'H2') { pending.push(`<h4 class="mp-h">${el.innerHTML}</h4>`); continue; }
      if (el.tagName !== 'P') continue;
      const vs = [...el.querySelectorAll('.v[data-a]')];
      let ks = [...new Set(vs.flatMap(v => keysOf(v.dataset.a)))];
      const bare = vs.length && !el.classList.contains('cond') && vs.reduce((t, v) => t.replace(v.textContent, ''), el.textContent).replace(/[\s.،:؛!؟«»"()\d٠-٩]/g, '') === '';
      if (el.classList.contains('ayah') || (bare && ks.some(mine))) {
        if (ks.some(mine)) ks = ks.filter(mine);
        if (!ks.length) continue;
        ks.forEach(k => { verse[k] = verse[k] || el.querySelector('.v').textContent.trim(); });
        cur = cur && !textSince ? cur.concat(ks.filter(k => !cur.includes(k))) : ks;
        if (!first) first = ks[0];
        if (pending.length) { pending.forEach(h => add(ks, h)); pending = []; }
        textSince = false;
        continue;
      }
      // a phrase tied to a source keeps its dotted line; every other link becomes plain text
      el.querySelectorAll('a').forEach(a => { if (a.classList.contains('sm') && src[a.dataset.s]) { a.removeAttribute('href'); a.setAttribute('role', 'button'); a.tabIndex = 0; } else a.replaceWith(...a.childNodes); });
      if (!cur) { intro.push(...pending, el.innerHTML); pending = []; continue; }
      if (pending.length) { pending.forEach(h => add(cur, h)); pending = []; }
      add(cur, el.innerHTML);
      textSince = true;
    }
    if (cur && pending.length) pending.forEach(h => add(cur, h));
    if (first && intro.length) out[first] = intro.concat(out[first] || []);
    return { out, verse, src, own, ok: true };
  }).catch(() => { delete EXP[p.pg]; return { out: {}, verse: {}, src: {}, own: '', ok: false }; }));
}
// what else is written about an ayah: [weight, kind, id, title, section], the closest first
function relOf(k, pg) {
  const js = [...new Set([juzOfPg(pg), juzOfPg(Math.max(1, pg - 1)), juzOfPg(Math.min(604, pg + 1))])];
  return Promise.all(js.map(j => getJSON(`front/rel/j${pad2(j)}.json`))).then(ds => { for (const d of ds) if (d[k]) return d[k].filter(relOpen); return []; });
}
// not what belongs to a section that is switched off
const relOpen = it => it[1] === 'p' ? !!IX.sec.prophets : !!IX.sec[it[4]] && !isSoon(it[4]);
// where an item opens: an entry at this ayah's verse, a prophet's story at the part that quotes it
function relHref(it, k) {
  const at = k ? '--at-' + k.replace(':', '-') : '';
  if (it[1] === 'e') return 'e-' + it[2].replace('/', '--') + at;
  if (it[1] === 'l') return 'l--' + it[2];
  if (it[1] === 't') { const [j, d] = it[2].split('/'); return `t--${j}--${+d + 1}`; }
  if (it[1] === 'p') { const [id, n] = it[2].split('/'); return 'p--' + id + (n ? '--' + n : '') + at; }
  return 'w--' + it[2] + at;
}
// up to three that speak closely of this ayah (weight 3 and up), from different sections first
function pick3(items) {
  const good = items.filter(it => it[0] >= 3), out = [], used = new Set();
  for (const it of good) { if (out.length < 3 && !used.has(it[4])) { out.push(it); used.add(it[4]); } }
  for (const it of good) { if (out.length < 3 && !out.includes(it)) out.push(it); }
  if (!out.length && items[0] && items[0][0] >= 2) out.push(items[0]);
  return out;
}
// what else is written about the ayah, under its explanation: the closest few, and the rest unfold in place
const relLi = (it, k) => { const h = relHref(it, k), m = /^p--[a-z0-9-]+?--(\d+)/.exec(h); return `<a class="mp-li" href="#${h}"><span><small>${esc(secTitle(it[4]))}${m ? '، الحلقة ' + AR(m[1]) : ''}</small><b>${esc(it[3])}</b></span>${I.chev}</a>`; };
function bridge(k, items) {
  items = items.filter(it => it[0]); // (0: the explanation itself tells it)
  if (!items.length) return '';
  let shown = pick3(items); if (!shown.length || items.length - shown.length < 3) shown = items.slice(0, 5);
  const rest = items.filter(it => !shown.includes(it));
  return `<div class="mp-lib" id="mpLibBox" tabindex="-1"><h5>وعن هذه الآية</h5>${shown.map(it => relLi(it, k)).join('')}${rest.length ? `<div class="mp-rest" hidden>${rest.map(it => relLi(it, k)).join('')}</div><button class="mp-all" type="button" data-rest>المزيد</button>` : ''}</div>`;
}
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ICO = {
  prev: svg('M9 5l7 7-7 7'), next: svg('M15 5l-7 7 7 7'), list: svg('M4 7h16M4 12h16M4 17h10'),
  save: svg('M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z'), x: svg('M6 6l12 12M18 6L6 18'),
  share: svg('M12 4v11M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'), down: svg('M6 9l6 6 6-6'),
  mark: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="12" r="3"/><circle cx="12" cy="6" r="3"/><circle cx="17" cy="12" r="3"/><circle cx="12" cy="18" r="3"/></svg>`,
  pen: svg('M4 20h4L19 9l-4-4L4 16v4z'),
  link: svg('M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2'), dl: svg('M12 4v11M8 11l4 4 4-4M5 19h14'),
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/></svg>`,
};
const CART = w => `<svg viewBox="0 0 ${w} 38" preserveAspectRatio="none" aria-hidden="true"><path d="M18 2 H${w - 18} q8 0 14 8 l4 9 l-4 9 q-6 8 -14 8 H18 q-8 0 -14 -8 l-4 -9 l4 -9 q6 -8 14 -8z" fill="#EFE3C8" stroke="#9C7E4E" stroke-width="1.4"/><path d="M22 7 H${w - 22} q6 0 10 6 l3 6 l-3 6 q-4 6 -10 6 H22 q-6 0 -10 -6 l-3 -6 l3 -6 q4 -6 10 -6z" fill="#FBF6EA" stroke="#C4AD84" stroke-width="1"/><circle cx="9" cy="19" r="2.4" fill="#9C7E4E"/><circle cx="${w - 9}" cy="19" r="2.4" fill="#9C7E4E"/></svg>`;
let PG = 0, LINES = null, NEXTK = null, pageEl = null, want = null, turnDir = 0, chrome = false, away = true, chromeT = 0, SHOWN = 0;
const RE = /^m(\d{1,3})(?:[-/](\d{1,3})[-:](\d{1,3}))?$/;
function routeOf(h) { const m = RE.exec(h || ''); return m && byPg[+m[1]] ? { pg: +m[1], k: m[2] ? `${+m[2]}:${+m[3]}` : null } : null; }
const keyH = (pg, k) => `m${pg}-${k.replace(':', '-')}`;
// the one address of a page or an ayah: a page out of range comes to the nearest one, an ayah to the page it is drawn on
function canon(h) {
  const m = RE.exec(h || ''); if (!m) return 'm' + lastPage();
  const pg = Math.min(604, Math.max(1, +m[1]));
  if (!m[2]) return 'm' + pg;
  const s = +m[2], a = +m[3];
  if (!IX.surah[s] || a < 1 || a > IX.surah[s].ayat) return 'm' + pg;
  return `m${pageOf(s, a)}-${s}-${a}`;
}
async function showPage(el, h) {
  const r = routeOf(h); if (!r) return;
  const p = byPg[r.pg], show = ++SHOWN, wasBack = lastNavBack, st = history.state || {}, atop = !!(st.ly || st.sh);
  // closed by the system's back: the ayah just read is lit for a moment, as after ✕
  if (open && !r.k && r.pg === PG && !atop) glowK = open;
  closeMenu(); closePop(true);
  want = r.k;
  // on arrival the bars show themselves, then leave the page alone
  if (away && !want && !atop) { chrome = true; clearTimeout(chromeT); chromeT = setTimeout(() => { if (!document.querySelector('.mp-bar :focus-visible')) setChrome(false); }, 3200); }
  away = false;
  const fresh = PG !== r.pg || !LINES || !el.querySelector('.mp-read');   // (no lines yet: this call cancels the one that was loading them)
  if (!el.querySelector('.mp-read')) { el.innerHTML = shellHTML; wire(el); }
  if (fresh) { PG = r.pg; LINES = null; NEXTK = null; pageTitle(); }
  // what stands over the page does not wait for the page to be drawn (an ayah's explanation does: it lights its lines)
  if (atop && !want) over(st, wasBack);
  if (fresh) {
    el.classList.toggle('chrome', chrome);
    const st0 = $('mpStage'), first = !pageEl || !st0.contains(pageEl);
    // between two pages the old one stays out of sight; the page number shows only if the next is slow
    const wt = setTimeout(() => { if (show === SHOWN && !LINES) st0.innerHTML = `<p class="mp-wait">صفحة ${AR(r.pg)}</p>`; }, first ? 0 : 450);
    try {
      const [L] = await Promise.all([layout(r.pg), font(r.pg), layoutNeedsBism(r.pg), bsmlIfBanner(r.pg)]);
      const nx = byPg[r.pg + 1] ? await layout(r.pg + 1).catch(() => null) : null;
      clearTimeout(wt);
      if (show !== SHOWN || PG !== r.pg) return;
      LINES = L.l; NEXTK = nx ? pageKeys(nx.l)[0] : null;
    } catch (e) {
      clearTimeout(wt);
      if (show === SHOWN && PG === r.pg) $('mpStage').innerHTML = `<div class="mp-wait">تعذّر فتح الصفحة الآن.<br><button type="button" class="mp-retry" data-retry>حاول مرة أخرى</button></div>`;
      return;
    }
  }
  if (show !== SHOWN) return;
  if (r.k && (cameFrom() || [])[1]) SS.set('p2-visit', r.pg);
  if (+SS.get('p2-visit') !== r.pg) { SS.del('p2-visit'); LS.set(PKEY, r.pg); }
  if (!ly) pageTitle();
  el.classList.toggle('chrome', chrome);
  draw();
  glow();
  if (!want && !atop) hint();
  explain(p); relOf('', r.pg).catch(() => {});
  setTimeout(() => { if (PG !== r.pg) return; explain(p).then(() => [r.pg + 1, r.pg - 1].forEach(n => { if (byPg[n]) { layout(n).catch(() => {}); font(n).catch(() => {}); if (byPg[n + 1]) layout(n + 1).catch(() => {}); } })); }, 300);
  if (want) { const k = want; want = null; requestAnimationFrame(() => { if (show !== SHOWN) return; openPop(k, true); if (atop) over(history.state, wasBack); }); }
}
const pageTitle = () => { document.title = 'صفحة ' + AR(PG) + '، ' + surahsLabel(pageNames(byPg[PG])); };
const layoutNeedsBism = pg => layout(pg).then(L => L.l.some(x => x.b) ? font(1) : null);
const bsmlIfBanner = pg => layout(pg).then(L => L.l.some(x => x.h) ? Promise.all([bsml().catch(() => null), names().catch(() => null)]) : null);
const shellHTML = `<div class="mp-read" id="mpRead"><div class="mp-hdr" id="mpHdr"></div><div class="mp-stage" id="mpStage" tabindex="-1"></div><div class="mp-ftr" id="mpFtr"></div></div>
  <div class="mp-bar t"><button class="mp-ib" type="button" id="mpIdx" aria-label="فهرس المصحف">${ICO.list}</button><button class="mp-tt" type="button" id="mpTt"></button><span class="mp-mks" id="mpMks"></span><a class="mp-ib" href="#find" aria-label="ابحث">${ICO.search}</a></div>
  <div class="mp-bar b"><button class="mp-ib" type="button" data-go="-1" aria-label="الصفحة السابقة">${ICO.prev}</button><button class="mp-tt" type="button" id="mpFull"></button><button class="mp-ib" type="button" data-go="1" aria-label="الصفحة التالية">${ICO.next}</button></div>
  <div class="mp-scrim" id="mpScrim"></div>
  <div class="mp-pop" id="mpPop" role="dialog" aria-modal="true" aria-labelledby="mpPs" tabindex="-1" hidden>
    <div class="mp-ph"><button class="mp-cb" id="mpBack" type="button" aria-label="رجوع">${ICO.prev}</button><b class="mp-lt" id="mpLt"></b><span class="mp-num" id="mpPn"></span><span class="mp-pt"><b id="mpPs"></b><small id="mpPw"></small></span><button class="mp-cb" id="mpShare" type="button" aria-label="شارك الآية">${ICO.share}</button><button class="mp-cb mp-mkb" id="mpMark" type="button" aria-expanded="false" aria-controls="mpMk" aria-label="علّم الآية بلون">${ICO.mark}</button><button class="mp-cb mp-sv" id="mpSave" type="button" aria-pressed="false" aria-label="احفظ">${ICO.save}</button><span id="mpLs"></span><button class="mp-cb" id="mpX" type="button" aria-label="إغلاق">${ICO.x}</button></div>
    <button class="mp-from" id="mpFrom" type="button" hidden>${ICO.prev}<span></span></button>
    <div class="mp-mk" id="mpMk" hidden></div>
    <div class="mp-prog"></div>
    <div class="mp-mid"><div class="mp-txt" id="mpTxt"></div><div class="mp-txt" id="mpLy"></div><div class="mp-fade"></div><button class="mp-more" id="mpMore" type="button">كمّل القراءة${ICO.down}</button></div>
    <div class="mp-pf"><button type="button" data-step="-1">${ICO.prev}الآية السابقة</button><button type="button" data-step="1">الآية التالية${ICO.next}</button></div></div>
  <div class="mp-shr" id="mpShr" role="dialog" aria-modal="true" aria-label="شارك الآية" tabindex="-1" hidden></div>`;
// the surah the title and the card speak of: the one the reader went to, else the one that starts on this page
function curSurah() {
  const p = byPg[PG], nums = numsOf(p), s = +SS.get('p2-sur');
  return nums.includes(s) ? s : p.num;
}
function draw() {
  const host = $('mpStage'); if (!host || !LINES) return;
  const p = byPg[PG], names = pageNames(p);
  $('mpHdr').innerHTML = `<span>الجزء ${AR(p.juz)}</span><span>${esc(names.join(' و'))}</span>`;
  $('mpTt').innerHTML = `<span>${esc(surahsLabel(names))}</span>${ICO.down}`;
  $('mpTt').setAttribute('aria-label', 'عن ' + surahsLabel(names));
  $('mpFull').textContent = 'شرح صفحة ' + AR(PG);
  document.querySelectorAll('#mpage [data-go]').forEach(b => (b.disabled = !byPg[PG + +b.dataset.go]));
  const hz = HIZB[PG], cw = hz ? 196 : 70;
  $('mpFtr').innerHTML = `<div class="mp-cart" style="width:${cw}px">${CART(cw)}<span>${hz ? `<i>${hz}</i>` : ''}<i>${AR(PG)}</i></span></div>`;
  const W = host.clientWidth, H = host.clientHeight, px = W * .028;
  const fam = l => l.b ? 'qp1' : 'qp' + PG;
  const glyphs = l => l.b ? [[null, BISM(l.b)]] : l.r || [];
  const m = document.createElement('div');
  m.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;top:0;left:0';
  m.innerHTML = LINES.map(l => `<div style="display:inline-block;font:40px ${fam(l)}">${l.h ? '' : glyphs(l).map(r => r[1].replace(/ /g, '')).join('')}</div><br>`).join('');
  document.body.appendChild(m);
  const nat = [...m.querySelectorAll('div')].map(d => d.getBoundingClientRect().width); m.remove();
  const need = LINES.map((l, i) => l.h ? 0 : nat[i] / 40 + (l.c || l.b ? (glyphs(l).reduce((a, r) => a + r[1].split(' ').length, 0) - 1) * .22 : 0));
  const max = Math.max(...need) || 1;
  const n = Math.max(15, LINES.length);
  let fs = (W - 2 * px) / max; fs = Math.min(fs, H / (n * 1.55));
  const lh = H / n;
  const ends = new Set(pageKeys(LINES).filter(k => k !== NEXTK)), lastTok = {};
  LINES.forEach((l, li) => (l.r || []).forEach((r, ri) => { lastTok[r[0]] = li + '.' + ri + '.' + (r[1].split(' ').length - 1); }));
  host.innerHTML = `<div class="mp-pg" id="mpPg" style="--fs:${fs}px;--lh:${lh}px;--pw:${W - 2 * px}px;width:${W - 2 * px}px">${LINES.map((l, li) => l.h
    ? `<div class="mp-h" data-s="${l.h}" role="heading" aria-level="2" aria-label="سورة ${esc(NAMES[l.h] || '')}"><i></i><span class="mp-fr" aria-hidden="true">${FRAME}</span><b aria-hidden="true">${SN(l.h)}</b></div>`
    : `<div class="mp-ln${l.c || l.b ? ' c' : ''}" style="font-family:${fam(l)}">${glyphs(l).map((r, ri) => r[1].split(' ').map((g, gi) => `<span class="w${r[0] && ends.has(r[0]) && lastTok[r[0]] === li + '.' + ri + '.' + gi ? ' mp-an' : ''}"${r[0] ? ` data-k="${r[0]}"` : ''}>${g}</span>`).join('')).join('')}</div>`).join('')}</div>`;
  pageEl = $('mpPg');
  if (turnDir) { const d = turnDir; turnDir = 0; pageEl.classList.add(d > 0 ? 'turn-l' : 'turn-r'); }
  drawMarks(); barMarks();
  if (open) { band(open); pageEl.classList.add('peek'); }
  if (flashNext >= 0) { const i = flashNext; flashNext = -1; setTimeout(() => flashMark(i), 250); }
}
function band(k, pre) {
  const pg = pageEl; if (!pg) return;
  pg.querySelectorAll('.mp-band').forEach(b => b.remove());
  if (k) bandsOf(k, 'mp-band' + (pre ? ' pre' : ''));
}
// a soft band behind an ayah on each of its lines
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
// the reader's marks stay on their ayat (an ayah that runs onto the next page keeps its colour on both)
function drawMarks() {
  if (!pageEl || !LINES) return;
  pageEl.querySelectorAll('.mp-mark').forEach(b => b.remove());
  const here = new Set(pageKeys(LINES));
  marks().forEach((x, i) => { if (x.k && here.has(x.k)) bandsOf(x.k, 'mp-mark m' + i, mcol(x)); });
}
// the marks in use, in the top bar: one tap goes to the page and lights the ayah
function barMarks() {
  $('mpMks').innerHTML = marks().map((x, i) => x.k ? `<button type="button" class="mp-mkd" data-i="${i}" style="--mc:${mcol(x)}" aria-label="علامة ${mfem(x)}: ${esc(mwhere(x))}، صفحة ${AR(x.pg)}"></button>` : '').join('');
}
function goMark(i) {
  const x = marks()[i]; if (!x.k) return;
  setChrome(false);
  if (x.pg === PG) flashMark(i); else { flashNext = i; go('m' + x.pg); }
}
function flashMark(i) { if (pageEl) pageEl.querySelectorAll('.mp-mark.m' + i).forEach(b => { b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash'); }); }
// the colour strip under the popup's header
function markStrip(edit, focus) {
  const box = $('mpMk'), btn = $('mpMark'), m = marks(), on = m.find(x => x.k === open);
  btn.style.setProperty('--mc', on ? mcol(on) : '');
  btn.classList.toggle('on', !!on);
  btn.setAttribute('aria-expanded', String(!box.hidden));
  if (box.hidden) return;
  box.innerHTML = edit
    ? m.map((x, i) => `<div class="mk-row" role="group" aria-label="لون العلامة ${AR(i + 1)}">${PAL.map((c, ci) => `<button type="button" class="mk-c" aria-pressed="${x.c === ci}" aria-label="${c[0]}" data-i="${i}" data-c="${ci}" style="--mc:${c[2]}"${ci !== x.c && m.some((y, j) => j !== i && y.c === ci) ? ' disabled' : ''}></button>`).join('')}</div>`).join('') + '<button type="button" class="mk-done">تم</button>'
    : `<div class="mk-row">${m.map((x, i) => `<button type="button" class="mk-s${x.k ? '' : ' free'}" aria-pressed="${x.k === open}" data-i="${i}" style="--mc:${mcol(x)}"${x.k && x.k !== open ? ` aria-label="${mname(x)}، الآن على ${esc(mwhere(x))}"` : ''}><i></i>${mname(x)}</button>`).join('')}<button type="button" class="mk-ed" aria-label="غيّر الألوان">${ICO.pen}</button></div>`;
  const f = focus && box.querySelector(focus); if (f) f.focus();
}
function setMark(i) { if (!open) return; pinAt(i, open); markStrip(false, `.mk-s[data-i="${i}"]`); }
function pinAt(i, k) {
  const m = marks(), x = m[i], was = x.k && x.k !== k ? mwhere(x) : '';
  if (x.k === k) { delete x.k; delete x.pg; toast('أُزيلت العلامة.'); }
  else { m.forEach(y => { if (y.k === k) { delete y.k; delete y.pg; } }); x.k = k; x.pg = PG; toast(was ? `انتقلت العلامة ال${mfem(x)} من ${was}.` : `عُلّمت بال${mname(x)}.`, was ? 4200 : 2800); }
  jset(MKEY, m); drawMarks(); barMarks();
}
// ---------- a light tap on an ayah: a small menu beside it (the explanation, a mark, and only what is written about it) ----------
// (a hold still opens the explanation at once; a tap off the words still shows the bars)
let menuK = null, menuT = 0, amBack = null;
const KIND = { p: 'قصة', l: 'لطيفة', t: 'تدبّر', w: 'من عجائب القرآن' };
async function ayahMenu(k, w) {
  closeMenu(); if (!pageEl || !LINES) return;
  menuK = k; setChrome(false); band(k, true);
  const rel = await Promise.race([relOf(k, PG).catch(() => []), new Promise(r => setTimeout(() => r([]), 400))]);
  if (menuK !== k || open || ly) return;
  const items = pick3(rel.filter(it => it[0])), m = marks(), a = k.split(':')[1];
  const x = document.createElement('div'); x.className = 'mp-amx'; x.id = 'mpAmx';
  const b = document.createElement('div'); b.className = 'mp-am'; b.id = 'mpAm'; b.setAttribute('role', 'menu'); b.setAttribute('aria-label', 'الآية ' + AR(a));
  b.innerHTML = `<button type="button" class="am-r am-ex" role="menuitem" data-am="ex">${AM.ex}<span>الشرح</span></button>`
    + `<div class="am-r am-pin" role="group" aria-label="ثبّت هنا">${AM.pin}<span aria-hidden="true">ثبّت هنا</span><i class="am-dots">${m.map((y, i) => `<button type="button" class="am-d" role="menuitemcheckbox" aria-checked="${y.k === k}" data-pin="${i}" style="--mc:${mcol(y)}" aria-label="ثبّت بال${mname(y)}"></button>`).join('')}</i></div>`
    + (items.length ? `<div class="am-it">${items.map((it, i) => `<button type="button" class="am-r am-li" role="menuitem" data-it="${i}"><span><small>${esc(KIND[it[1]] || secTitle(it[4]))}</small><b>${esc(it[3])}</b></span>${I.chev}</button>`).join('')}</div>` : '');
  const host = $('mpage'); host.append(x, b);
  // under the ayah when it fits, else over it, else under the tapped line; never off the screen
  const rs = [...pageEl.querySelectorAll(`.w[data-k="${k}"]`)].map(e => e.getBoundingClientRect()), wr = w.getBoundingClientRect(), W = b.offsetWidth, H = b.offsetHeight, M = 12;
  const all = { top: Math.min(...rs.map(r => r.top)), bottom: Math.max(...rs.map(r => r.bottom)) }, wl = (w.closest('.mp-ln') || w).getBoundingClientRect();
  const lr = all.bottom + 6 + H <= innerHeight - M || all.top - 6 - H >= M ? all : wl;
  let top = lr.bottom + 6; if (top + H > innerHeight - M) top = lr.top - H - 6; top = Math.max(M, Math.min(top, innerHeight - H - M));
  const left = Math.max(M, Math.min((wr.left + wr.right) / 2 - W / 2, innerWidth - W - M));
  b.style.top = top + 'px'; b.style.left = left + 'px'; b.style.transformOrigin = `${(wr.left + wr.right) / 2 - left}px ${top > lr.top ? '0' : '100%'}`;
  requestAnimationFrame(() => b.classList.add('on'));
  menuT = Date.now();
  // a step of its own, so «back» closes the menu alone
  curD++; try { history.pushState({ d: curD, am: 1 }, ''); } catch (e) {} STK.length = curD; stkSet(curD, overK());
  x.addEventListener('mousedown', e => e.preventDefault());
  // a touch beside the menu closes it and goes no further (the click of the tap that opened it lands here too: it does nothing)
  x.onpointerdown = e => { e.preventDefault(); closeMenu(true); swallow = true; clearTimeout(swallowT); swallowT = setTimeout(() => (swallow = false), 4000); };
  b.onclick = e => {
    // (the click of the very tap that opened it, when the menu had to stand over the finger)
    const t = e.target.closest('button'); if (!t || Date.now() - menuT < 450) return;
    if (t.dataset.am === 'ex') closeMenu(false, () => { band(k, true); openPop(k); });
    else if (t.dataset.pin) { pinAt(+t.dataset.pin, k); closeMenu(true); }
    else if (t.dataset.it) { const it = items[+t.dataset.it]; closeMenu(false, () => openLayer(relHref(it, k))); }
  };
  // the keys stay inside it: arrows and Tab go round its buttons
  b.onkeydown = e => {
    const bs = [...b.querySelectorAll('button')], i = bs.indexOf(document.activeElement);
    const d = e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey) ? 1 : e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 0;
    if (d) { e.preventDefault(); e.stopPropagation(); bs[(i + d + bs.length) % bs.length].focus(); }
  };
  b.querySelector('button').focus({ preventScroll: true });
}
// then: what was chosen, done once the menu's own step is gone from history
function closeMenu(lit, then) {
  if (!menuK) return;
  const k = menuK, had = !!$('mpAm'); menuK = null;
  ['mpAm', 'mpAmx'].forEach(id => { const e = $(id); if (e) e.remove(); });
  if (lit && !open) { glowK = k; glow(); } else if (!open) band(null);
  if (!then && $('mpStage')) $('mpStage').focus({ preventScroll: true });
  if (had && history.state && history.state.am) { amBack = then || true; history.back(); } else if (then) then();
}
const AM = {
  ex: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.6 12 6.5c2.5-1.9 5.5-2 8-1v13c-2.5-1-5.5-.9-8 1-2.5-1.9-5.5-2-8-1z"/><path d="M12 6.5v13"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"/></svg>`,
};
function turn(d) {
  const n = PG + d; if (!byPg[n]) return;
  const ns = numsOf(byPg[PG]); SS.set('p2-sur', d > 0 ? ns[ns.length - 1] : ns[0]);
  turnDir = d; setChrome(false); go('m' + n, true);
}
function setChrome(on) { clearTimeout(chromeT); chrome = on; const v = $('mpage'); if (v) v.classList.toggle('chrome', on); }
function hint() {
  if (LS.get('p2-hint')) return;
  setTimeout(() => { if (open || ly || sheetOn || LS.get('p2-hint')) return; LS.set('p2-hint', '1'); toast('اضغط على أي آية.', 3600); }, 700);
}

let tapW = null, timer = 0, open = null, x0 = null, y0 = 0, t0 = 0, held = false, drag = false, lx = 0, lt = 0, vx = 0, at = null, holdS = 0, swallow = false, swallowT = 0;
let ly = null, glowK = null, flat = false;
const LYS = jget('p2-lys', {}, SS); // where each layer was left, for «back» and for a reload
addEventListener('pagehide', () => jset('p2-lys', LYS, SS));
// and which of its lists were unfolded
const rests = () => [...$('mpLy').querySelectorAll('[data-rest]')];
const unfolded = () => jset('p2-rest-' + curD, rests().map(b => +b.hidden), SS);
async function openPop(k, viaHash) {
  const p = byPg[PG], pop = $('mpPop'); if (!pop || !pageEl) return;
  if (menuK) closeMenu();
  open = k; glowK = null; band(k);
  if (!viaHash) pushH(keyH(PG, k));
  const [su, a] = k.split(':');
  SS.set('p2-sur', su);
  $('mpPn').innerHTML = `<span>${AR(a)}</span>`;
  $('mpPs').textContent = SN(+su); $('mpPs').setAttribute('aria-label', 'سورة ' + (NAMES[su] || ''));
  $('mpPw').textContent = 'الآية ' + AR(a) + ' · صفحة ' + AR(PG);
  const ks = pageKeys(LINES), i = ks.indexOf(k);
  document.querySelectorAll('#mpPop [data-step]').forEach(b => (b.disabled = !ks[i + +b.dataset.step]));
  saveBtnP(); fromBar();
  $('mpMk').hidden = true; markStrip();
  const txt = $('mpTxt');
  if (!ly) clearLayer();
  txt.innerHTML = '<p class="mp-wait">لحظة…</p>';
  showPop();
  if (!viaHash) try { navigator.vibrate && navigator.vibrate(8); } catch (e) {}
  const relP = relOf(k, PG).catch(() => []);
  let e = await explain(p); at = p;
  if (!e.out[k]) for (const q of [byPg[PG - 1], byPg[PG + 1]]) { const e2 = await explain(q); if (e2.out[k]) { e = e2; at = q; break; } }
  const rel = await relP;
  if (open !== k) return;
  if (e.out[k] && at) countRead(at.slug);
  const paras = e.out[k];
  if (!paras && !e.ok) { txt.innerHTML = `<div class="mp-wait">تعذّر تحميل الشرح الآن.<br><button type="button" class="mp-retry" data-retry>حاول مرة أخرى</button></div>`; requestAnimationFrame(cue); return; }
  txt.innerHTML = (paras ? paras.map(x => isH(x) ? x : `<p>${x}</p>`).join('') + `<div class="mp-end">انتهى شرح الآية</div>` + srcBox(paras, e.src, e.own)
    : nearBtn(ks, i, e)) + bridge(k, rel);
  txt.scrollTop = 0;
  requestAnimationFrame(cue);
  if (!ly) pop.focus({ preventScroll: true });
}
// an ayah reached from an entry (a verse's place under it): the way back to that entry stands over the explanation, and the
// page is only a visit: the reader's own last page stays until they turn a page from there
// (its own step may have layers on top of it: they are not the ones it came from) [the entry's title, is it a visit]
const cameFrom = () => { let d = curD; const over = i => /^~/.test(STK[i] || ''); while (d > 1 && over(d)) d--; return over(d - 1) && jget('p2-from', [], SS)[d - 1] || null; };
function fromBar() { const f = cameFrom(), b = $('mpFrom'); b.hidden = !f; if (f) b.querySelector('span').textContent = f[0] || 'رجوع'; }
// the anonymous count: a page's explanation read, once each time the app is opened
const READ = new Set();
function countRead(slug) { if (!READ.has(slug)) { READ.add(slug); COUNT.ev('read', slug); } }
function showPop() {
  const pop = $('mpPop');
  pop.hidden = false; void pop.offsetWidth; pop.classList.add('on');
  $('toast').classList.remove('on');
  setChrome(false);
  $('mpage').classList.add('peek'); $('mpRead').inert = true; if (pageEl) pageEl.classList.add('peek');
}
// the sources this ayah's own explanation cites, folded under it, and under the last of them the page's closing line
function srcBox(paras, src, own) {
  const ns = [...new Set((paras.join(' ').match(/data-s="\d+"/g) || []).map(x => x.slice(8, -1)))].filter(n => src[n]).sort((a, b) => a - b);
  return ns.length ? `<details class="mp-srcs" id="mpSrcs"><summary>المصادر</summary><ul>${ns.map(n => `<li data-n="${n}" tabindex="-1">${src[n]} <button type="button" data-ret="${n}" aria-label="ارجع إلى موضعها في الشرح">↩︎</button></li>`).join('')}</ul>${own ? `<p class="mp-own">${own}</p>` : ''}</details>` : '';
}
// an ayah explained together with its neighbour: straight to that one, the next first
function nearBtn(ks, i, e) {
  const k = ks.slice(i + 1).concat(ks.slice(0, Math.max(0, i)).reverse()).find(x => e.out[x]);
  return k ? `<div class="mp-wait"><button type="button" class="mp-retry" data-near="${k}">اقرأ شرح الآية ${AR(k.split(':')[1])}</button></div>` : '';
}
function toAyah(k) { replaceH(keyH(PG, k)); openPop(k, true); }
// the page's explanation, from its first explained ayah on; «الآية التالية» goes through the rest
async function pageExp() {
  if (!LINES) return;
  const pg = PG, e = await explain(byPg[pg]), ks = pageKeys(LINES);
  if (PG === pg && !open && !ly) openPop(ks.find(k => e.out[k]) || ks[0]);
}
function cue() {
  const t = $('mpTxt'); if (!t) return;
  const max = t.scrollHeight - t.clientHeight;
  // «كمّل القراءة» steps aside once the end of the explanation is on screen
  const end = t.querySelector('.mp-end, .mp-lib');
  const seenEnd = end && end.getBoundingClientRect().top < t.getBoundingClientRect().bottom - 30;
  $('mpPop').classList.toggle('done', t.scrollTop >= max - 8 || !!seenEnd);
}
// ---------- the layer: everything that is written, read inside the mushaf's own window ----------
// Each step is a history entry of its own on the same address ({ ly: 'e-asma--x' }), so the phone's back button and
// «رجوع» do the same thing, a reload keeps the place, and ✕ steps over all of them at once.
const isLayer = h => !isMushafH(h) && !IDX.test(h || '') && R.some(r => r.re.test(h || ''));
function openLayer(h, o = {}) {
  const id = secOfRoute(h); if (id && isSoon(id) && !/^sec-/.test(h)) h = 'sec-' + id;
  // the sheet's own step stays underneath: «back» from what was opened in the index finds the index
  if (sheetOn) sheetOff();
  const st = d => ({ d, ly: h });
  if (o.swap && ly) try { history.replaceState(st(curD), ''); } catch (e) {}
  else { curD++; try { history.pushState(st(curD), ''); } catch (e) {} STK.length = curD; }
  stkSet(curD, overK()); delete LYS[curD];
  showLayer(h);
}
// the same screen under another choice (a chip): its entry keeps it
function relayer(h) { ly = h; try { history.replaceState({ d: curD, ly: h }, ''); } catch (e) {} }
function showLayer(h, back) {
  const box = $('mpLy'), pop = $('mpPop'), y = back ? LYS[curD] || 0 : 0; if (!box) return;
  closeMenu();
  ly = h; HOST = box; NAV++; lastNavBack = !!back; stopAudio(); closeGl();
  pop.classList.add('ly'); pop.setAttribute('aria-labelledby', 'mpLt');
  $('mpBack').hidden = !open && STK[curD - 1] !== overK();
  $('mpTxt').inert = true;
  if (!back || !box.firstChild) { $('mpLt').textContent = ''; box.innerHTML = ''; }
  showPop();
  const r = R.find(x => x.re.test(h));
  Promise.resolve(r.fn(r.re.exec(h), h)).then(() => {
    // the place it was left at, once what is loading is long enough to reach it
    const put = n => { if (ly !== h || !y) return; box.scrollTop = y; if (box.scrollTop < y - 2 && n) setTimeout(() => put(n - 1), 120); };
    put(8);
  });
  if (!/^find/.test(h)) pop.focus({ preventScroll: true });
}
function endLayer() { if (!ly) return; stopAudio(); pageTitle(); ly = null; HOST = null; NAV++; $('mpTxt').inert = false; }
const clearLayer = () => { $('mpPop').classList.remove('ly'); $('mpPop').setAttribute('aria-labelledby', 'mpPs'); $('mpLy').innerHTML = ''; $('mpLs').innerHTML = ''; };
function onState(s) {
  if (amBack) { const f = amBack; amBack = null; if (typeof f === 'function') f(); return; }
  if (menuK) return closeMenu(true);
  if (SHARE.isOpen()) return SHARE.hide();
  if (flat) { flat = false; replaceH('m' + PG); return; }
  // another page or ayah: the router draws it first
  if (deco(location.hash.slice(1)) === curH) over(s, true);
}
// what stands over the page by a history entry: a layer, a sheet, or nothing
function over(s, back) {
  s = s || {};
  if (s.ly) return showLayer(s.ly, back);
  if (ly) { if (open) { endLayer(); clearLayer(); $('mpPop').focus({ preventScroll: true }); } else closePop(true); }
  if (typeof s.sh === 'string') openIndex(s.sh, true);
}
function openIndex(sh, re) {
  const [k, x, g] = sh.split('-');
  if (k === 'c') surahCard(+x, re); else indexSheet(x, { g, re });
}
// a screen as it reads here: its title and its save button go up to the window's header
function paintLayer(html) {
  const v = $('mpLy'), t = document.createElement('template');
  t.innerHTML = html;
  const c = t.content, q = s => c.querySelector(s), un = a => a.replaceWith(...a.childNodes);
  const k = q('.k'), bt = q('.bar .t'), sv = q('.sv-b');
  $('mpLt').textContent = (k ? k.textContent : bt ? bt.textContent : '').replace(/([؟!.])،/g, '$1');
  $('mpLs').innerHTML = '';
  if (sv) { sv.className = 'mp-cb mp-sv sv-b'; $('mpLs').append(sv); }
  c.querySelectorAll('.bar,.k').forEach(e => e.remove());
  // the paragraph for the reader who has just come from the next surah's story: others never see it
  const s = /^s-/.test(ly) && IX.story[ly.slice(2)], nb = s && IX.storiesOf[s.num === 1 ? 78 : s.num === 77 ? 1 : s.num + 1];
  if (!nb || !wasSeen('s-' + nb[nb.length - 1].slug)) c.querySelectorAll('p.cond').forEach(e => e.remove());
  // beside an ayah there is only what speaks of it: no way on to the next entry of a list, but the story's own episodes
  if (open) { c.querySelectorAll('a.go-m').forEach(e => e.remove()); c.querySelectorAll('.pn>a').forEach(a => { if (!/^الحلقة/.test(a.querySelector('small').textContent)) a.replaceWith(document.createElement('span')); }); }
  c.querySelectorAll('.pn').forEach(n => { const L = n.querySelectorAll('a'); if (!L.length) n.remove(); L.forEach(a => a.setAttribute('data-swap', '')); });
  fixLinks(c);
  c.querySelectorAll(`a[href="#${curH}"]`).forEach(a => a.matches('.go-m') ? a.remove() : un(a)); // (the ayah or the page it was opened from)
  v.replaceChildren(c); v.scrollTop = 0;
  if (lastNavBack) { const U = jget('p2-rest-' + curD, [], SS); rests().forEach((b, i) => { if (U[i]) { b.previousElementSibling.hidden = false; b.hidden = true; } }); } else SS.del('p2-rest-' + curD);
  quranMarks(v);
  return v;
}
// quiet: the page is changing anyway (a new address, leaving the mushaf); otherwise every step on top of the page is undone
function closePop(quiet) {
  clearTimeout(timer); timer = 0;
  const v = $('mpage'); if (v) v.classList.remove('peek');
  if (pageEl) pageEl.classList.remove('peek');
  const pop = $('mpPop'), was = open, any = open || ly;
  endLayer(); open = null; SHARE.hide(); closeGl(); $('mpRead') && ($('mpRead').inert = false);
  if (pop && any) { pop.classList.remove('on'); setTimeout(() => { if (!open && !ly) { pop.hidden = true; clearLayer(); $('mpTxt').innerHTML = ''; } }, 260); }
  if (!quiet && was) glowK = was; else if (!glowK) band(null);
  if (any && $('mpStage')) $('mpStage').focus({ preventScroll: true });
  if (!any || quiet) return;
  hint();
  // the page's own entry under the popup, its layers and the index; when there is none, the first of them becomes it
  const on = h => h === '~m' + PG || (h || '').startsWith('m' + PG + '-');
  let d = curD; while (d > 1 && on(STK[d - 1])) d--;
  if (STK[d - 1] === 'm' + PG) history.go(d - 1 - curD);
  else if (d < curD) { flat = true; history.go(d - curD); }
  else replaceH('m' + PG);
  setTimeout(glow, 380);
}
// the ayah just left stays lit for a moment, so the eye finds its place
function glow() {
  const k = glowK; if (!k || !pageEl || !LINES || open || ly) return;
  glowK = null; band(k);
  pageEl.querySelectorAll('.mp-band').forEach(b => { b.classList.add('bye'); b.onanimationend = () => b.remove(); });
}
function saveBtnP() {
  const b = $('mpSave'); if (!b) return;
  const on = saved().some(x => x.k === open);
  b.setAttribute('aria-pressed', String(on));
  b.setAttribute('aria-label', on ? 'محفوظة، اضغط لإزالتها' : 'احفظ');
}
const isH = x => x.startsWith('<h4 class="mp-h">');
const plain = h => { const d = document.createElement('div'); d.innerHTML = h || ''; return d.textContent.replace(/\s+/g, ' ').trim(); };
async function toggleSave() {
  const k = open; if (!k) return;
  let list = saved();
  if (list.some(x => x.k === k)) { list = list.filter(x => x.k !== k); jset(SKEY, list); saveBtnP(); toast('أُزيلت من محفوظاتي.'); return; }
  const e = await explain(at || byPg[PG]);
  const t = plain((e.out[k] || []).filter(x => !isH(x)).join(' '));
  const cut = (x, n) => x.length <= n ? x : x.slice(0, x.lastIndexOf(' ', n) > n * .6 ? x.lastIndexOf(' ', n) : n) + '…';
  list.unshift({ k, pg: PG, at: Date.now(), v: cut(e.verse[k] || '', 140), t: cut(t, 220) });
  jset(SKEY, list.slice(0, 500));
  saveBtnP();
  toast('حُفظت في محفوظاتي.');
}
// the ayah as a picture, a set of pictures or a link (share.js); it takes a step of its own, so «back» closes it alone
async function shareAyah() {
  const k = open; if (!k || !LINES) return;
  const e = await explain(at || byPg[PG]); if (open !== k) return;
  curD++; try { history.pushState({ d: curD, shr: 1 }, ''); } catch (x) {} STK.length = curD; stkSet(curD, overK());
  SHARE.open({ k, pg: PG, lines: LINES, nextK: NEXTK, items: e.out[k] || [], own: e.own });
}
function wire(el) {
  $('mpX').onclick = () => closePop();
  $('mpScrim').onclick = () => closePop();
  $('mpSave').onclick = toggleSave;
  $('mpShare').onclick = shareAyah;
  $('mpMark').onclick = () => { $('mpMk').hidden = !$('mpMk').hidden; markStrip(); };
  $('mpMk').onclick = e => {
    const s = e.target.closest('.mk-s'), c = e.target.closest('.mk-c');
    if (s) setMark(+s.dataset.i);
    else if (e.target.closest('.mk-ed')) markStrip(true, '.mk-c[aria-pressed="true"]');
    else if (e.target.closest('.mk-done')) markStrip(false, '.mk-ed');
    else if (c) { const m = marks(); m[+c.dataset.i].c = +c.dataset.c; jset(MKEY, m); drawMarks(); barMarks(); markStrip(true, `.mk-c[data-i="${c.dataset.i}"][data-c="${c.dataset.c}"]`); }
  };
  $('mpMks').onclick = e => { const d = e.target.closest('.mp-mkd'); if (d) goMark(+d.dataset.i); };
  // the page's top and bottom margins answer a tap as the page itself does
  $('mpHdr').onclick = $('mpFtr').onclick = () => { if (!open && !ly) setChrome(!chrome); };
  $('mpIdx').onclick = () => indexSheet();
  $('mpTt').onclick = () => surahCard(curSurah());
  $('mpFull').onclick = pageExp;
  $('mpBack').onclick = $('mpFrom').onclick = () => history.back();
  $('mpLy').addEventListener('scroll', () => { if (ly) LYS[curD] = $('mpLy').scrollTop; }, { passive: true });
  $('mpMore').onclick = () => { const t = $('mpTxt'); t.scrollBy({ top: t.clientHeight * .8, behavior: RM() ? 'auto' : 'smooth' }); };
  $('mpTxt').addEventListener('scroll', cue, { passive: true });
  // a marked phrase opens its source under the explanation, and the source's arrow goes back to the phrase
  const T = $('mpTxt'), show = (x, cl) => { if (!x) return; x.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); x.classList.add(cl); setTimeout(() => x.classList.remove(cl), 1800); };
  T.addEventListener('click', e => {
    const go2 = x => { if (x) { if (x.tagName === 'LI') x = x.querySelector('button'); x.focus({ preventScroll: true }); } };
    const m = e.target.closest('a.sm'), r = e.target.closest('[data-ret]'), n = e.target.closest('[data-near]');
    if (m && $('mpSrcs')) { $('mpSrcs').open = true; const li = $('mpSrcs').querySelector(`li[data-n="${m.dataset.s}"]`); go2(li); show(li, 'lit'); }
    else if (r) { const x = T.querySelector(`a.sm[data-s="${r.dataset.ret}"]`); go2(x); show(x, 'lit'); }
    else if (n) toAyah(n.dataset.near);
  });
  T.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('a.sm')) { e.preventDefault(); e.target.click(); } });
  el.querySelectorAll('[data-go]').forEach(b => (b.onclick = () => turn(+b.dataset.go)));
  el.querySelectorAll('[data-step]').forEach(b => (b.onclick = () => { const ks = pageKeys(LINES), k = ks[ks.indexOf(open) + +b.dataset.step]; if (k) toAyah(k); }));
  const st = $('mpStage');
  // a hold opens a popup or a card under the finger: the click that follows the lifted finger must not press it
  const holdFired = () => { held = true; swallow = true; clearTimeout(swallowT); swallowT = setTimeout(() => (swallow = false), 4000); };
  let turning = false;
  const still = () => { if (!pageEl) return; pageEl.classList.remove('drag'); pageEl.style.transform = ''; pageEl.style.opacity = ''; };
  st.onpointerdown = e => {
    if (open || ly || menuK) return;
    if (glowK || pageEl && pageEl.querySelector('.bye')) { glowK = null; band(null); }
    // the page just turned away stays out of sight until the next one is drawn
    const gone = !LINES;
    if (!gone && pageEl && pageEl.style.transform && !turning) still();
    // (not over a link or a button: a captured pointer would take their click)
    if (!e.target.closest('a,button')) try { st.setPointerCapture(e.pointerId); } catch (x) {}
    x0 = lx = e.clientX; y0 = e.clientY; t0 = Date.now(); lt = e.timeStamp; vx = 0; held = drag = false; tapW = null;
    clearTimeout(timer); timer = 0; clearTimeout(holdS); holdS = 0;
    if (gone) return;
    const hd = e.target.closest && e.target.closest('.mp-h[data-s]');
    if (hd) { holdS = setTimeout(() => { holdS = 0; holdFired(); surahCard(+hd.dataset.s); }, 450); return; }
    const w = e.target.closest && e.target.closest('.w[data-k]');
    tapW = w || null;
    if (!w) return;
    const k = w.dataset.k;
    timer = setTimeout(() => { timer = 0; holdFired(); band(k, true); setTimeout(() => openPop(k), 110); }, 350);
  };
  st.onpointermove = e => {
    if (x0 == null || held || open) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (Math.hypot(dx, dy) > 12) { clearTimeout(timer); timer = 0; clearTimeout(holdS); holdS = 0; }
    if (!drag && LINES && !turning && !timer && !holdS && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) { drag = true; if (pageEl) pageEl.classList.remove('snap', 'turn-l', 'turn-r'); }
    if (drag && pageEl) {
      // the page follows the finger; past the first or last page it only gives a little
      const end = !byPg[PG + (dx > 0 ? 1 : -1)], x = end ? dx * .25 : dx;
      pageEl.classList.add('drag'); pageEl.style.transform = `translateX(${x}px)`; pageEl.style.opacity = end ? '' : String(1 - Math.min(.5, Math.abs(dx) / innerWidth * .6));
      vx = (e.clientX - lx) / Math.max(1, e.timeStamp - lt); lx = e.clientX; lt = e.timeStamp;
    }
  };
  st.onpointerup = st.onpointercancel = e => {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (holdS) { clearTimeout(holdS); holdS = 0; }
    if (x0 == null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    const was = drag; drag = false;
    if (held || open) { if (was) still(); return; }
    if (was && pageEl) {
      // a fifth of the width, or a flick, turns it: to the right is the next page, as in a printed mushaf
      const d = dx > 0 ? 1 : -1, pg = pageEl;
      pg.classList.remove('drag'); pg.classList.add('snap');
      if (byPg[PG + d] && e.type === 'pointerup' && Math.abs(dx) > Math.abs(dy) * 1.2 && (Math.abs(dx) > innerWidth * .2 || (Math.abs(dx) > 40 && Math.abs(vx) > .35 && Math.sign(vx) === d && e.timeStamp - lt < 100))) {
        turning = true; pg.style.transform = `translateX(${d * innerWidth}px)`; pg.style.opacity = '0';
        setTimeout(() => { turning = false; turn(d); }, RM() ? 0 : 150);
      } else still();
      return;
    }
    if (!turning && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx > 0 ? 1 : -1);
    else if (e.type === 'pointerup' && Math.hypot(dx, dy) < 10) { if (tapW && tapW.isConnected) ayahMenu(tapW.dataset.k, tapW); else setChrome(!chrome); }
  };
  st.oncontextmenu = e => e.preventDefault();
}
document.addEventListener('click', e => { if (swallow) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
document.addEventListener('pointerup', () => { if (swallow) { clearTimeout(swallowT); swallowT = setTimeout(() => (swallow = false), 400); } }, true);
document.addEventListener('touchend', e => { if (swallow && e.cancelable) e.preventDefault(); }, { capture: true, passive: false });
addEventListener('keydown', e => {
  if (!PG || document.querySelector('.sheet.on')) return;
  if (menuK) { if (e.key === 'Escape') closeMenu(true); return; }
  if (e.key === 'Escape') { if (SHARE.isOpen()) history.back(); else if (open || ly) closePop(); return; }
  if (open || ly) return;
  // the keyboard finds the bars even after they have left
  if (e.key === 'Tab' && !chrome) setChrome(true);
  if (e.key === 'ArrowLeft') turn(1); else if (e.key === 'ArrowRight') turn(-1);
});
let rz = 0;
addEventListener('resize', () => { if (menuK) closeMenu(); clearTimeout(rz); rz = setTimeout(() => { if (LINES) draw(); }, 150); });

// ---------- ☰ the index: the surahs, the juz, the topics (what belongs to no single ayah), the saved ----------
const TABS = [['s', 'السور'], ['j', 'الأجزاء'], ['t', 'المواضيع'], ['v', 'محفوظاتي']], ITOP = {};
function indexSheet(tab, o = {}) {
  tab = [tab, LS.get('p2-itab')].find(x => TABS.some(t => t[0] === x)) || 's';
  const p = byPg[PG] || byPg[1], here = numsOf(p);
  let body = '';
  if (tab === 's') body = M.surahs.map(s => `<a class="sr${here.includes(s.n) ? ' cur' : ''}"${here.includes(s.n) ? ' aria-current="true"' : ''} href="#m${s.pg}" data-sur="${s.n}"><span class="no">${AR(s.n)}</span><span><b>${esc(s.name)}</b><small>${s.mk ? 'مكية' : 'مدنية'}، ${nn(s.ayat, 'aya')}</small></span><span class="pp">${AR(s.pg)}</span></a>`).join('');
  else if (tab === 'j') body = Array.from({ length: 30 }, (_, i) => i + 1).map(j => {
    const a = juzStart(j), pg0 = byPg[a];
    return `<a class="sr${p.juz === j ? ' cur' : ''}"${p.juz === j ? ' aria-current="true"' : ''} href="#m${a}"><span class="no">${AR(j)}</span><span><b>الجزء ${AR(j)}</b><small>من سورة ${esc(NAMES[pageNums(pg0)] || pg0.name)}</small></span><span class="pp">${AR(a)}</span></a>`;
  }).join('');
  else if (tab === 't') body = topicsHTML();
  else body = savedHTML();
  const sh = 'i-' + tab;
  if (sheetOn) try { history.replaceState({ ...history.state, sh }, ''); } catch (e) {}
  const s = openSheet(`<div class="sh-h"><h2>فهرس المصحف</h2><a class="ib" href="#me" aria-label="الإعدادات">${I.set}</a><button class="ib" type="button" data-x aria-label="إغلاق">${I.x}</button></div>
    <div class="tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}" aria-controls="shB" data-tab="${k}">${t}</button>`).join('')}</div>
    ${bannerHTML()}<div class="sh-b" id="shB" role="tabpanel">${body}</div>`, { tall: true, label: 'فهرس المصحف', sh, re: o.re }), B = $('shB');
  LS.set('p2-itab', tab);
  s.querySelector('[data-x]').onclick = () => closeSheet();
  const pick = t => { indexSheet(t); $('sheet').querySelector('[aria-selected="true"]').focus({ preventScroll: true }); };
  s.querySelectorAll('[data-tab]').forEach((b, i) => { b.onclick = () => pick(b.dataset.tab); b.onkeydown = e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d) { e.preventDefault(); pick(TABS[(i + d + TABS.length) % TABS.length][0]); } }; });
  s.querySelectorAll('[data-mk]').forEach(b => (b.onclick = () => { const i = +b.dataset.mk; if (marks()[i].pg === PG) setTimeout(() => flashMark(i), 350); else flashNext = i; }));
  s.querySelectorAll('[data-un]').forEach(b => (b.onclick = () => { const [k, x] = [b.dataset.un, b.dataset.v]; if (k === 'm') unmark(+x); else if (k === 'a') jset(SKEY, saved().filter(y => y.k !== x)); else jset(EKEY, savedE().filter(y => y.h !== x)); if (k === 'm') { drawMarks(); barMarks(); } toast(k === 'm' ? 'أُزيلت العلامة.' : 'أُزيلت من محفوظاتي.'); const y = B.scrollTop; indexSheet('v'); $('shB').scrollTop = y; }));
  B.addEventListener('scroll', () => { ITOP[tab] = B.scrollTop; }, { passive: true });
  const at = o.g ? B.querySelector(`[data-g="${o.g}"]`) : s.querySelector('.sr.cur'), y = ITOP[tab];
  if (o.re && y) B.scrollTop = y; else if (at) requestAnimationFrame(() => at.scrollIntoView({ block: o.g ? 'start' : 'center' }));
}
// the topics, by what the reader is after; each opens its list in the window
const topicsHTML = () => SHELVES.map(sh => `<h3 class="sh-sub" data-g="${sh.k}">${sh.t}</h3>` + shelfIds(sh).map(id => `<a class="sr tp" href="${secHref(id)}">${secImg(IX.sec[id]) ? `<img src="${secImg(IX.sec[id])}" alt="" loading="lazy">` : ''}<span><b>${esc(IX.sec[id].t)}</b>${isSoon(id) ? '<small>قريبًا</small>' : ''}</span>${I.chev}</a>`).join('')).join('');
const unBtn = (k, v, t) => `<button type="button" class="un" data-un="${k}" data-v="${esc(v)}" aria-label="${t}">${I.x}</button>`;
function savedHTML() {
  const K = marksOn(), A = saved(), E = savedE(), un = 'أزلها من محفوظاتي';
  return `<a class="sr tp" href="#daftar"><span class="no">${I.pen}</span><span><b>دفتر تدبّري</b></span>${I.chev}</a>`
    + (K.length ? '<h3 class="sh-sub">العلامات</h3>' + K.map(([x, i]) => `<div class="srw"><a class="sr" href="#m${x.pg}" data-mk="${i}"><span class="no mk" style="--mc:${mcol(x)}"></span><span><b>${esc(mwhere(x))}</b><small>علامة ${mfem(x)}، صفحة ${AR(x.pg)}</small></span></a>${unBtn('m', i, 'أزل العلامة')}</div>`).join('') : '')
    + (A.length ? '<h3 class="sh-sub">آيات</h3>' + A.map(x => { const [su, a] = x.k.split(':'); return `<div class="srw"><a class="sr" href="#${keyH(x.pg, x.k)}"><span class="no">${AR(a)}</span><span><b>سورة ${esc(NAMES[su] || '')}، الآية ${AR(a)}</b><small class="cl2">${esc(x.v || x.t || '')}</small></span></a>${unBtn('a', x.k, un)}</div>`; }).join('') : '')
    + (E.length ? '<h3 class="sh-sub">قصص وفوائد</h3>' + E.map(x => `<div class="srw"><a class="sr" href="#${esc(x.h)}"><span class="no">${I.book}</span><span><b>${esc(x.t)}</b><small>${esc(x.k || '')}</small></span></a>${unBtn('e', x.h, un)}</div>`).join('') : '')
    + (K.length || A.length || E.length ? '' : '<p class="empty">لا شيء محفوظ بعد.</p>');
}
const pageNums = pg0 => { const b = START.indexOf(pg0.pg); return b >= 0 ? b + 1 : pg0.num; };

// ---------- the surah card: its name, why it is called so, its story, everything written about it ----------
function surahCard(n, re) {
  const s = IX.surah[n]; if (!s) return;
  const p = byPg[PG] || byPg[s.pg], others = numsOf(p).includes(n) ? numsOf(p) : [n];
  const nm = M.names['s' + n], st = IX.storiesOf[n] || [];
  const mins = st.reduce((a, x) => a + (x.min || 0), 0), img = cover(n);
  const html = `<div class="sh-h sc-h">${others.length > 1 ? `<div class="sc-tabs">${others.map(x => `<button class="chip" type="button" data-s="${x}" aria-pressed="${x === n}">${esc(NAMES[x])}</button>`).join('')}</div>` : '<h2 class="vh">سورة ' + esc(s.name) + '</h2><span style="flex:1"></span>'}<button class="ib" type="button" data-x aria-label="إغلاق">${I.x}</button></div>
    <div class="sh-b">
    <div class="sc-ban" role="img" aria-label="سورة ${esc(s.name)}"><i></i><span class="fr" aria-hidden="true">${FRAME}</span><b aria-hidden="true">${SN(n)}</b></div>
    <div class="sc-meta"><span>${s.mk ? 'مكية' : 'مدنية'}</span><span>${nn(s.ayat, 'aya')}</span><span>ترتيبها في النزول ${AR(s.order)}</span><span>تبدأ في صفحة ${AR(s.pg)}</span></div>
    ${nm && IX.sec.names && !isSoon('names') ? `<a class="sc-why" href="#e-names--s${n}"><small>لماذا سُمّيت السورة بهذا الاسم؟</small><b>${esc(nm[0])}</b><span>${esc(nm[1])}</span></a>` : ''}
    ${st.length ? `<a class="sc-story" href="#s-${st[0].slug}">${img ? `<img src="${img}" alt="" loading="lazy">` : ''}<span><small>قصة السورة</small><b>سورة ${esc(s.name)}</b><i>${esc(st[0].sub || '')}</i><i>${st.length > 1 ? nn(st.length, 'halqa') + '، ' : ''}${nn(mins, 'daqiqa')} قراءة</i></span></a>
      ${st.length > 1 ? `<div class="sc-eps">${st.map(x => `<a href="#s-${x.slug}">${AR(x.ep)}. ${esc(x.sub || x.title)}</a>`).join('')}</div>` : ''}` : ''}
    <div class="sc-acts"><a class="pri" href="#m${s.pg}" data-sur="${n}">ابدأ من أول السورة<small>صفحة ${AR(s.pg)}</small></a><a href="#rs-${n}">في هذه السورة</a></div>
    </div>`;
  if (sheetOn) try { history.replaceState({ ...history.state, sh: 'c-' + n }, ''); } catch (e) {}
  openSheet(html, { label: 'سورة ' + s.name, sh: 'c-' + n, re });
  const el = $('sheet');
  el.querySelector('[data-x]').onclick = () => closeSheet();
  el.querySelectorAll('[data-s]').forEach(b => (b.onclick = () => surahCard(+b.dataset.s)));
}
// everything written about a surah's ayat (unique items, each with the first ayah it speaks of)
const SREL = {};
function surahRel(n) {
  if (SREL[n]) return SREL[n];
  const s = IX.surah[n], end = n < 114 ? IX.surah[n + 1].pg : 604;
  const js = []; for (let pg = s.pg; pg <= end; pg++) { const j = juzOfPg(pg); if (!js.includes(j)) js.push(j); }
  return (SREL[n] = Promise.all(js.map(j => getJSON(`front/rel/j${pad2(j)}.json`))).then(ds => {
    const out = [], seenK = new Set();
    for (let a = 1; a <= s.ayat; a++) for (const d of ds) { const L = d[n + ':' + a]; if (!L) continue; for (const it of L) { if (!relOpen(it)) continue; const key = it[1] + (it[1] === 'p' ? it[2].split('/')[0] : it[2]); if (seenK.has(key)) continue; seenK.add(key); out.push(it.concat([a])); } break; }
    return out;
  }).catch(e => { delete SREL[n]; throw e; }));
}

function retry() { const k = open; if (ly) showLayer(ly); else if (k) { const t = $('mpTxt'); t.innerHTML = '<p class="mp-wait">لحظة…</p>'; open = null; openPop(k, true); } else { const h = location.hash.slice(1); PG = 0; showPage($('mpage'), h); } }
return { init, showPage: h => showPage($('mpage'), h), indexSheet, openIndex, isLayer, unfolded, openLayer, relayer, over, paintLayer, onState, close: () => closePop(), relHref, surahRel, routeOf, saved, SKEY, juzOfPg, numsOf, canon, retry, explain, bsml, names, FRAME, SN, NAMES, ICO, isH, plain, inPop: () => !!(open || ly) };
})();
on(/^m\d{1,3}(?:[-/]\d{1,3}[-:]\d{1,3})?$/);
