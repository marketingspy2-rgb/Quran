// The shell: data, the router, the sheet, the toast and the way back to the reader's ayah.
// Two places only: the mushaf (#m545, home) and the library (#lib, everything else). The app opens on the last page read.
// Nothing in the mushaf leads out of it: what belongs to an ayah opens over the page (mushaf.js, the layer), and the
// library is a choice of its own in the index. Each screen is a plain #hash so a link can open it; an ayah is #m545-58-22.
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
  halqa: ['حلقة واحدة', 'حلقتان', 'حلقات', 'حلقة'], qissa: ['قصة واحدة', 'قصتان', 'قصص', 'قصة'],
  yawm: ['يوم واحد', 'يومان', 'أيام', 'يومًا', 'يوم'], madda: ['مادة واحدة', 'مادتان', 'مواد', 'مادة'],
  khatm: ['ختم واحد', 'ختمان', 'أختام', 'ختمًا', 'ختم'], safha: ['صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة'], latifa: ['لطيفة واحدة', 'لطيفتان', 'لطائف', 'لطيفة'],
  rihla: ['رحلة واحدة', 'رحلتان', 'رحلات', 'رحلة'], sura: ['سورة واحدة', 'سورتان', 'سور', 'سورة'],
  natija: ['نتيجة واحدة', 'نتيجتان', 'نتائج', 'نتيجة'], qism: ['قسم واحد', 'قسمان', 'أقسام', 'قسمًا', 'قسم'],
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
  search: ic('<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>'),
  book: ic('M3.5 5.5c2.8-1 5.6-.8 8.5 1.2 2.9-2 5.7-2.2 8.5-1.2V19c-2.8-1-5.6-.8-8.5 1.2-2.9-2-5.7-2.2-8.5-1.2zM12 6.7v13.5'),
  mushaf: ic('M6.5 3.5h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1zM9 8h6M9 11.5h6M9 15h4'),
  user: ic('<circle cx="12" cy="8.2" r="3.6"/><path d="M5 20c1.2-3.6 3.8-5.4 7-5.4s5.8 1.8 7 5.4"/>'),
  ext: ic('M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4'),
  share: ic('M12 4v11M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5'), pen: ic('M4 20h4L19 9l-4-4L4 16v4z'), play: ic('M8 5.5v13l10-6.5z'), pause: ic('M8.5 6v12M15.5 6v12'),
  list: ic('M4 7h16M4 12h16M4 17h10'), save: ic('M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z'),
  aa: ic('M3 18.5l5-12.5 5 12.5M4.9 14h6.2M14 18.5l3.5-8.5 3.5 8.5M15.3 15.6h4.4'),
  down: ic('M6 9l6 6 6-6'), star: ic('M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.5-4.8 2.5.9-5.4L4.2 9.7l5.4-.8z'),
  flag: ic('M6 21V4M6 4h10l-2 4 2 4H6'), set: ic('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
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
const juzNum = pg => { let j = 1; M.juzStart.forEach((p, i) => { if (p <= pg) j = i + 1; }); return j; };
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
const OLD_PAGE = { mushaf: () => 'm' + lastPage(), home: () => 'm' + lastPage(), library: 'lib', sections: 'lib', mahfuzat: 'saved', journey: 'me', jalsa: 'today', daftar: 'daftar', words: 'sec-words', about: 'site-about', method: 'site-method', contact: 'site-contact', privacy: 'site-privacy', terms: 'site-terms' };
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
    if (to && isOff(to) && a.matches('.it,.mp-li')) a.remove(); else if (!to || isOff(to)) a.replaceWith(...a.childNodes); else if (to !== x) a.setAttribute('href', '#' + to);
  });
}

// ---------- router ----------
const deco = h => { try { return decodeURIComponent(h); } catch (e) { return h; } };
const R = [];
const on = (re, fn, o = {}) => R.push({ re, fn, o });
const isRoute = h => R.some(r => r.re.test(h));
let curH = null, curD = 0, replaceNext = false, NAV = 0, lastNavBack = false, doorAt = -1e9;
const SCROLL = {};
// the element a library screen is drawn in: the page itself, or the layer over the mushaf while it is open
let HOST = null;
const token = () => { const n = NAV; return () => n === NAV; };
function go(h, replace) {
  if (HOST && !isMushafH(h)) { toast('تعذّر فتحها الآن.'); history.back(); return; }
  if (replace) { replaceNext = true; location.replace('#' + h); } else location.hash = h;
}
// every history entry this tab made carries its depth, and STK keeps each depth's hash: «back» only steps back inside
// the app, a door to a screen the reader just left steps back to it instead of piling up, and a popup closes onto its
// own page
let STK = jget('p2-stk', [], SS);
const stkSet = (d, h) => { STK[d] = h; jset('p2-stk', STK, SS); };
function stamp(h) {
  const s = history.state;
  if (s && s.d) { curD = s.d; replaceNext = false; stkSet(curD, h); return; }
  const fresh = !replaceNext;
  curD = replaceNext ? Math.max(1, curD) : curD + 1;
  replaceNext = false;
  try { history.replaceState({ d: curD }, ''); } catch (e) {}
  if (fresh) STK.length = curD;
  stkSet(curD, h);
}
const pushH = h => { curD++; try { history.pushState({ d: curD }, '', '#' + h); } catch (e) { location.hash = h; } STK.length = curD; stkSet(curD, h); curH = h; };
const replaceH = h => { if (HOST) return; try { history.replaceState({ d: curD }, '', '#' + h); } catch (e) {} stkSet(curD, h); curH = h; };
const prevH = () => STK[curD - 1];
const canBack = () => curD > 1;
// with no earlier step in this tab (a shared link), the parent takes this entry's place, so back never loops child↔parent
// a step the browser has already dropped (a long session) is replaced by the parent too
function back(parent) {
  if (!canBack()) return go(parent || 'lib', true);
  const n0 = NAV; history.back();
  setTimeout(() => { if (NAV === n0) go(parent || 'lib', true); }, 700);
}
// go to a screen; when the reader came from it a few steps ago, step back to it (its scroll and state come back too)
function backTo(h) {
  for (let d = curD - 1; d >= 1; d--) if (STK[d] === h) {
    // a browser keeps only so many steps (about fifty): a step it has dropped is opened afresh
    if (curD - d > history.length - 1) break;
    const n0 = NAV; history.go(d - curD);
    setTimeout(() => { if (NAV === n0) go(h); }, 700);
    return;
  }
  go(h);
}
const isMushafH = h => /^m\d/.test(h || '');
function route() {
  const h = deco(location.hash.slice(1));
  if (!h) return go('m' + lastPage(), true);
  // the team's own phones stay out of the anonymous count: open the app once at #nocount (and at #count to undo it)
  if (h === 'nocount' || h === 'count') { COUNT.mute(h === 'nocount'); toast(h === 'nocount' ? 'لن يُحسب هذا الجهاز في أرقام الزوار.' : 'عاد هذا الجهاز إلى أرقام الزوار.'); return go('m' + lastPage(), true); }
  if (/^(?:kids|teacher|fasl|edit)(?:\/|$)/.test(h) && !(isOff('sec-' + (/^k/.test(h) ? 'kids' : 'teacher')) && h !== 'edit')) { location.replace('/classic.html' + (h === 'edit' ? '?all=1' : '') + '#' + h); return; }
  if (!isRoute(h)) { const to = mapLive(h); return go(to && isRoute(to) ? to : 'm' + lastPage(), true); }
  if (isOff(h)) { toast('هذا القسم غير متاح حاليًا.'); return go('m' + lastPage(), true); }
  if (isSoon(secOfRoute(h)) && !/^sec-/.test(h)) return go('sec-' + secOfRoute(h), true);
  // an entry this tab already stamped (back, forward, a reload): its scroll comes back and its screen keeps its state
  const wasBack = !!(history.state && history.state.d);
  lastNavBack = wasBack;
  if (isMushafH(h)) {
    const c = MUSHAF.canon(h); if (c !== h) return go(c, true);
    // a shared ayah opened cold: its page gets an entry of its own under the popup, so «back» closes the popup first
    const mr = /^m(\d{1,3})-\d{1,3}-\d{1,3}$/.exec(h);
    if (mr && !(history.state && history.state.d) && curD === 0) {
      try { history.replaceState({ d: 1 }, '', '#m' + mr[1]); stkSet(1, 'm' + mr[1]); history.pushState({ d: 2 }, '', '#' + h); curD = 2; STK.length = 2; } catch (e) {}
    }
  }
  stamp(h);
  if (curH && !isMushafH(curH)) SCROLL[curH] = scrollY;
  const prev = curH; curH = h; NAV++;
  closeSheet(true); if ($('cover')) $('cover').remove();
  for (const r of R) {
    const m = r.re.exec(h); if (!m) continue;
    const mush = !!r.o.mushaf;
    document.documentElement.classList.toggle('in-m', mush);
    $('mpage').hidden = !mush; $('view').hidden = mush;
    themeColor();
    if (!mush && typeof MUSHAF !== 'undefined') MUSHAF.leave();
    const done = r.fn(m, h, prev);
    if (!mush) {
      const T = token();
      Promise.resolve(done).then(() => {
        if (!T()) return;
        const y = wasBack && SCROLL[h] != null ? SCROLL[h] : 0;
        if (!view().dataset.keep) window.scrollTo(0, y);
        delete view().dataset.keep;
        barWatch();
      });
    }
    return;
  }
}
const view = () => HOST || $('view');
// a few words carry the printed mushaf's own marks (another reading, the Uthmani spelling), which Vazirmatn does not
// have: a letter that wears one would vanish, so those words alone are set in a Quran font
const QMARK = /[^\s«»()]*[\u0621-\u06FF][\u06D6-\u06DB\u06DF-\u06E8\u06EA-\u06EC\u065C\u065E\u08F0-\u08F2][^\s«»()]*|[ \u00a0]?[\u06D6-\u06DB]/;
function quranMarks(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), L = [];
  while (w.nextNode()) if (QMARK.test(w.currentNode.data) && !w.currentNode.parentNode.closest('.qf')) L.push(w.currentNode);
  L.forEach(n => { const s = document.createElement('span'); s.innerHTML = esc(n.data).replace(new RegExp(QMARK, 'g'), x => `<span class="${/[\u0621-\u064A]/.test(x) ? 'qf' : 'qf qm'}">${x}</span>`); n.replaceWith(...s.childNodes); });
}
function paint(html) {
  if (HOST) return MUSHAF.paintLayer(html);
  const v = view(); v.innerHTML = html; v.dataset.ac = acOf(curH); fixLinks(v);
  // an article opens with its section, title and first line together in one frame
  const d = v.querySelector('article.doc'), H = [];
  for (let e = d && d.firstElementChild; e && e.matches('.k,h1,.hook,.meta'); e = e.nextElementSibling) H.push(e);
  if (H.length) { const f = document.createElement('header'); f.className = 'dh'; H[0].before(f); f.append(...H); }
  quranMarks(v);
  dress(v);
  return v;
}
// a screen whose data did not come: say so, and try again in place
const failHTML = (t = 'تعذّر التحميل الآن. تحقّق من الاتصال.') => `<div class="fail"><p>${t}</p><button class="more" type="button" data-retry>حاول مرة أخرى</button></div>`;

// the bar on top of every library screen: back, the title (after scrolling), extra buttons, the door to the mushaf
const toM = pg => { pg = pg || lastPage(); return `<a class="to-m" href="#m${pg}" data-to="m${pg}" aria-label="المصحف، صفحة ${AR(pg)}">${I.mushaf}<span>المصحف</span><span class="pg">${AR(pg)}</span></a>`; };
const topbar = (title, parent, extra = '', pg) => `<header class="bar" id="bar"><button class="ib" type="button" data-back="${parent || 'lib'}" aria-label="رجوع">${I.back}</button><span class="t">${esc(title)}</span>${extra}${toM(pg)}</header>`;
function barWatch() { const b = $('bar'); if (b) b.classList.toggle('scrolled', scrollY > 70); const l = $('libH'); if (l) l.classList.toggle('scrolled', scrollY > 8); }
addEventListener('scroll', barWatch, { passive: true });

// ---------- the sheet (mushaf index, surah card, reading settings) ----------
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
  $('view').inert = true; $('mpage').inert = true;
  curD++; try { history.pushState({ d: curD, sh: 1 }, ''); sheetPushed = true; STK.length = curD; stkSet(curD, '~' + curH); } catch (e) { sheetPushed = false; curD--; }
  sheetOn = true; $('toast').classList.remove('on');
  s.focus({ preventScroll: true });
  return s;
}
function closeSheet(quiet) {
  if (!sheetOn) return;
  sheetOn = false;
  const s = $('sheet'), sc = $('shScrim');
  s.classList.remove('on'); sc.classList.remove('on'); s.style.transform = '';
  $('view').inert = false; $('mpage').inert = false;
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
  $('view').inert = false; $('mpage').inert = false;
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
// size and theme, from «Aa» anywhere
const SIZES = [['s', 'صغير'], ['m', 'متوسط'], ['l', 'كبير'], ['xl', 'أكبر']], THEMES = [['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']];
const segs = (key, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, t]) => `<button type="button" data-${key}="${k}" aria-pressed="${k === cur}">${t}</button>`).join('')}</div>`;
function wirePrefs(root, again) {
  root.querySelectorAll('[data-size]').forEach(b => (b.onclick = () => { LS.set('p2-size', b.dataset.size); applyPrefs(); again(); }));
  root.querySelectorAll('[data-theme]').forEach(b => (b.onclick = () => { LS.set('p2-theme', b.dataset.theme); applyPrefs(); again(); }));
}
function settingsSheet(from) {
  const sz = LS.get('p2-size') || 'm', th = LS.get('p2-theme') || 'auto';
  const s = openSheet(`<div class="sh-h">${from ? `<button class="ib" type="button" data-idx aria-label="رجوع إلى الفهرس">${I.back}</button>` : ''}<h2>القراءة</h2><button class="ib" type="button" data-x aria-label="إغلاق">${I.x}</button></div>
    <div class="sh-b"><div class="set"><span>حجم الخط</span>${segs('size', SIZES, sz, 'حجم الخط')}</div>
    <div class="set"><span>المظهر</span>${segs('theme', THEMES, th, 'المظهر')}</div>
    <p class="set-x">«وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِنْ مُدَّكِرٍ»</p></div>`, { label: 'إعدادات القراءة' });
  s.querySelector('[data-x]').onclick = () => closeSheet();
  if (from) s.querySelector('[data-idx]').onclick = () => MUSHAF.indexSheet();
  wirePrefs(s, () => settingsSheet(from));
}

// ---------- toast ----------
let toastT = 0;
function toast(t, ms = 2800) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), ms); }

// ---------- reading preferences ----------
const darkMQ = matchMedia('(prefers-color-scheme: dark)');
function applyPrefs() {
  const d = document.documentElement, th = LS.get('p2-theme') || 'auto';
  if (th === 'dark' || (th === 'auto' && darkMQ.matches)) d.dataset.theme = 'dark'; else delete d.dataset.theme;
  const sz = LS.get('p2-size'); if (['s', 'l', 'xl'].includes(sz)) d.dataset.size = sz; else delete d.dataset.size;
  themeColor();
}
function themeColor() {
  const m = document.querySelector('meta[name="theme-color"]'), d = document.documentElement;
  if (m) m.content = d.classList.contains('in-m') ? '#FEFCF5' : d.dataset.theme === 'dark' ? '#14110D' : '#F6F1E6';
}
try { darkMQ.addEventListener('change', applyPrefs); } catch (e) {}
const seen = (h, t, k, img) => { const l = jget('p2-seen', []).filter(x => x.h !== h); l.unshift({ h, t, k, img }); jset('p2-seen', l.slice(0, 60)); };
// saving a library item (a du'a, a story, a lata'if…) next to the saved ayat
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
// a second tap on the library's mushaf door must not land on the mushaf's own bar, which has just taken its place
addEventListener('click', e => { if (performance.now() - doorAt < 700 && e.target.closest('.mp-bar')) { e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-back]');
  if (b) { e.preventDefault(); back(b.dataset.back); return; }
  if (e.target.closest('[data-aa]')) { e.preventDefault(); settingsSheet(sheetOn); return; }
  const sv = e.target.closest('[data-save-e]');
  if (sv) { e.preventDefault(); toggleSaveE(sv); return; }
  if (e.target.closest('[data-retry]')) { e.preventDefault(); if (typeof MUSHAF !== 'undefined' && e.target.closest('#mpage')) MUSHAF.retry(); else { NAV++; curH = null; route(); } return; }
  const src = e.target.closest('[data-src]');
  if (src) { e.preventDefault(); const t = document.getElementById(src.dataset.src); if (t) { const d = t.closest('details'); if (d) d.open = true; t.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); } return; }
  const sur = e.target.closest('[data-sur]');
  if (sur) SS.set('p2-sur', sur.dataset.sur);
  // a link inside the sheet replaces the sheet's own history step, so «back» from there skips the closed sheet
  const a = e.target.closest('a[href^="#"]');
  // in the mushaf, anything written opens over the page; only a page, an ayah or the library itself is a real step
  if (a && document.documentElement.classList.contains('in-m')) {
    const h = deco(a.getAttribute('href').slice(1));
    if (MUSHAF.isLayer(h) && !isOff(h)) { e.preventDefault(); MUSHAF.openLayer(h, { sheet: sheetOn, swap: a.hasAttribute('data-swap') }); return; }
    if (HOST && h === curH) { e.preventDefault(); MUSHAF.close(); return; }
  }
  if (a && sheetOn && $('sheet').contains(a)) {
    e.preventDefault();
    const h = a.getAttribute('href').slice(1);
    sheetOff();
    if (h === curH) { history.back(); return; }
    replaceNext = true; location.replace('#' + h);
    return;
  }
  // the doors (the mushaf, the library) step back when that screen is right behind
  const to = e.target.closest('a[data-to]');
  // a double tap on «المكتبة» must not land on the library's own mushaf door, which sits in the same spot
  if (to && performance.now() - doorAt < 350) { e.preventDefault(); return; }
  if (to && !e.defaultPrevented && !e.metaKey && !e.ctrlKey) { e.preventDefault(); doorAt = performance.now(); backTo(to.dataset.to); }
});
addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOn) closeSheet(); });
addEventListener('popstate', () => {
  if (history.state && history.state.d) curD = history.state.d;
  if (sheetOn) { sheetPushed = false; closeSheet(true); }
  if (typeof MUSHAF !== 'undefined') MUSHAF.onState(history.state);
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
  // the stories already read open whole, and the library goes on from the last one
  const v2 = old('qisas-v2');
  if (!LS.get('p2-seen') && v2.p) { const l = Object.keys(v2.p).filter(s => IX.story[s] && v2.p[s] && v2.p[s].done).slice(-60).map(s => ({ h: 's-' + s, t: IX.story[s].title, k: 'قصص السور' })); if (l.length) jset('p2-seen', l); }
  if (!LS.get('p2-next') && IX.story[v2.last]) jset('p2-next', { h: 's-' + v2.last, t: IX.story[v2.last].title });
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
  applyPrefs(); applyTpl();
  MUSHAF.init();
  addEventListener('hashchange', route);
  route();
  COUNT.open(!entry || /^(?:m\d|mushaf|home$|count$|nocount$)/.test(entry) ? 'app' : /^s-/.test(entry) || /^s-/.test(mapLive(entry) || '') ? 'story' : 'sec', !!known, LS.get('p2-day') || '');
  LS.set('p2-day', new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10));
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  setTimeout(() => $('boot').classList.add('off'), 120);
}
