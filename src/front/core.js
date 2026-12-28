// The shell: data, the router, the sheet, the toast.
// One place only: the mushaf. The app opens on the last page read, and everything else (an ayah's explanation, a story, a
// topic's list, the search, the settings) opens over that page: in its window (mushaf.js, the layer) or in its index sheet.
// ✕ is always the page. The address is the page's own; a screen's plain #hash (a shared link, a link of the app before this
// one) opens it over a page, so «back» and ✕ land on the mushaf.
const SITE = location.origin + '/';
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = id => document.getElementById(id);
const pad2 = n => String(n).padStart(2, '0');
const pad3 = n => String(n).padStart(3, '0');
const MEM = {};
const store = (get, px) => ({
  get: k => { try { return get().getItem(k); } catch (e) { return MEM[px + k] == null ? null : MEM[px + k]; } },
  set: (k, v) => { try { get().setItem(k, v); } catch (e) { MEM[px + k] = String(v); } },
  del: k => { try { get().removeItem(k); } catch (e) {} delete MEM[px + k]; },
});
const LS = store(() => localStorage, 'l:'), SS = store(() => sessionStorage, 's:');
const jget = (k, d, s = LS) => { try { const v = JSON.parse(s.get(k)); return v == null ? d : v; } catch (e) { return d; } };
const jset = (k, v, s = LS) => s.set(k, JSON.stringify(v));
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// counted nouns in Arabic: one, two, 3–10 take the plural, 11–99 the singular (accusative), and a hundred's own 0–2
// the singular again («١٠٢ آية», «١٠٣ آيات», «١١٠ آيات»)
const NOUN = {
  aya: ['آية واحدة', 'آيتان', 'آيات', 'آية'], pic: ['صورة واحدة', 'صورتان', 'صور', 'صورة'], daqiqa: ['دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة'],
  halqa: ['حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'],
};
function nn(n, k) {
  const f = NOUN[k], r = n % 100;
  if (n === 1) return f[0];
  if (n === 2) return f[1];
  if (r >= 3 && r <= 10) return AR(n) + ' ' + f[2];
  if (r >= 11) return AR(n) + ' ' + f[3];
  return AR(n) + ' ' + (f[4] || f[3]);
}

const ic = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d.startsWith('<') ? d : `<path d="${d}"/>`}</svg>`;
const I = {
  back: ic('M9 5l7 7-7 7'), chev: ic('M15 6l-6 6 6 6'), x: ic('M6 6l12 12M18 6L6 18'),
  book: ic('M3.5 5.5c2.8-1 5.6-.8 8.5 1.2 2.9-2 5.7-2.2 8.5-1.2V19c-2.8-1-5.6-.8-8.5 1.2-2.9-2-5.7-2.2-8.5-1.2zM12 6.7v13.5'),
  mushaf: ic('M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM9 8h6M9 11.5h6M9 15h4'),
  share: ic('M12 4v11M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'), pen: ic('M4 20h4L19 9l-4-4L4 16v4z'), play: ic('M8 5.5v13l10-6.5z'), pause: ic('M8.5 6v12M15.5 6v12'),
  list: ic('M4 7h16M4 12h16M4 17h10'), save: ic('M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z'),
  set: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
};

// ---------- data ----------
const DATA = {};
// every file is fetched once and kept while the app is open; one that failed is asked for again the next time
const fetchOnce = (p, how) => DATA[p] || (DATA[p] = fetch(p).then(r => { if (!r.ok) throw new Error(p + ' ' + r.status); return r[how](); }).catch(e => { delete DATA[p]; throw e; }));
const COPIES = /^front\/|^lataif\/|^words\/(index|content)\./; // files that repeat a text of another file
const getJSON = p => COPIES.test(p) && !DATA[p] ? (DATA[p] = fetchOnce(p, 'json').then(d => recopy(p, d))) : fetchOnce(p, 'json'), getText = p => fetchOnce(p, 'text');
// a section's list and its entries. When the control panel has corrected a section's text, the corrected file is
// extra/<id>.json itself (the Worker names those sections in the page): the list and the entries then come from it.
const edited = id => (CFG.edited || []).includes(id);
const secFull = id => getJSON(`extra/${id}.json`);
const secList = id => !edited(id) ? getJSON(`front/sec/${id}.json`)
  : Promise.all([getJSON(`front/sec/${id}.json`), secFull(id)]).then(([d, x]) => { const by = new Map(x.items.map(i => [String(i.id), i])); return { ...d, items: d.items.map(i => { const n = by.get(String(i.id)) || {}, o = { ...i }; for (const k of ['t', 'h', 'w']) if (typeof n[k] === 'string') o[k] = n[k]; return o; }) }; });
const secItem = (id, li) => {
  const one = L => L.find(x => String(x.id) === String(li.id)), own = () => getJSON(`front/sec/${id}/${li.c}.json`).then(one);
  return edited(id) ? secFull(id).then(x => one(x.items) || own()) : own(); // (some entries are made by the build alone)
};

// ---------- the control panel's settings (var SITE_CFG, put into the page by the Worker) ----------
// a section switched off is not in the app at all; one marked «قريبًا» keeps its card and opens on that word alone;
// a hidden surah's story is taken out until it is published (its place in the mushaf stays, without the explanation)
const CFG = typeof SITE_CFG !== 'undefined' && SITE_CFG && typeof SITE_CFG === 'object' ? SITE_CFG : {};
const secState = (id, ulum) => { const S = CFG.sections || {}, x = S[id] || (ulum && S.ulum); return x && (x.s === 'off' || x.s === 'soon') ? x.s : 'on'; };
const HID = new Set(((CFG.surahs && CFG.surahs.hidden) || []).map(Number));
const isSoon = id => !!(IX.sec[id] && IX.sec[id].soon);
const soonText = id => 'قريبًا' + (typeof IX.sec[id].soon === 'string' ? '، ' + IX.sec[id].soon : '');
// the section a screen belongs to
const secOfRoute = h => { const m = /^(?:sec|e|f|all)-([a-z]+)/.exec(h); return m ? m[1] : { p: 'prophets', l: 'lataif', w: 'wonders', t: 'tadabbur', j: 'tadabbur', wr: 'words', wf: 'words', wm: 'words' }[(/^([a-z]+)--/.exec(h) || [])[1]] || ''; };
const isOff = h => { const id = secOfRoute(h); return !!id && !IX.sec[id]; };
const M = META;
const IX = {};
// The control panel's corrections reach the texts' own files; this app also keeps copies of some of those texts (titles in
// META, the lists under front/). The page brings each file's corrections as [as it was, as it is now], each a whole short
// text or a change with the words around it, and only the copies made from that file follow.
const FIX = Object.entries(CFG.fix && typeof CFG.fix === 'object' ? CFG.fix : {}).map(([f, L]) => {
  const m = /^(prophets|tadabbur|lataif|words|extra)\/([a-z-]+)|^(wonders)\.json$/.exec(f); if (!m || !Array.isArray(L)) return null;
  return { f, id: m[3] || (m[1] === 'extra' ? m[2] : m[1]), file: m[2], L: L.filter(x => Array.isArray(x) && x[0] && typeof x[1] === 'string') };
}).filter(Boolean);
const fixT = (L, t) => { for (const [a, b] of L) if (t.trim() === a) t = b; else if (a.length > 23 && t.includes(a)) t = t.replace(a, () => b); return t; };
function fixIn(L, o) { if (o && typeof o === 'object') for (const k of Object.keys(o)) if (typeof o[k] === 'string') o[k] = fixT(L, o[k]); else fixIn(L, o[k]); }
function recopy(p, d) {
  for (const { f, id, file, L } of FIX) {
    if (p === 'META') { if (id === 'prophets') fixIn(L, d.prophets); else if (id === 'wonders') { fixIn(L, d.wonders); fixIn(L, d.wonderCats); } else if (id === 'tadabbur') fixIn(L, d.journeys.filter(j => j.id === file)); else { fixIn(L, d.peek[id]); if (id === 'names') fixIn(L, d.names); } }
    else if (/^front\/pro\//.test(p)) { if (id === 'prophets') fixIn(L, d); }
    else if (p === 'front/days.json') { if (id === 'tadabbur') fixIn(L, d.filter(r => r[0] === file)); }
    else if (p === 'front/search.json') { const at = id === 'prophets' ? '#p/' : '#' + id + '/'; fixIn(L, d.filter(r => String(r[2]).startsWith(at))); }
    else if (/^(lataif|words)\//.test(p)) { if (f !== p && p.startsWith(id + '/')) fixIn(L, d); } // (a file's own corrections are in it already)
    else if (/^front\/sec\//.test(p)) { if (p === `front/sec/${id}.json` || p.startsWith(`front/sec/${id}/`)) fixIn(L, d); }
    else if (/^front\/rel\//.test(p)) for (const rows of Object.values(d)) fixIn(L, rows.filter(r => r[4] === id));
  }
  return d;
}
function indexMeta() {
  recopy('META', M);
  IX.surah = Object.create(null); M.surahs.forEach(s => (IX.surah[s.n] = s));
  IX.page = Object.create(null); M.pages.forEach(p => (IX.page[p.pg] = p));
  // (never all of them: the app needs at least one story to stand on)
  if (HID.size && M.stories.some(s => !HID.has(s.num))) M.stories = M.stories.filter(s => !HID.has(s.num)); else HID.clear();
  IX.story = Object.create(null); IX.storiesOf = Object.create(null);
  M.stories.forEach(s => { IX.story[s.slug] = s; (IX.storiesOf[s.num] = IX.storiesOf[s.num] || []).push(s); });
  Object.values(IX.storiesOf).forEach(a => a.sort((x, y) => x.ep - y.ep));
  IX.storyList = M.stories.slice().sort((a, b) => a.num - b.num || a.ep - b.ep);
  IX.sec = Object.create(null);
  M.core.concat(M.secs).forEach(s => { const st = secState(s.id, s.ulum); if (st === 'off') return; if (st === 'soon') s.soon = String(((CFG.sections[s.id] || CFG.sections.ulum).d) || '').slice(0, 60) || true; IX.sec[s.id] = s; });
  IX.prophet = Object.create(null); M.prophets.forEach(p => (IX.prophet[p.id] = p));
  IX.journey = Object.create(null); M.journeys.forEach(j => (IX.journey[j.id] = j));
  IX.wonder = Object.create(null); M.wonders.forEach(w => (IX.wonder[w[0]] = w));
  IX.covers = new Set(M.covers);
}
const cover = id => IX.covers.has(String(id)) ? `covers/${id}.webp` : null;
const secImg = s => s && s.img ? s.img + '.webp' : null;
const SEC_T = { tadabbur: 'تدبّر يومي', lataif: 'لطائف القرآن', prophets: 'قصص الأنبياء', wonders: 'عجائب القرآن', stories: 'قصص السور' };
const secTitle = id => (IX.sec[id] && IX.sec[id].t) || SEC_T[id] || id;
const cmpK = (a, b) => a[0] - b[0] || a[1] - b[1];
// the page an ayah is drawn on (the page fonts' own layout: a page's a..b)
const PGOF = {};
function pageOf(s, a) {
  s = +s; a = parseInt(a, 10) || 1;
  const key = s + ':' + a; if (PGOF[key]) return PGOF[key];
  const k = [s, a];
  for (const p of M.pages) if (cmpK(p.a, k) <= 0 && cmpK(k, p.b) <= 0) return (PGOF[key] = p.pg);
  return (PGOF[key] = IX.surah[s] ? IX.surah[s].pg : 1);
}
const juzStart = j => M.juzStart[j - 1];
const lastPage = () => { const p = +LS.get('p2-mpage'); return IX.page[p] ? p : 1; };
const ayahHref = (s, a) => { a = parseInt(a, 10) || 1; return `#m${pageOf(s, a)}-${s}-${a}`; };
function refText(s, a) {
  const n = IX.surah[s] ? IX.surah[s].name : '', m = /^(\d+)-(\d+)$/.exec(String(a));
  if (m && +m[2] > +m[1]) return `سورة ${n}، ${+m[2] - +m[1] === 1 ? 'الآيتان' : 'الآيات'} ${AR(+m[1])}–${AR(+m[2])}`;
  return `سورة ${n}، الآية ${AR(parseInt(a, 10) || a)}`;
}

// an address from the app before this one (#yusuf-1, #p/musa, #duas/e/x, #wonders/x, #lataif/l/x, #m546/59:5…): links
// already sent, links inside the content and the control panel's banner still use them
const OLD_DOOR = { qisas: 'qisas', yawm: 'qalb', asrar: 'maani', rabb: 'rabb', ulum: 'ulum' };
const OLD_PAGE = { mushaf: () => 'm' + lastPage(), home: () => 'm' + lastPage(), library: 'lib', sections: 'lib', mahfuzat: 'saved', journey: 'me', jalsa: 'today', words: 'sec-words', about: 'site-about', method: 'site-method', contact: 'site-contact', privacy: 'site-privacy', terms: 'site-terms' };
// day n of the year (1 to 365), counted through the journeys in their order
function dayOfYear(n) { for (const j of M.journeys) { if (n <= j.days.length) return `t--${j.id}--${n}`; n -= j.days.length; } return 'today'; }
function mapLive(h) {
  if (!h) return null;
  let m;
  if ((m = /^m(\d{1,3})(?:[/-](\d{1,3})[:-](\d{1,3}))?$/.exec(h))) return m[2] ? `m${m[1]}-${m[2]}-${m[3]}` : `m${m[1]}`;
  if (IX.story[h]) return 's-' + h;
  if (OLD_PAGE[h]) return typeof OLD_PAGE[h] === 'function' ? OLD_PAGE[h]() : OLD_PAGE[h];
  if ((m = /^sections\/([a-z]+)$/.exec(h))) return OLD_DOOR[m[1]] ? 'shelf-' + OLD_DOOR[m[1]] : 'lib';
  if ((m = /^p\/([a-z0-9-]+)(?:\/(\d+))?$/.exec(h))) return 'p--' + m[1] + (m[2] ? '--' + m[2] : '');
  if ((m = /^lataif\/([a-z]+)(?:\/([a-z0-9-]+))?$/.exec(h))) return m[2] ? { l: 'l--' + m[2], t: 'sec-lataif--' + m[2], s: 'rs-' + m[2], p: 'm' + m[2] }[m[1]] || 'sec-lataif' : m[1] === 'saved' ? 'saved' : 'sec-lataif';
  if ((m = /^wonders\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/.exec(h))) return m[1] === 'c' ? 'sec-wonders--' + (m[2] || '') : m[1] === 'saved' ? 'saved' : filmOf('wonders', m[1]) ? 'f-wonders--' + m[1] : 'w--' + m[1];
  if ((m = /^tadabbur\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?$/.exec(h))) return m[1] === 'd' && m[2] ? dayOfYear(+m[2] || 1) : m[1] === 'j' && m[2] ? 'j--' + m[2] : m[1] === 'journal' ? 'daftar' : IX.journey[m[1]] ? (m[2] ? `t--${m[1]}--${m[2]}` : 'j--' + m[1]) : 'sec-tadabbur';
  if ((m = /^jalsa\/(\d+)$/.exec(h))) return dayOfYear(+m[1]);
  if (h === 'prophets/duas') return 'pduas';
  if ((m = /^jalsa\/s\/(\d+)$/.exec(h)) && IX.surah[m[1]]) return 'rs-' + m[1];
  if (/^jalsa\//.test(h)) return 'today';
  if ((m = /^([a-z]+)\/saved$/.exec(h)) && IX.sec[m[1]]) return 'saved';
  if ((m = /^words\/([a-z]+)(?:\/([^/]+))?/.exec(h))) return m[2] ? { r: 'wr--' + m[2], f: 'wf--' + m[2], m: 'wm--' + m[2], s: 'find--' + m[2] }[m[1]] || 'sec-words--all' : 'sec-words--' + ({ f: 'furuq', m: 'maps', all: 'all' }[m[1]] || 'all');
  if (/^(?:journey|library|home|mushaf)\//.test(h)) return mapLive(h.split('/')[0]);
  // a section's own places: an entry, a scene, its list of every ayah, one of its groups
  if ((m = /^([a-z]+)(?:\/([a-z]+)(?:\/([a-z0-9-]+))?)?$/.exec(h)) && IX.sec[m[1]]) {
    const [, id, k, x] = m;
    if (k === 'e' || k === 'x') return x ? `e-${id}--${x}` : 'sec-' + id;
    if (k === 'f' && x && filmOf(id, x)) return `f-${id}--${x}`;
    if (k === 'ayat' || k === 'j' || k === 'm' || k === 's') return M.all[id] ? 'all-' + id : 'sec-' + id;
    return 'sec-' + id + (x ? '--' + x : '');
  }
  if ((m = /-p(\d{1,3})$/.exec(h)) && IX.page[+m[1]]) return expAt(+m[1]);
  // an older story address with the surah's number in front: 033-al-ahzab-4 → that story's fourth episode
  if ((m = /^\d{3}-([a-z0-9-]+)$/.exec(h)) && IX.story[m[1]]) return 's-' + m[1];
  if ((m = /^(\d{3})-[a-z-]+$/.exec(h)) && IX.storiesOf[+m[1]]) return 's-' + IX.storiesOf[+m[1]][0].slug;
  if ((m = /^x-(\d{1,3})$/.exec(h)) && IX.page[+m[1]]) return expAt(+m[1]);
  // what was written about an ayah stands under its explanation
  if ((m = /^ra-(\d{1,3})-(\d{1,3})$/.exec(h)) && IX.surah[m[1]]) return ayahHref(m[1], m[2]).slice(1);
  // an episode this edition does not have (the English edition divides some surahs differently): the surah's first one
  if ((m = /^(?:s-)?([a-z-]+)-\d+$/.exec(h))) { const s = IX.storyList.find(x => x.slug.replace(/-\d+$/, '') === m[1]); if (s) return 's-' + s.slug; }
  return null;
}
const filmOf = (sec, id) => (M.films[sec] || []).find(f => f[0] === id);
// a page's explanation lives in the mushaf alone: it opens at the first ayah that begins on that page
const expAt = pg => ayahHref(...IX.page[pg].a).slice(1);
// links inside written content may use the older addresses: send them to their screens here. A link into a section that
// is switched off becomes plain text, and a line that only speaks of such a section goes
function fixLinks(root) {
  root.querySelectorAll('[data-sec]').forEach(e => { if (!IX.sec[e.dataset.sec]) e.remove(); });
  root.querySelectorAll('a[href]').forEach(a => {
    const h = a.getAttribute('href');
    if (/^(?:classic\.html|\/?en\/)/.test(h)) return;
    if (/^#src/.test(h)) { a.dataset.src = h.slice(1); a.removeAttribute('href'); a.setAttribute('role', 'link'); a.tabIndex = 0; return; }
    if (h[0] !== '#') { a.target = '_blank'; a.rel = 'noopener'; return; }
    if (h.length < 2) return;
    const x = h.slice(1), to = isRoute(x) ? x : mapLive(deco(x));
    if (to && isOff(to) && a.matches('.it,.mp-li,.sr')) a.remove(); else if (!to || isOff(to)) a.replaceWith(...a.childNodes); else if (to !== x) a.setAttribute('href', '#' + to);
  });
}

// ---------- router ----------
const deco = h => { try { return decodeURIComponent(h); } catch (e) { return h; } };
const R = [];
const on = (re, fn) => R.push({ re, fn });
// the index sheet's own addresses: its tab of topics (what was once a library), one group of it, and what the reader saved
const IDX = /^(?:lib|start|saved|shelf-([a-z]+))$/;
const isRoute = h => IDX.test(h) || R.some(r => r.re.test(h));
let curH = null, curD = 0, replaceNext = false, NAV = 0, lastNavBack = false;
// the layer over the page, while one is open: every screen is drawn in it
let HOST = null;
const token = () => { const n = NAV; return () => n === NAV; };
function go(h, replace) {
  if (HOST && MUSHAF.isLayer(h)) return MUSHAF.openLayer(h, { swap: replace });
  if (replace) { replaceNext = true; location.replace('#' + h); } else location.hash = h;
}
// every history entry this tab made carries its depth, and STK keeps what stands at each depth: a page's or an ayah's
// address, or «~m545» for a window or a sheet over page 545. ✕ steps over all of a page's windows at once
let STK = jget('p2-stk', [], SS);
const stkSet = (d, h) => { STK[d] = h; jset('p2-stk', STK, SS); };
const overK = () => '~' + /^m\d+/.exec(curH || 'm1')[0];
function stamp(h) {
  const s = history.state;
  if (s && s.d) { curD = s.d; replaceNext = false; if (!s.ly && !s.sh) stkSet(curD, h); return; }
  const fresh = !replaceNext;
  curD = replaceNext ? Math.max(1, curD) : curD + 1;
  replaceNext = false;
  try { history.replaceState({ d: curD }, ''); } catch (e) {}
  if (fresh) STK.length = curD;
  stkSet(curD, h);
}
const pushH = h => { curD++; try { history.pushState({ d: curD }, '', '#' + h); } catch (e) { location.hash = h; } STK.length = curD; stkSet(curD, h); curH = h; };
const replaceH = h => { if (HOST) return MUSHAF.relayer(h); try { history.replaceState({ d: curD }, '', '#' + h); } catch (e) {} stkSet(curD, h); curH = h; };
const isMushafH = h => /^m\d/.test(h || '');
// the page a screen opened by its own address stands on: the reader's own; for a first visit, the one it speaks of
function under(h) {
  if (LS.get('p2-mpage')) return 'm' + lastPage();
  let m;
  if ((m = /--at-(\d+)-(\d+)$/.exec(h)) || (m = /^l--(\d+)-(\d+)/.exec(h))) return 'm' + pageOf(m[1], m[2]);
  if ((m = /^s-(.+)$/.exec(h)) && IX.story[m[1]]) return 'm' + IX.surah[IX.story[m[1]].num].pg;
  if ((m = /^rs-(\d+)$/.exec(h)) && IX.surah[m[1]]) return 'm' + IX.surah[m[1]].pg;
  if ((m = /^p--([a-z0-9-]+?)(?:--\d+)?$/.exec(h)) && IX.prophet[m[1]]) { const a = (IX.prophet[m[1]].apps || []).find(x => x[3] === 'main'); if (a) return 'm' + pageOf(a[0], a[1]); }
  return 'm' + lastPage();
}
// what a screen is over its page: a layer, or the index at one of its tabs
const overOf = h => { const m = IDX.exec(h); return !m ? { ly: h } : { sh: h === 'saved' ? 'i-v' : 'i-t' + (m[1] ? '-' + m[1] : '') }; };
function route() {
  let h = deco(location.hash.slice(1));
  if (!h) return go('m' + lastPage(), true);
  // the team's own phones stay out of the anonymous count: open the app once at #nocount (and at #count to undo it)
  if (h === 'nocount' || h === 'count') { COUNT.mute(h === 'nocount'); toast(h === 'nocount' ? 'لن يُحسب هذا الجهاز في أرقام الزوار.' : 'عاد هذا الجهاز إلى أرقام الزوار.'); return go('m' + lastPage(), true); }
  if (/^(?:kids|teacher|fasl|edit)(?:\/|$)/.test(h) && !(isOff('sec-' + (/^k/.test(h) ? 'kids' : 'teacher')) && h !== 'edit')) { location.replace('/classic.html' + (h === 'edit' ? '?all=1' : '') + '#' + h); return; }
  if (!isRoute(h)) { const to = mapLive(h); return go(to && isRoute(to) ? to : 'm' + lastPage(), true); }
  if (isOff(h)) { toast('هذا القسم غير متاح حاليًا.'); return go('m' + lastPage(), true); }
  // an entry this tab already stamped (back, forward, a reload): its scroll comes back and its screen keeps its state
  const s = history.state, wasBack = !!(s && s.d), cold = !wasBack && curD === 0;
  lastNavBack = wasBack;
  if (isMushafH(h)) {
    const c = MUSHAF.canon(h); if (c !== h) return go(c, true);
    // a shared ayah opened cold: its page gets an entry of its own under the popup, so «back» closes the popup first
    const mr = /^m(\d{1,3})-\d{1,3}-\d{1,3}$/.exec(h);
    if (mr && cold) {
      try { history.replaceState({ d: 1 }, '', '#m' + mr[1]); stkSet(1, 'm' + mr[1]); history.pushState({ d: 2 }, '', '#' + h); curD = 2; STK.length = 2; } catch (e) {}
    }
    stamp(h);
  } else {
    // any other screen stands over a page: the one that is open, or one put under it
    const here = isMushafH(curH), at = here ? curH : under(h), st = overOf(h);
    if (cold) { history.replaceState({ d: 1 }, '', '#' + at); stkSet(1, at); curD = 2; history.pushState({ d: 2, ...st }, '', '#' + at); }
    else { curD = wasBack ? s.d : replaceNext ? Math.max(1, curD) : curD + 1; history.replaceState({ d: curD, ...st }, '', '#' + at); }
    replaceNext = false; if (!wasBack) STK.length = curD;
    curH = at; stkSet(curD, overK()); closeSheet(true);
    if (here) return MUSHAF.over(history.state, wasBack);
    h = at;
  }
  curH = h; NAV++;
  closeSheet(true);
  MUSHAF.showPage(h);
}
const view = () => HOST || $('mpLy');
// a few words carry the printed mushaf's own marks (another reading, the Uthmani spelling), which Vazirmatn does not
// have: a letter that wears one would vanish, so those words alone are set in a Quran font
const QMARK = /[^\s«»()]*[\u0621-\u06FF][\u06D6-\u06DB\u06DF-\u06E8\u06EA-\u06EC\u065C\u065E\u08F0-\u08F2][^\s«»()]*|[ \u00a0]?[\u06D6-\u06DB]/;
function quranMarks(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = [];
  while (w.nextNode()) if (QMARK.test(w.currentNode.data) && !w.currentNode.parentNode.closest('.qf')) L.push(w.currentNode);
  L.forEach(n => { const s = document.createElement('span'); s.innerHTML = esc(n.data).replace(new RegExp(QMARK, 'g'), x => `<span class="${/[\u0621-\u064A]/.test(x) ? 'qf' : 'qf qm'}">${x}</span>`); n.replaceWith(...s.childNodes); });
}
const paint = html => MUSHAF.paintLayer(html);
// a screen whose data did not come: say so, and try again in place
const failHTML = (t = 'تعذّر التحميل الآن. تحقّق من الاتصال.') => `<div class="fail"><p>${t}</p><button class="more" type="button" data-retry>حاول مرة أخرى</button></div>`;

// what the window's own header takes from a screen: its title, and the save button beside it
const topbar = (title, extra = '') => `<header class="bar"><span class="t">${esc(title)}</span>${extra}</header>`;
// a list that starts over under its chips starts from its top
const toChips = () => { const c = view().querySelector('.chips'); if (c && view().scrollTop > c.offsetTop) view().scrollTop = c.offsetTop; };

// ---------- the sheet (mushaf index, surah card) ----------
// { sh } in its history entry says which one it is, so «back» from what was opened in it finds it again
let sheetOn = false, sheetPushed = false, sheetOpener = null;
const GRAB = `<div class="sh-grab" aria-hidden="true"><i></i></div>`;
function openSheet(html, opts = {}) {
  const s = $('sheet'), sc = $('shScrim');
  // already open (a tab, another surah of the page, the settings): only the contents change
  if (sheetOn) { s.innerHTML = GRAB + html; if (opts.label) s.setAttribute('aria-label', opts.label); s.classList.toggle('tall', !!opts.tall); fixLinks(s); return s; }
  sheetOpener = document.activeElement;
  s.className = 'sheet' + (opts.tall ? ' tall' : '');
  s.setAttribute('aria-label', opts.label || '');
  s.innerHTML = GRAB + html;
  s.style.transform = '';
  fixLinks(s);
  s.hidden = false; sc.hidden = false; void s.offsetWidth;
  s.classList.add('on'); sc.classList.add('on');
  $('mpage').inert = true;
  if (opts.re) sheetPushed = true; // (its entry is the one we are on)
  else { curD++; try { history.pushState({ d: curD, sh: opts.sh || 1 }, ''); sheetPushed = true; STK.length = curD; stkSet(curD, overK()); } catch (e) { sheetPushed = false; curD--; } }
  sheetOn = true; $('toast').classList.remove('on');
  s.focus({ preventScroll: true });
  return s;
}
function closeSheet(quiet) {
  if (!sheetOn) return;
  sheetOn = false;
  const s = $('sheet'), sc = $('shScrim');
  s.classList.remove('on'); sc.classList.remove('on'); s.style.transform = '';
  $('mpage').inert = false;
  setTimeout(() => { if (!sheetOn) { s.hidden = true; sc.hidden = true; s.innerHTML = ''; } }, 320);
  if (!quiet && sheetPushed) { sheetPushed = false; history.back(); }
  sheetPushed = false;
  const o = sheetOpener; sheetOpener = null;
  if (!quiet && o && document.contains(o) && o.focus) try { o.focus({ preventScroll: true }); } catch (e) {}
}
// the sheet goes, its history step stays for the screen that takes its place
function sheetOff() {
  sheetOn = false; sheetPushed = false; sheetOpener = null;
  $('sheet').classList.remove('on'); $('shScrim').classList.remove('on');
  $('mpage').inert = false;
  setTimeout(() => { if (!sheetOn) { $('sheet').hidden = true; $('shScrim').hidden = true; } }, 320);
}
$('shScrim').onclick = () => closeSheet();
// drag the sheet down by its handle or its header to close it
(() => {
  let y0 = null, dy = 0;
  const s = $('sheet');
  s.addEventListener('pointerdown', e => { if (!e.target.closest('.sh-grab,.sh-h') || e.target.closest('button,a')) return; y0 = e.clientY; dy = 0; s.style.transition = 'none'; try { s.setPointerCapture(e.pointerId); } catch (x) {} });
  s.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); s.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (y0 == null) return; y0 = null; s.style.transition = ''; if (dy > 90) closeSheet(); else s.style.transform = ''; };
  s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
})();
// a picture that did not come (no connection) leaves its frame empty, not a broken sign
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.opacity = 0; }, true);
// ---------- toast ----------
let toastT = 0;
function toast(t, ms = 2800) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

// ---------- reading preferences ----------
const SIZES = [['s', 'صغير'], ['m', 'متوسط'], ['l', 'كبير'], ['xl', 'أكبر']];
function applyPrefs() { const d = document.documentElement, sz = LS.get('p2-size'); if (['s', 'l', 'xl'].includes(sz)) d.dataset.size = sz; else delete d.dataset.size; }
const seen = (h, t, k, img) => { const l = jget('p2-seen', []).filter(x => x.h !== h); l.unshift({ h, t, k, img }); jset('p2-seen', l.slice(0, 60)); };
// saving a story, a du'a, a lata'if… next to the saved ayat
const EKEY = 'p2-saved-e';
const savedE = () => jget(EKEY, []);
const isSavedE = h => savedE().some(x => x.h === h);
const saveBtn = (h, t, k) => `<button class="ib sv-b" type="button" data-save-e="${esc(h)}" data-t="${esc(t)}" data-k="${esc(k)}" aria-pressed="${isSavedE(h)}" aria-label="${isSavedE(h) ? 'محفوظة، اضغط لإزالتها' : 'احفظ'}">${I.save}</button>`;
function toggleSaveE(b) {
  const h = b.dataset.saveE;
  let l = savedE();
  if (l.some(x => x.h === h)) { l = l.filter(x => x.h !== h); toast('أُزيلت من محفوظاتي.'); }
  else { l.unshift({ h, t: b.dataset.t, k: b.dataset.k, at: Date.now() }); toast('حُفظت في محفوظاتي.'); }
  jset(EKEY, l.slice(0, 500));
  const on = l.some(x => x.h === h);
  b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'محفوظة، اضغط لإزالتها' : 'احفظ');
}

// ---------- clicks everywhere ----------
document.addEventListener('click', e => {
  const sv = e.target.closest('[data-save-e]');
  if (sv) { e.preventDefault(); toggleSaveE(sv); return; }
  if (e.target.closest('[data-retry]')) { e.preventDefault(); MUSHAF.retry(); return; }
  // «المزيد»: the rest of a list unfolds where it is
  const rest = e.target.closest('[data-rest]');
  if (rest) { const b = rest.previousElementSibling; b.hidden = false; rest.hidden = true; if (HOST) MUSHAF.unfolded(); b.querySelector('a').focus({ preventScroll: true }); return; }
  const src = e.target.closest('[data-src]');
  if (src) { e.preventDefault(); const t = document.getElementById(src.dataset.src); if (t) { const d = t.closest('details'); if (d) d.open = true; t.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); } return; }
  const sur = e.target.closest('[data-sur]');
  if (sur) SS.set('p2-sur', sur.dataset.sur);
  const a = e.target.closest('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey) return;
  // a page or an ayah is a real step; anything else opens over the page
  const h = deco(a.getAttribute('href').slice(1));
  if (IDX.test(h)) { e.preventDefault(); MUSHAF.openIndex(overOf(h).sh); return; }
  if (MUSHAF.isLayer(h) && !isOff(h)) { e.preventDefault(); MUSHAF.openLayer(h, { swap: a.hasAttribute('data-swap') }); return; }
  if (HOST && h === curH) { e.preventDefault(); MUSHAF.close(); return; }
  // an ayah opened from a screen keeps the way back to it (the search is how the reader goes to a page of their own)
  if (HOST) { const F = jget('p2-from', [], SS); F.length = curD; F[curD] = [$('mpLt').textContent, /^find/.test(history.state.ly || '') ? 0 : 1]; jset('p2-from', F, SS); }
  // a page picked in the sheet takes the sheet's own step, so «back» from there skips the closed sheet
  if (sheetOn && $('sheet').contains(a)) {
    e.preventDefault(); sheetOff(); SS.del('p2-visit');
    if (h === curH) { history.back(); return; }
    replaceNext = true; location.replace('#' + h);
  }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOn) { e.stopImmediatePropagation(); closeSheet(); } }); // (one press, one step)
addEventListener('popstate', () => {
  if (history.state && history.state.d) curD = history.state.d;
  if (sheetOn) { sheetPushed = false; closeSheet(true); }
  MUSHAF.onState(history.state);
});

// ---------- what this device kept from the app before this one: taken over once, the first time this one opens ----------
const arr = v => Array.isArray(v) ? v.filter(x => x != null) : [];
function takeOver() {
  const old = k => { const v = jget(k, null); return v && typeof v === 'object' ? v : {}; };
  const saved = () => takeSaved(old).then(() => LS.del('p2-took-e'), () => {});
  if (LS.get('p2-took')) { if (LS.get('p2-took-e')) saved(); return; }
  LS.set('p2-took', '1'); LS.set('p2-took-e', '1'); // (saved entries wait for their sections' lists: tried again until they come)
  if (!LS.get('p2-mpage') && +LS.get('qisas-mpage')) LS.set('p2-mpage', LS.get('qisas-mpage'));
  if (!LS.get('p2-marks') && LS.get('qisas-marks')) LS.set('p2-marks', LS.get('qisas-marks'));
  if (!LS.get('p2-saved')) { const l = jget('qisas-saved', []); if (Array.isArray(l) && l.length) jset('p2-saved', l.filter(x => x && /^\d+:\d+$/.test(x.k) && IX.page[x.pg] && IX.surah[x.k.split(':')[0]])); }
  // the stories already read
  const v2 = old('qisas-v2');
  if (!LS.get('p2-seen') && v2.p) { const l = Object.keys(v2.p).filter(s => IX.story[s] && v2.p[s] && v2.p[s].done).slice(-60).map(s => ({ h: 's-' + s, t: IX.story[s].title, k: 'قصص السور' })); if (l.length) jset('p2-seen', l); }
  takeNotes(old);
  saved();
}
// everything written in دفتر تدبّري, in the daily tadabbur and under the tadabbur questions
function takeNotes(old) {
  if (LS.get('p2-notes')) return;
  const L = [], when = x => { const t = Date.parse(x); return isNaN(t) ? Date.now() : t; }, put = (t, at, o) => { t = String(t || '').trim(); if (t && !L.some(n => n.t === t && n.h === o.h)) L.push({ id: 'o' + L.length, t, at, ...o }); };
  for (const n of arr(old('qisas-rihla-v1').notes)) { const h = mapLive(String(n.href || '').replace(/^#/, '')); put(n.t, +n.at || when(n.at), { ...(h && isRoute(h) ? { h } : {}), ...(n.title ? { w: n.title } : {}) }); }
  const td = old('qisas-tadabbur-v1').notes || {};
  for (const d of Object.keys(td)) { const h = dayOfYear(+d || 1), m = /^t--([a-z0-9-]+)--(\d+)$/.exec(h); put(td[d] && td[d].t, when(td[d] && (td[d].up || td[d].at)), m ? { h, w: ((IX.journey[m[1]] || { days: [] }).days[m[2] - 1] || [])[0] } : {}); }
  const tq = old('qisas-extra-v1').tq || {};
  for (const id of Object.keys(tq)) put(tq[id], 0, { // (the older app kept no date for these)
    h: 'e-asila--' + id });
  if (L.length) jset('p2-notes', L.sort((a, b) => b.at - a.at));
}
// saved entries, lata'if and wonders were kept by number alone: their titles come from the sections' lists
async function takeSaved(old) {
  const l = [], add = (h, t, k) => { if (t && !l.some(x => x.h === h)) l.push({ h, t, k, at: Date.now() }); };
  const ex = {}; for (const x of arr(old('qisas-extra-v1').saved)) { const [s, id] = String(x).split('/'); if (id && IX.sec[s]) (ex[s] = ex[s] || []).push(id); }
  const la = arr(old('qisas-lataif-v1').saved), wo = Object.keys(old('qisas-wonders-v1').saved || {});
  for (const id of wo) if (IX.wonder[id]) add('w--' + id, IX.wonder[id][2], secTitle('wonders'));
  for (const k of arr(old('qisas-words-v1').fav)) add('wr--' + k, k, secTitle('words'));
  if (la.length) for (const r of await getJSON('lataif/index.json')) if (la.includes(r[0])) add('l--' + r[0], r[5], secTitle('lataif'));
  for (const s of Object.keys(ex)) for (const i of (await secList(s)).items) if (ex[s].includes(String(i.id))) add(`e-${s}--${i.id}`, titleOf(i), secTitle(s));
  const now = savedE(), more = l.filter(x => !now.some(y => y.h === x.h)); // (saved here meanwhile: kept, and first)
  if (more.length) jset(EKEY, now.concat(more));
}

async function boot() {
  indexMeta(); arrangeShelves();
  const known = LS.get('p2-mpage') || LS.get('qisas-v2') || LS.get('qisas-mpage'), entry = deco(location.hash.slice(1));
  try { takeOver(); } catch (e) { console.error(e); } // whatever an older visit left, the app opens
  applyPrefs();
  MUSHAF.init();
  addEventListener('hashchange', route);
  route();
  COUNT.open(!entry || /^(?:m\d|mushaf|home$|count$|nocount$)/.test(entry) ? 'app' : /^s-/.test(entry) || /^s-/.test(mapLive(entry) || '') ? 'story' : 'sec', !!known, LS.get('p2-day') || '');
  LS.set('p2-day', new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10));
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  setTimeout(() => $('boot').classList.add('off'), 120);
}
