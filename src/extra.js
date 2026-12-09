// The second wave of sections (بين الجنة والنار، دعوات القرآن، ...). One engine draws them all inside <section id="extra">:
// #<section>, #<section>/g/<group>, #<section>/e/<id>, #<section>/saved. A section's file is fetched the first time it opens.
// Sections with a special home or entry header add it in UI below. What the reader read and saved stays on this device.
const EXTRA = (() => {
'use strict';
const HUB = EXTRA_DATA; // [{ id, t, s, art, hue, n }]
const SEC = Object.fromEntries(HUB.map(x => [x.id, x]));
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TASHKEEL = /[ً-ْٰ]/;
const ayahLabel = a => {
  const [f, t] = String(a).split('-').map(Number);
  if (!t) return 'الآية ' + AR(f);
  return t === f + 1 ? `الآيتان ${AR(f)} و${AR(t)}` : `الآيات ${AR(f)} إلى ${AR(t)}`;
};
const prose = t => esc(t).replace(/«([^»]*)»/g, (m, q) => TASHKEEL.test(q) ? `<span class="x-v">«${q}»</span>` : m);
const paras = t => t.split(/\n\n+/).map(p => `<p>${prose(p)}</p>`).join('');
const fold = t => String(t).replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

// ---------- saved state (this device only) ----------
const KEY = 'qisas-extra-v1';
const st = { read: {}, saved: [] };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const saveNow = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
addEventListener('pagehide', saveNow);
const key = (s, id) => s + '/' + id;
const isRead = (s, id) => !!st.read[key(s, id)];
const isSaved = (s, id) => st.saved.includes(key(s, id));

// ---------- content ----------
const data = {};
function load(s) {
  if (!data[s]) data[s] = fetch(`extra/${s}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    d.byId = Object.fromEntries(d.items.map((e, n) => [e.id, Object.assign(e, { n })]));
    d.group = Object.fromEntries(d.groups.map(([k, t, h, line]) => [k, { k, t, h, line }]));
    return d;
  }).catch(e => { delete data[s]; throw e; });
  return data[s];
}

// ---------- icons ----------
const I = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4h11v16l-5.5-4-5.5 4z"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6h14v-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h5.5A2.5 2.5 0 0113 7v13a2 2 0 00-2-2H5zM19 4.5h-5.5A2.5 2.5 0 0011 7v13a2 2 0 012-2h6z"/></svg>',
  swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h12M15 3l4 4-4 4M17 17H5M9 13l-4 4 4 4"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19l7-7"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.6 3-5.6 3.6-9.3 2.4 1.3 3.4 3.6 3.4 5.3 1-.6 1.6-1.7 1.8-3 2.2 1.8 4.2 4.3 4.2 7 0 3.6-2.6 6.2-6.5 6.2z"/></svg>',
  scale: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M7 20h10M4 7h16"/><path d="M6.5 7L4 13a3 3 0 005 0zM17.5 7L15 13a3 3 0 005 0z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/></svg>',
};
const person = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>';
const people = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M3.5 19.5c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5M14.5 14.6c.6-.2 1.3-.3 2-.3 2.4 0 4 1.4 4.5 4.2"/></svg>';
const pin = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';
const paw = '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="16" rx="4.5" ry="3.6"/><circle cx="6" cy="10.5" r="1.8"/><circle cx="9.5" cy="6.5" r="1.8"/><circle cx="14.5" cy="6.5" r="1.8"/><circle cx="18" cy="10.5" r="1.8"/></svg>';
const GI = { jannah: I.leaf, nar: I.flame, bayn: I.scale, rijal: person, nisa: person, jamaat: people, qisas: paw, amthal: I.spark, ayat: I.leaf, haram: pin, arab: pin, sham: pin, ghayb: pin };
const gIcon = g => GI[g] || I.spark;

// ---------- pieces ----------
let root, ctx = { confetti: () => {}, toast: () => {} };
const hue = h => `--h:${h}`;
function card(s, d, e, noKind) {
  const g = d.group[e.g];
  return `<a class="x-item${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)}">
    ${picSrc('x-' + s + '-' + e.id) ? `<span class="x-item-ic x-item-pic"><img src="${picSrc('x-' + s + '-' + e.id)}" alt="" loading="lazy" decoding="async"></span>` : `<span class="x-item-ic">${gIcon(e.g)}</span>`}
    <span class="x-item-in">${noKind ? '' : `<span class="x-item-k">${esc(g.t)}</span>`}<span class="x-item-t">${esc(e.t)}</span>${e.h ? `<span class="x-item-h">${esc(e.h)}</span>` : ''}</span>
    ${isSaved(s, e.id) ? `<span class="x-item-saved" aria-label="محفوظ">${I.save}</span>` : ''}</a>`;
}
const head = (title, sub, back) => `<div class="x-top"><a class="round" href="${back}" aria-label="رجوع">${I.back}</a></div>
  <h1 class="x-h1">${title}</h1>${sub ? `<p class="x-sub">${sub}</p>` : ''}`;
const loading = () => '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
const failed = () => `<div class="x-empty"><p>ما قدرنا نجيب المحتوى. تأكد من النت وجرّب مرة ثانية.</p><button class="btn ghost small" type="button" data-reload>جرّب مرة ثانية</button></div>`;
const draftNote = '<p class="x-note">هذا القسم مسودة، ولسه ما راجعه مختص شرعي. تحت كل موضوع أسماء الكتب اللي أخذنا منها ونص كلامهم.</p>';

function hero(s, d) {
  const S = SEC[s];
  const read = d.items.filter(e => isRead(s, e.id)).length;
  return `<div class="x-hero" style="${hue(S.hue)}">${artSVG(S.art, 'sec-' + s)}<span class="x-hero-shade"></span>
    <div class="x-hero-in"><a class="round" href="${S.ulum ? '#ulum' : '#sections'}" aria-label="${S.ulum ? 'علوم القرآن' : 'الأقسام'}">${I.back}</a>
      <h1>${esc(S.t)}</h1><p>${esc(S.s)}</p>
      <span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(d.items.length)} ${S.unit || 'موضوع'}`}</span></div></div>`;
}
const searchBox = () => `<label class="x-search">${I.search}<input id="xQ" type="search" placeholder="دوّر: كلمة أو آية أو فكرة" autocomplete="off" enterkeyhint="search"></label><div id="xRes"></div>`;
function wireSearch(s, d) {
  const q = $('xQ'); if (!q) return;
  q.oninput = () => {
    const w = fold(q.value.trim());
    $('xMain').hidden = !!w;
    if (!w) { $('xRes').innerHTML = ''; return; }
    const hits = d.items.filter(e => fold(e.t + ' ' + e.h + ' ' + e.b + ' ' + e.v.map(v => v.q).join(' ')).includes(w));
    $('xRes').innerHTML = hits.length ? `<div class="x-list">${hits.map(e => card(s, d, e)).join('')}</div>` : '<div class="x-empty"><p>ما لقينا شي بهالكلمة. جرّب كلمة ثانية.</p></div>';
  };
}
const savedLink = (s) => { const n = st.saved.filter(k => k.startsWith(s + '/')).length; return n ? `<a class="x-saved-link" href="#${s}/saved">${I.save}محفوظاتك (${AR(n)})</a>` : ''; };

// ---------- section homes ----------
const UI = {};
// بين الجنة والنار: start with the bayn entries, then each topic as a row with its two sides facing each other.
UI.akhira = {
  home(s, d) {
    const read = d.items.filter(e => isRead(s, e.id)).length;
    const top = `<div class="x-ak-hero"><span class="x-ak-j"></span><span class="x-ak-n"></span><span class="x-ak-line"></span>
      <div class="x-hero-in"><a class="round" href="#sections" aria-label="الأقسام">${I.back}</a>
        <p class="x-ak-k">${I.scale}بين الرجاء والخوف</p><h1>بين الجنة والنار</h1>
        <p>كل ما وصف القرآن من الجنة والنار، موضوع موضوع، وكل وصف معه مقابله.</p>
        <span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(d.items.length)} موضوع`}</span></div></div>`;
    const bayn = d.items.filter(e => e.g === 'bayn');
    const topics = [];
    for (const e of d.items) if (e.g !== 'bayn' && !topics.includes(e.topic)) topics.push(e.topic);
    const side = (t, g) => d.items.find(e => e.topic === t && e.g === g);
    const half = (e, g) => e ? `<a class="x-half ${g}${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(d.group[g].h)}"><span class="x-half-t">${esc(e.t)}</span></a>` : `<span class="x-half none"></span>`;
    return `${top}${searchBox()}<div id="xMain">
      <h2 class="x-h2">${I.scale}ابدأ من هنا</h2><p class="x-sub">القرآن ما يذكر الجنة إلا وتحسّ بالنار قريبة، ولا يذكر النار إلا والجنة تناديك. هذي المواضيع تجمع الطرفين.</p>
      <div class="x-list">${bayn.map(e => card(s, d, e)).join('')}</div>
      <div class="x-scale-head"><span class="jannah" style="${hue(d.group.jannah.h)}">${I.leaf}الجنة</span><span class="nar" style="${hue(d.group.nar.h)}">${I.flame}النار</span></div>
      <div class="x-scale">${topics.map(t => `<div class="x-row">${half(side(t, 'jannah'), 'jannah')}${half(side(t, 'nar'), 'nar')}</div>`).join('')}</div>
      ${d.ayat ? `<a class="x-ayat-link" href="#${s}/ayat">${I.book}<span><b>كل آيات الجنة والنار</b><small>${AR(d.ayat)} آية بترتيب المصحف</small></span>${I.chev}</a>` : ''}
      ${savedLink(s)}${draftNote}</div>`;
  },
  // At the end of an entry: the same topic on the other side.
  after(s, d, e) {
    const o = e.g === 'jannah' ? 'nar' : e.g === 'nar' ? 'jannah' : null;
    const x = o && d.items.find(y => y.topic === e.topic && y.g === o);
    if (!x) return '';
    return `<a class="x-other ${o}" href="#${s}/e/${x.id}" style="${hue(d.group[o].h)}"><span class="x-other-ic">${gIcon(o)}</span><span><span class="x-other-k">وفي المقابل، في ${o === 'nar' ? 'النار' : 'الجنة'}</span><span class="x-other-t">${esc(x.t)}</span></span>${I.chev}</a>`;
  },
};
// دعوات القرآن: who said it and when to say it, above the du'a.
UI.duas = {
  head: (s, d, e) => `<div class="x-meta"><span><small>مين دعا به</small><b>${esc(e.who)}</b></span><span><small>متى تدعي فيه</small><b>${esc(e.when)}</b></span></div>`,
};
// ليش سُمّيت السورة كذا: every surah as a tile in mushaf order, its names above the entry.
UI.names = {
  home(s, d) {
    const tile = e => `<a class="x-sura${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}"><span class="x-sura-n">${AR(e.s)}</span><b>${esc(e.names[0])}</b>${e.names.length === 2 ? '<small>لها اسمين</small>' : e.names.length > 2 ? `<small>${AR(e.names.length)} ${e.names.length > 10 ? 'اسم' : 'أسماء'}</small>` : ''}</a>`;
    const used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
    return `${hero(s, d)}${searchBox()}<div id="xMain">${used.map(([k, t, h]) => `<h2 class="x-h2" style="${hue(h)}">${esc(t)}</h2><div class="x-suras" style="${hue(h)}">${d.items.filter(e => e.g === k).map(tile).join('')}</div>`).join('')}${savedLink(s)}${draftNote}</div>`;
  },
  head: (s, d, e) => `<div class="x-names"><small>${e.names.length > 1 ? 'أسماؤها' : 'اسمها'}</small>${e.names.map((n, i) => `<span class="${i ? '' : 'main'}">${esc(n)}</span>`).join('')}</div>`,
};
// آية لموقفك: the home is a picker of feelings (one button each), grouped; the entry opens with all its verses.
UI.mawqif = {
  home(s, d) {
    const used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
    return `${hero(s, d)}${searchBox()}<div id="xMain"><h2 class="x-h2">${esc(SEC[s].ask)}</h2>
      ${used.map(([k, t, h]) => `<h3 class="x-h3" style="${hue(h)}">${esc(t)}</h3><div class="x-feels" style="${hue(h)}">${d.items.filter(e => e.g === k).map(e => `<a class="x-feel${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}">${esc(e.feel || e.t)}</a>`).join('')}</div>`).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  head: (s, d, e) => e.feel ? `<p class="x-feel-head">إذا كنت: <b>${esc(e.feel)}</b></p>` : '',
};
// شخصيات بلا أسماء: how the Quran calls them, above the story. حيوانات القرآن: the animal's name.
UI.people = { head: (s, d, e) => e.known ? `<div class="x-meta one"><span><small>كيف ذكره القرآن</small><b>${esc(e.known)}</b></span></div>` : '' };
UI.animals = { head: (s, d, e) => e.animal ? `<div class="x-meta one"><span><small>الحيوان</small><b>${esc(e.animal)}</b></span></div>` : '' };
// أماكن القرآن: an offline map with a pin per place (a dashed ring where the place is disputed), region buttons to zoom,
// and the usual lists below. Each entry opens with a small map around its pin.
const CERT = { thabit: 'موقعه معروف', taqribi: 'موقعه تقريبي', khilaf: 'مختلف في موقعه' };
const REGIONS = [['الكل', null], ['مكة وما حولها', [38.4, 41.6, 20, 23.2]], ['الحجاز واليمن', [36, 52, 12, 27]], ['الشام ومصر وسيناء', [28.5, 39.5, 26.5, 34.5]], ['العراق والجزيرة', [38, 50, 28, 38]]];
const mapXY = (m, lon, lat) => [(lon - m.box.w) * m.k * m.s, (m.box.n - lat) * m.s];
function mapSVG(m, pins, vb, cls) {
  return `<svg class="x-map-svg ${cls || ''}" viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="خريطة">
    <rect x="-50" y="-50" width="${m.w + 100}" height="${m.h + 100}" class="x-map-sea"/><path d="${m.land}" class="x-map-land"/><path d="${m.borders}" class="x-map-border"/>
    ${pins}</svg>`;
}
const regionVB = (m, r) => { if (!r) return [0, 0, m.w, m.h]; const [x1, y1] = mapXY(m, r[0], r[3]), [x2, y2] = mapXY(m, r[1], r[2]); return [x1, y1, x2 - x1, y2 - y1]; };
UI.places = {
  home(s, d) {
    const m = d.map; if (!m) return defaultHome(s, d);
    const pins = d.items.map(e => { const [x, y] = mapXY(m, e.lon, e.lat), g = d.group[e.g];
      return `<a class="x-pin ${e.cert}" href="#${s}/e/${e.id}" data-id="${e.id}" style="${hue(g.h)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" aria-label="${esc(e.t)}"><circle class="x-pin-ring" r="9"/><circle class="x-pin-dot" r="4.5"/></a>`; }).join('');
    const top = `<div class="x-map" id="xMap">${mapSVG(m, pins, regionVB(m, null))}</div><div class="x-map-card" id="xPin" hidden></div>
      <div class="x-regions">${REGIONS.map(([t], i) => `<button class="x-region${i ? '' : ' on'}" type="button" data-r="${i}">${t}</button>`).join('')}</div>
      <p class="x-map-key"><span><i class="thabit"></i>موقعه معروف</span><span><i class="taqribi"></i>تقريبي</span><span><i class="khilaf"></i>مختلف فيه</span></p>`;
    return defaultHome(s, d, top);
  },
  wire(s, d) {
    const m = d.map, box = $('xMap'); if (!m || !box) return;
    const svg = box.querySelector('svg'), card = $('xPin');
    // pins keep the same size on screen whatever the zoom: viewBox units per screen pixel, times a base size
    const size = vb => { const z = vb[2] / (svg.clientWidth || 360) * 1.25; svg.querySelectorAll('.x-pin').forEach(p => { const t = p.getAttribute('transform').replace(/ scale\([^)]*\)/, ''); p.setAttribute('transform', `${t} scale(${z.toFixed(3)})`); }); };
    let cur = regionVB(m, null), anim = 0;
    const go = to => { cancelAnimationFrame(anim); const from = cur.slice(), t0 = performance.now(), D = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450;
      const step = t => { const k = D ? Math.min(1, (t - t0) / D) : 1, e = 1 - Math.pow(1 - k, 3); cur = from.map((v, i) => v + (to[i] - v) * e); svg.setAttribute('viewBox', cur.join(' ')); size(cur); if (k < 1) anim = requestAnimationFrame(step); };
      anim = requestAnimationFrame(step); };
    size(cur);
    root.querySelectorAll('.x-region').forEach(b => b.onclick = () => { root.querySelectorAll('.x-region').forEach(x => x.classList.toggle('on', x === b)); card.hidden = true; go(regionVB(m, REGIONS[+b.dataset.r][1])); });
    // Pins closer than a fingertip on screen (the Kaaba, the Maqam and the Haram) open together as a short list.
    const one = e => { const g = d.group[e.g]; return `<a href="#${s}/e/${e.id}" style="${hue(g.h)}"><span class="x-map-card-k">${esc(g.t)} · ${CERT[e.cert]}</span><b>${esc(e.t)}</b><small>${esc(e.where)}</small>${I.chev}</a>`; };
    svg.querySelectorAll('.x-pin').forEach(p => p.onclick = ev => { ev.preventDefault();
      const r0 = p.getBoundingClientRect(), near = [...svg.querySelectorAll('.x-pin')].filter(q => { const r = q.getBoundingClientRect(); return Math.hypot(r.x - r0.x, r.y - r0.y) < 16; });
      svg.querySelectorAll('.x-pin.on').forEach(x => x.classList.remove('on')); near.forEach(q => q.classList.add('on'));
      card.hidden = false; card.innerHTML = near.map(q => one(d.byId[q.dataset.id])).join(''); });
  },
  head(s, d, e) {
    const m = d.map; if (!m) return '';
    const [x, y] = mapXY(m, e.lon, e.lat), w = 160, h = 110;
    return `<div class="x-place"><div class="x-place-map">${mapSVG(m, `<g class="x-pin ${e.cert} on" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(1.1)"><circle class="x-pin-ring" r="9"/><circle class="x-pin-dot" r="4.5"/></g>`, [x - w / 2, y - h / 2, w, h], 'small')}</div>
      <div class="x-place-in"><small>${CERT[e.cert]}</small><b>${esc(e.where)}</b></div></div>`;
  },
};
// The default home: groups, each a list of cards.
// With many groups, a grid of chips on top jumps to each one.
function defaultHome(s, d, top = '') {
  const used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
  const chips = used.length > 3 ? `<h2 class="x-h2">${esc(SEC[s].ask || 'اختر')}</h2><div class="x-chips">${used.map(([k, t, h]) => `<a class="x-chip" href="#${s}" data-g="${k}" style="${hue(h)}"><b>${esc(t)}</b><span>${AR(d.items.filter(e => e.g === k).length)}</span></a>`).join('')}</div>` : '';
  return `${hero(s, d)}${top}${searchBox()}<div id="xMain">${chips}${used.map(([k, t, h, line]) => {
    const list = d.items.filter(e => e.g === k);
    return `<h2 class="x-h2" id="xg-${k}" style="${hue(h)}"><span class="x-h2-ic">${gIcon(k)}</span>${esc(t)}<small>${esc(line || '')}</small></h2><div class="x-list">${list.map(e => card(s, d, e, true)).join('')}</div>`;
  }).join('')}${savedLink(s)}${draftNote}</div>`;
}

// ---------- entry ----------
function versesBlock(d, e) {
  if (!e.v.length) return '';
  const one = v => `<figure class="x-verse"><blockquote>${esc(v.q)}</blockquote><figcaption>سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption></figure>`;
  const shown = e.v.slice(0, 2), rest = e.v.slice(2);
  return `<div class="x-verses">${shown.map(one).join('')}${rest.length ? `<details class="x-more"><summary>كل آيات الموضوع (${AR(e.v.length)})</summary>${rest.map(one).join('')}</details>` : ''}</div>`;
}
let from = {};
function entryScreen(s, d, id) {
  const e = d.byId[id]; if (!e) return notFound(s);
  const g = d.group[e.g]; const back = from[s] || '#' + s;
  const sameGroup = d.items.filter(x => x.g === e.g);
  const k = sameGroup.indexOf(e); const next = sameGroup[k + 1], prev = sameGroup[k - 1];
  const U = UI[s] || {};
  root.innerHTML = `<article class="x-entry" style="${hue(g.h)}">
    <div class="x-top"><a class="round" href="${back}" aria-label="رجوع">${I.back}</a>
      <span class="x-top-act"><button class="round" id="xSave" type="button" aria-pressed="${isSaved(s, id)}" aria-label="احفظ">${I.save}</button><button class="round" id="xShare" type="button" aria-label="شارك">${I.share}</button></span></div>
    <a class="x-kind" href="#${s}">${gIcon(e.g)}${esc(SEC[s].t)} · ${esc(g.t)}</a>
    <h1 class="x-title">${prose(e.t)}</h1>
    ${e.h ? `<p class="x-lead">${esc(e.h)}</p>` : ''}
    ${picHTML('x-' + s + '-' + e.id, e.t, 'x-pic')}
    ${U.head ? U.head(s, d, e) : ''}
    ${U.verses ? U.verses(s, d, e) : versesBlock(d, e)}
    ${U.mid ? U.mid(s, d, e) : ''}
    ${e.hd && U.hdFirst ? hadithBlock(e) : ''}
    <div class="x-body">${paras(e.b)}</div>
    ${e.hd && !U.hdFirst ? hadithBlock(e) : ''}
    ${U.after ? U.after(s, d, e) : ''}
    <details class="x-src"><summary>${I.book}<span>من وين أخذناه؟ <b>${[...new Set([...(e.hd || []), ...e.src].map(x => x.n.split('،')[0]))].map(esc).join('، و')}</b></span></summary>
      ${(e.hd || []).map(x => `<p class="x-src-q"><b>${esc(x.n)}، ${esc(x.k)}${x.g ? '، ' + esc(x.g) : ''}</b>«${esc(x.q)}»</p>`).join('')}${e.src.map(x => `<p class="x-src-q"><b>${esc(x.n)}</b>«${esc(x.q)}»</p>`).join('')}
      <p class="x-src-note">هذا نص كلامهم كما هو في الكتاب، وفوق شرحناه بكلامنا. المحتوى مسودة وما راجعه مختص شرعي للحين.</p></details>
    <div class="x-after">
      ${next ? `<a class="x-next" href="#${s}/e/${next.id}"><span class="x-next-k">اللي بعده في «${esc(g.t)}»</span><span class="x-next-t">${esc(next.t)}</span>${I.chev}</a>` : ''}
      <div class="x-pager">${prev ? `<a class="btn ghost small" href="#${s}/e/${prev.id}">${I.back}اللي قبله</a>` : '<span></span>'}<a class="btn ghost small" href="#${s}">كل المواضيع</a></div>
    </div></article>`;
  if (!isRead(s, id)) {
    st.read[key(s, id)] = 1; save();
    const n = d.items.filter(x => isRead(s, x.id)).length;
    if (n === d.items.length) setTimeout(() => { ctx.toast(`خلّصت «${SEC[s].t}» كله، ما شاء الله`); ctx.confetti(['#E4572E', '#FFB547', '#2EC4B6', '#5B8DEF']); }, 900);
  }
  if (U.wireEntry) U.wireEntry(s, d, e);
  $('xSave').onclick = () => {
    const on = !isSaved(s, id), kk = key(s, id);
    st.saved = on ? [kk, ...st.saved] : st.saved.filter(x => x !== kk); save();
    $('xSave').setAttribute('aria-pressed', String(on));
    ctx.toast(on ? 'حفظناه لك' : 'شلناه من محفوظاتك');
  };
  $('xShare').onclick = async () => {
    const text = `${e.t}\n\n${e.v.slice(0, 3).map(v => `«${v.q}» (${d.names[v.s - 1]} ${v.a})`).join('\n')}\n\n${e.b}\n\nالمصدر: ${[...new Set(e.src.map(x => x.n))].join('، ')}`;
    if (typeof SHARE !== 'undefined') { const v = e.v[0]; return SHARE.open({ k: 'note', label: SEC[s].t, title: e.t, text: e.amal ? `${e.amal} ← ${e.ajr}\n\n${SHARE.excerpt(e.b)}` : SHARE.excerpt(e.b), at: v ? { s: v.s, a: v.a, q: v.q } : null, num: v ? v.s : null, link: `${s}/e/${id}`, src: [...new Set(e.src.map(x => x.n))].join('، '), id: 'x' + s + id, plain: { title: e.t, text } }); }
    try { if (navigator.share) await navigator.share({ title: e.t, text }); else { await navigator.clipboard.writeText(text); ctx.toast('نسخناه، الصقه وين ما تبي'); } } catch (err) {}
  };
}
// A hadith from the two Sahihs (or, in ذو الفضل العظيم, a Sunan hadith with its grade), as its own quiet card under the story.
const hadithBlock = e => e.hd.map(x => `<figure class="x-hadith"><span class="x-hadith-k">${I.book}في ${esc(x.n)} · ${esc(x.k)}</span><blockquote>«${esc(x.q)}»</blockquote>${x.g ? `<small class="x-hadith-g">${esc(x.g)}</small>` : ''}</figure>`).join('');
function savedScreen(s, d) {
  const list = st.saved.filter(k => k.startsWith(s + '/')).map(k => d.byId[k.slice(s.length + 1)]).filter(Boolean);
  root.innerHTML = head('محفوظاتك', SEC[s].t, '#' + s) + (list.length ? `<div class="x-list">${list.map(e => card(s, d, e)).join('')}</div>` : '<div class="x-empty"><p>ما حفظت شي للحين.</p></div>');
}
// All the verses of a section (بين الجنة والنار): by surah, filtered by side, each linked to the entry that explains it.
const ayatData = {};
async function ayatScreen(s, d, side) {
  const all = await (ayatData[s] ||= fetch(`extra/${s}-ayat.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete ayatData[s]; throw e; }));
  if (decodeURIComponent(location.hash.slice(1)) !== `${s}/ayat${side ? '/' + side : ''}`) return;
  const sides = d.groups.filter(([k]) => all.items.some(v => v.g === k));
  const list = side ? all.items.filter(v => v.g === side) : all.items;
  const bySurah = [];
  for (const v of list) { const last = bySurah[bySurah.length - 1]; if (last && last.s === v.s) last.v.push(v); else bySurah.push({ s: v.s, v: [v] }); }
  const one = v => { const g = d.group[v.g]; const e = v.e && d.byId[v.e];
    return `<figure class="x-ayah" style="${hue(g.h)}"><blockquote>${esc(v.t)} <span class="x-ayah-n">${AR(v.a)}</span></blockquote>
      <figcaption><span class="x-ayah-g">${gIcon(v.g)}${esc(g.t)}</span>${e ? `<a href="#${s}/e/${e.id}">${esc(e.t)}${I.chev}</a>` : ''}</figcaption></figure>`; };
  root.innerHTML = `${head('كل آيات ' + esc(SEC[s].t), `${AR(list.length)} آية بترتيب المصحف، وتحت كل آية الموضوع اللي يشرحها إذا كتبنا عنها.`, '#' + s)}
    <div class="x-tabs" role="tablist"><a class="x-tab${side ? '' : ' on'}" href="#${s}/ayat">الكل <small>${AR(all.items.length)}</small></a>${sides.map(([k, t, h]) => `<a class="x-tab${side === k ? ' on' : ''}" href="#${s}/ayat/${k}" style="${hue(h)}">${esc(t)} <small>${AR(all.items.filter(v => v.g === k).length)}</small></a>`).join('')}</div>
    ${bySurah.map(b => `<h2 class="x-h2 x-ayat-s">سورة ${d.names[b.s - 1]}<small>${AR(b.v.length)}</small></h2>${b.v.map(one).join('')}`).join('')}`;
  const on = root.querySelector('.x-tab.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function notFound(s) { root.innerHTML = head('ما لقيناه', 'يمكن الرابط قديم.', '#' + (s || 'sections')); }

// ---------- اختبار المفردات الصعبة: a quiz over a bank of words ----------
// #<s> home (start a round, review misses, browse by surah), #<s>/play[/miss] a round of ten, #<s>/e/<id> one word's card.
const QN = 10;
const gh = () => (st.gh ||= {}); // id -> 1 (got it right last time) or 0 (missed it)
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const markWord = (e, cls = 'x-gw') => esc(e.q).replace(esc(e.w), `<mark class="${cls}">${esc(e.w)}</mark>`);
const ghSrc = e => `<details class="x-src"><summary>${I.book}<span>من وين أخذناه؟ <b>${[...new Set(e.src.map(x => x.n.split('،')[0]))].map(esc).join('، و')}</b></span></summary>${e.src.map(x => `<p class="x-src-q"><b>${esc(x.n)}</b>«${esc(x.q)}»</p>`).join('')}</details>`;
function quizHome(s, d) {
  const g = gh(), known = d.items.filter(e => g[e.id] === 1).length, miss = d.items.filter(e => g[e.id] === 0).length;
  const bySurah = []; for (const e of d.items) { const b = bySurah[bySurah.length - 1]; if (b && b.s === e.s) b.v.push(e); else bySurah.push({ s: e.s, v: [e] }); }
  root.innerHTML = `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${known ? `عرفت ${AR(known)} من ${AR(d.items.length)}` : `${AR(d.items.length)} كلمة`}</span>`)}
    <div class="x-qhome"><a class="btn primary x-qgo" href="#${s}/play">${known || miss ? 'جولة جديدة' : 'يلا نبدأ'}: ${AR(QN)} كلمات</a>
      ${miss ? `<a class="btn ghost x-qgo" href="#${s}/play/miss">راجع اللي غلطت فيها (${AR(miss)})</a>` : ''}
      <p class="x-sub">يطلع لك جزء من آية فيه كلمة ملوّنة، واختر معناها. بعد كل جواب نشرح لك الكلمة من كتب التفسير.</p></div>
    ${searchBox()}<div id="xMain"><h2 class="x-h2">${I.book}كل الكلمات سورة سورة</h2>
    ${bySurah.map(b => `<h3 class="x-h3">سورة ${d.names[b.s - 1]}</h3><div class="x-words">${b.v.map(e => `<a class="x-word${g[e.id] === 1 ? ' ok' : g[e.id] === 0 ? ' no' : ''}" href="#${s}/e/${e.id}">${esc(e.w)}</a>`).join('')}</div>`).join('')}
    ${draftNote}</div>`;
  const qi = $('xQ'); qi.oninput = () => { const w = fold(qi.value.trim()); $('xMain').hidden = !!w;
    const hits = w ? d.items.filter(e => fold(e.w + ' ' + e.r + ' ' + e.q).includes(w)) : [];
    $('xRes').innerHTML = !w ? '' : hits.length ? `<div class="x-words">${hits.map(e => `<a class="x-word" href="#${s}/e/${e.id}">${esc(e.w)}</a>`).join('')}</div>` : '<div class="x-empty"><p>ما لقينا هالكلمة. جرّب كلمة ثانية.</p></div>'; };
}
let G = null;
function quizPlay(s, d, miss) {
  const g = gh();
  let pool = miss ? d.items.filter(e => g[e.id] === 0) : d.items.filter(e => g[e.id] !== 1);
  if (pool.length < QN && !miss) pool = pool.concat(shuffle(d.items.filter(e => g[e.id] === 1)).slice(0, QN - pool.length));
  if (!pool.length) { location.hash = '#' + s; return; }
  G = { s, qs: shuffle(pool).slice(0, QN).map(e => ({ e, opts: shuffle([e.r, ...e.x]) })), i: 0, score: 0, miss };
  quizQ(d);
}
function quizQ(d) {
  const { s } = G, Q = G.qs[G.i], e = Q.e;
  root.innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a><span class="x-qcount">${AR(G.i + 1)} من ${AR(G.qs.length)}</span></div>
    <div class="x-qbar">${G.qs.map((x, i) => `<i class="${i < G.i ? (x.ok ? 'ok' : 'no') : i === G.i ? 'on' : ''}"></i>`).join('')}</div>
    <figure class="x-qverse"><blockquote>${markWord(e)}</blockquote><figcaption>سورة ${d.names[e.s - 1]} · ${ayahLabel(e.a)}</figcaption></figure>
    <h2 class="x-qask">وش معنى «${esc(e.w)}»؟</h2>
    <div class="x-opts">${Q.opts.map((o, k) => `<button class="x-opt" type="button" data-k="${k}">${esc(o)}</button>`).join('')}</div>
    <div id="xFb"></div>`;
  root.querySelectorAll('.x-opt').forEach(b => b.onclick = () => {
    if (Q.done) return; Q.done = true;
    const pick = Q.opts[+b.dataset.k], ok = pick === e.r; Q.ok = ok; if (ok) G.score++;
    gh()[e.id] = ok ? 1 : 0; save();
    root.querySelectorAll('.x-opt').forEach(x => { x.disabled = true; const o = Q.opts[+x.dataset.k]; if (o === e.r) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    const last = G.i === G.qs.length - 1;
    $('xFb').innerHTML = `<div class="x-fb ${ok ? 'ok' : 'no'}"><p class="x-fb-k">${ok ? 'صح، ما شاء الله' : 'لا، المعنى الصحيح:'}</p><p class="x-fb-r">«${esc(e.w)}»: ${esc(e.r)}</p><p>${prose(e.d)}</p>${ghSrc(e)}</div>
      <button class="btn primary x-qnext" type="button" id="xNext">${last ? 'شوف نتيجتك' : 'الكلمة اللي بعدها'}</button>`;
    $('xNext').onclick = () => { if (last) quizEnd(d); else { G.i++; quizQ(d); scrollTo(0, 0); } };
    $('xFb').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
}
function quizEnd(d) {
  const { s, score } = G, n = G.qs.length, missed = G.qs.filter(x => !x.ok).map(x => x.e);
  const line = score === n ? 'كاملة! ما شاء الله عليك' : score >= n * 0.7 ? 'ممتاز، قريب من الكمال' : score >= n * 0.4 ? 'بداية حلوة، وكل جولة تثبّت كلمات أكثر' : 'عادي، هذي كلمات صعبة فعلًا. راجعها وارجع لها';
  root.innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <div class="x-qend"><p class="x-qend-n">${AR(score)}<span>/${AR(n)}</span></p><h2>${line}</h2></div>
    ${missed.length ? `<h3 class="x-h3">راجع هالكلمات</h3><div class="x-words">${missed.map(e => `<a class="x-word no" href="#${s}/e/${e.id}">${esc(e.w)}</a>`).join('')}</div>` : ''}
    <div class="x-qhome"><a class="btn primary x-qgo" href="#${s}/play" id="xAgain">جولة ثانية</a><a class="btn ghost x-qgo" href="#${s}">رجوع للكلمات</a></div>`;
  if (score === n) ctx.confetti(['#7B61FF', '#FFB547', '#2EC4B6', '#E4572E']);
  $('xAgain').onclick = ev => { ev.preventDefault(); quizPlay(s, d, false); };
}
function quizCard(s, d, id) {
  const e = d.byId[id]; if (!e) return notFound(s);
  const k = d.items.indexOf(e), next = d.items[k + 1], prev = d.items[k - 1], g = gh();
  root.innerHTML = `<article class="x-entry"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <a class="x-kind" href="#${s}">${I.book}${esc(SEC[s].t)}</a>
    <h1 class="x-title x-gword">${esc(e.w)}</h1><p class="x-lead">${esc(e.r)}</p>
    <figure class="x-qverse"><blockquote>${markWord(e)}</blockquote><figcaption>سورة ${d.names[e.s - 1]} · ${ayahLabel(e.a)}</figcaption></figure>
    <div class="x-body"><p>${prose(e.d)}</p></div>${ghSrc(e)}
    ${g[e.id] === 0 ? '<p class="x-note">غلطت فيها آخر مرة، وبتطلع لك في المراجعة.</p>' : ''}
    <div class="x-after"><div class="x-pager">${prev ? `<a class="btn ghost small" href="#${s}/e/${prev.id}">${I.back}اللي قبلها</a>` : '<span></span>'}${next ? `<a class="btn ghost small" href="#${s}/e/${next.id}">اللي بعدها${I.next}</a>` : ''}</div></div></article>`;
}

// ---------- glue ----------
const owns = h => !!SEC[h.split('/')[0]];
const deep = h => h.split('/').length > 1;
async function show(h, c) {
  ctx = Object.assign(ctx, c || {});
  root = $('extra'); root.style.setProperty('--h', SEC[h.split('/')[0]].hue);
  const [s, kind, id] = h.split('/');
  if (kind !== 'e') from[s] = '#' + h;
  if (SEC[s].kind === 'hub') { root.innerHTML = UI[s].home(s); if (UI[s].wire) UI[s].wire(s); document.title = SEC[s].t; return; }
  root.innerHTML = loading();
  let d;
  try { d = await load(s); } catch (e) { root.innerHTML = failed(); return; }
  if (decodeURIComponent(location.hash.slice(1)) !== h) return;
  if (UI[s] && UI[s].route && UI[s].route(s, d, kind, id)) { document.title = SEC[s].t; return; }
  if (d.quiz) { if (kind === 'play') quizPlay(s, d, id === 'miss'); else if (kind === 'e') quizCard(s, d, id); else quizHome(s, d); document.title = SEC[s].t; return; }
  if (kind === 'e') entryScreen(s, d, id);
  else if (kind === 'saved') savedScreen(s, d);
  else if (kind === 'ayat' && d.ayat) { try { await ayatScreen(s, d, id); } catch (e) { root.innerHTML = failed(); return; } }
  else {
    root.innerHTML = (UI[s] && UI[s].home ? UI[s].home : defaultHome)(s, d); wireSearch(s, d);
    if (UI[s] && UI[s].wire) UI[s].wire(s, d);
    root.querySelectorAll('.x-chip[data-g]').forEach(a => a.onclick = ev => { ev.preventDefault(); const t = $('xg-' + a.dataset.g); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }
  document.title = SEC[s].t;
}
// ---------- the film stages (every animated scene of the app uses these) ----------
// A stage reads like the app, right to left: a tap on its left side goes to the next shot, on its right side back to the
// one before, in the middle it pauses. A sideways swipe and the arrow keys do the same. Two faint arrows at the edges
// show it for a moment at the start (and on hover with a mouse).
const CHEV = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
function stageNav(st, { next, prev, toggle }) {
  if (!st) return;
  // Arabic reads right to left, so the next shot is on the left; a left-to-right page (English) flips the taps and keys.
  const ltr = getComputedStyle(st).direction === 'ltr', L = ltr ? prev : next, R = ltr ? next : prev;
  let x0 = null, y0 = 0, swiped = false;
  st.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; swiped = false; });
  st.addEventListener('pointerup', e => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { swiped = true; if (dx < 0) next(); else prev(); }
  });
  st.onclick = e => {
    if (swiped) { swiped = false; return; }
    if (e.target.closest && e.target.closest('button, a, input, details')) return;
    const r = st.getBoundingClientRect(), f = r.width ? (e.clientX - r.left) / r.width : .5;
    if (f < .35) L(); else if (f > .65) R(); else toggle();
  };
  st.onkeydown = e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); L(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); R(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); }
  };
  st.classList.add('sn-on', 'sn-hint');
  st.insertAdjacentHTML('beforeend', `<span class="sn-edge sn-l" aria-hidden="true">${CHEV('M15 6l-6 6 6 6')}</span><span class="sn-edge sn-r" aria-hidden="true">${CHEV('M9 6l6 6-6 6')}</span>`);
  setTimeout(() => st.classList.remove('sn-hint'), 2600);
}
// Sharing a scene: the app's card maker when it is there, else the phone's own share sheet, else a copied link.
// Beat films (mathal, ijaz) jump by replaying: reset, then run beats 0..upto-1 at once with sound and captions off,
// their later() calls run in time order and their intervals are fast-forwarded through the beat's length, then cleared.
function replayBeats(st, api, B, upto, quiet) {
  const q = [], si = window.setInterval, ivs = [];
  api.q = q; quiet(true); st.classList.add('sn-jump');
  window.setInterval = (fn, dt, ...a) => { const id = si(fn, dt, ...a); ivs.push({ id, fn, dt: +dt || 16, a, done: false }); return id; };
  const ci = window.clearInterval; window.clearInterval = id => { ivs.forEach(v => { if (v.id === id) v.done = true; }); ci(id); };
  try {
    for (let k = 0; k < upto; k++) {
      const from = ivs.length;
      try { B[k].go(); } catch (x) {}
      while (q.length) { q.sort((a, b) => a[0] - b[0]); const f = q.shift()[1]; try { f(); } catch (x) {} }
      ivs.slice(from).forEach(v => { for (let t = 0, n = Math.min(200, Math.floor((B[k].ms || 0) / v.dt)); t < n && !v.done; t++) { try { v.fn(...v.a); } catch (x) {} } });
    }
  } finally {
    window.setInterval = si; window.clearInterval = ci; ivs.forEach(v => ci(v.id)); api.q = null; quiet(false);
    void st.getBoundingClientRect(); st.classList.remove('sn-jump');
  }
}
function stageShare(o) {
  if (typeof SHARE !== 'undefined') return SHARE.open(o);
  const url = location.origin + location.pathname + '#' + o.link, text = `${o.title}\n${o.text || ''}\n${url}`;
  try { if (navigator.share) navigator.share({ title: o.title, text: o.text || '', url }).catch(() => {}); else navigator.clipboard.writeText(text).then(() => ctx.toast('نسخنا الرابط، الصقه وين ما تبي'), () => {}); } catch (err) {}
}
// src/ulum.js adds its sections' homes and pieces to UI, using these helpers.
const kit = { $, AR, esc, prose, paras, fold, I, hue, card, head, hero, searchBox, wireSearch, savedLink, defaultHome, versesBlock, ayahLabel, draftNote, notFound, entryScreen, isRead, isSaved, st, save, SEC, HUB, root: () => root, ctx: () => ctx, stageNav, stageShare, replayBeats };
return { owns, deep, show, hub: HUB, UI, kit };
})();
