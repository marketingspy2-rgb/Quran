// Two ways to browse the library, picked the first time a reader enters it and changed any time in the settings:
// «الرزمة» a deck of cards, «سوالف» a list of chats. Both show every section and entry: model(id) turns any section into
// one list of items, each way draws that list and dresses the reading page. Nothing is counted, scored or ticked off.
'use strict';
const TPLS = [['rizma', 'الرزمة'], ['sawalef', 'سوالف']];
const tplSet = () => TPLS.some(x => x[0] === LS.get('p2-tpl'));
const tpl = () => tplSet() ? LS.get('p2-tpl') : 'rizma';
const applyTpl = () => { document.documentElement.dataset.tpl = tpl(); themeColor(); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- one list for any section ----------
// opened before on this device
const wasSeen = h => jget('p2-seen', []).some(x => x.h === h);
const SPARTS = [['a', 'الفاتحة إلى التوبة', 1, 9], ['b', 'يونس إلى الفرقان', 10, 25], ['c', 'الشعراء إلى الحجرات', 26, 49], ['d', 'ق إلى الناس', 50, 114]];
const FROM_META = {
  stories: () => ({ groups: SPARTS.map(p => [p[0], p[1]]), items: M.surahs.filter(s => IX.storiesOf[s.n]).map(s => {
    const st = IX.storiesOf[s.n], ks = st.map(x => 's-' + x.slug), last = jget('p2-seen', []).find(x => ks.includes(x.h));
    // a story of several episodes opens at the one read last
    return { h: last ? last.h : ks[0], t: s.name, m: st.length > 1 ? nn(st.length, 'halqa') : nn(st[0].min, 'daqiqa'), img: cover(s.n), g: SPARTS.find(p => s.n >= p[2] && s.n <= p[3])[0] };
  }) }),
  prophets: () => ({ groups: [], items: M.prophets.slice().sort((a, b) => a.order - b.order).map(p => ({ h: 'p--' + p.id, t: p.name, m: nn(p.parts, 'halqa'), img: cover('p-' + p.id) })) }),
  tadabbur: () => ({ groups: M.journeys.map(j => [j.id, j.name]), items: M.journeys.flatMap(j => j.days.map((d, i) => ({ h: `t--${j.id}--${i + 1}`, t: d[0], m: refText(d[1], d[2]), g: j.id, img: i ? null : cover('j-' + j.id) }))) }),
  wonders: () => ({ groups: M.wonderCats.map(c => [c.id, c.short || c.name]), items: M.wonders.map(w => ({ h: 'w--' + w[0], t: w[2], m: (M.wonderCats.find(c => c.id === w[1]) || {}).short || '', g: w[1] })) }),
};
async function model(id) {
  let o;
  if (FROM_META[id]) o = FROM_META[id]();
  else if (id === 'lataif') {
    const rows = await getJSON('lataif/index.json'), ty = M.lataifTypes;
    o = { groups: ty.map(t => [t.k, t.t]), items: rows.map(r => ({ h: 'l--' + r[0], t: r[5], m: refText(r[1], r[2]), g: ty[r[4]] && ty[r[4]].k })) };
  } else if (id === 'words') o = await wordsModel();
  else {
    const d = await secList(id), G = {}; (d.groups || []).forEach(g => (G[g[0]] = g[1]));
    o = { groups: (d.groups || []).map(g => [g[0], g[1]]), items: d.items.map(it => ({ h: `e-${id}--${it.id}`, t: titleOf(it), m: ref1(it) || G[it.g] || '', g: it.g })) };
  }
  // its short films, a group of their own
  if (M.films[id]) { o.groups.push(['films', 'المشاهد']); o.items = o.items.concat(M.films[id].map(f => ({ h: `f-${id}--${f[0]}`, t: f[1], g: 'films', film: 1 }))); }
  o.groups = o.groups.filter(g => o.items.some(it => it.g === g[0]));
  return o;
}
// what a section shows before its list is loaded: its first items
const peek = id => isSoon(id) ? [] : FROM_META[id] ? FROM_META[id]().items.slice(0, 4) : (M.peek[id] || []).map(x => ({ h: x[0], t: x[1], m: '' }));
const SEC_KEY = { stories: /^s-/, prophets: /^p--/, tadabbur: /^t--/, lataif: /^l--/, wonders: /^w--/, words: /^w[rfm]--/ };
const secOfH = h => { const m = /^e-([a-z]+)--/.exec(h); return m ? m[1] : Object.keys(SEC_KEY).find(k => SEC_KEY[k].test(h)) || null; };
// where the reader goes on: the entry left open, or the one after it once its end was reached
const nextUp = () => { const n = jget('p2-next', null); const st = IX.storyList[0]; return n && isRoute(n.h) && !isOff(n.h) && (!/^s-/.test(n.h) || IX.story[n.h.slice(2)]) ? n : { h: 's-' + st.slug, t: 'سورة ' + st.name }; };
function setNext(root, end) {
  const h = curH.replace(/--at-\d+-\d+$/, ''); if (!secOfH(h)) return;
  const n = end && root.querySelector('.pn .n');
  jset('p2-next', n ? { h: n.getAttribute('href').slice(1), t: n.querySelector('b').textContent } : { h, t: (root.querySelector('.dh h1') || {}).textContent || '' });
}
// a prophet's story is remembered by its episode
const seenKey = h => { h = h.replace(/--at-\d+-\d+$/, ''); return /^p--/.test(h) && !/^p--.+--\d+$/.test(h) ? h + '--1' : h; };
async function todayItem() {
  const days = await getJSON('front/days.json'), now = new Date(), doy = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 864e5);
  const [jid, i, t, s, a, v] = days[(doy - 1 + days.length) % days.length];
  return { h: `t--${jid}--${i + 1}`, t, v, m: refText(s, a) };
}

const word = t => esc(t).split(' ').map((w, i) => `<span style="--i:${i}">${w}</span>`).join(' ');
const PATS = [
  [...Array(9)].map((_, i) => `<circle cx="330" cy="40" r="${30 + i * 34}"/>`).join(''),
  [...Array(14)].map((_, i) => `<path d="M-20 ${i * 22}Q100 ${i * 22 - 30} 200 ${i * 22}T420 ${i * 22}"/>`).join(''),
  `<g stroke-width="6" stroke-linecap="round" stroke-dasharray="0 22">${[...Array(12)].map((_, y) => `<path d="M${(y % 2) * 11} ${y * 22}H420"/>`).join('')}</g>`,
  `<g stroke-width="10">${[...Array(16)].map((_, i) => `<path d="M${i * 34 - 120} 260L${i * 34 + 60}-20"/>`).join('')}</g>`,
];
const pat = i => `<svg class="pat" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PATS[i % 4]}</svg>`;
const shIdx = k => SHELVES.findIndex(s => s.k === k);
const moreBtn = () => '<button class="more" type="button" id="more">المزيد</button>';
const tools = () => `<a class="ib" href="#find" aria-label="ابحث">${I.search}</a><a class="ib" href="#me" aria-label="الإعدادات">${I.set}</a>${toM()}`;

// ================= الرزمة =================
const Z = {
  card: (i, ac, h, t, n, kick, chips) => `<a class="rz-c${kick ? ' start' : ''}" data-ac="${ac}" style="--i:${i}" href="${h}">${pat(i)}<span class="rz-r"><span>${kick ? `<small>${kick}</small>` : ''}<b>${esc(t)}</b></span>${n ? `<i>${n}</i>` : ''}</span>${chips ? `<span class="rz-p">${chips.map(c => `<span>${esc(c)}</span>`).join('')}</span>` : ''}</a>`,
  home() {
    const nx = nextUp(), any = jget('p2-next', null);
    return `<div class="rz-top"><a class="find-f" href="#find">${I.search}<span>ابحث</span></a><a class="ib" href="#me" aria-label="الإعدادات">${I.set}</a>${toM()}</div>${bannerHTML()}
    <div class="rz-deck" id="deck">${Z.card(0, 'start', '#' + nx.h, nx.t, '', any ? 'تابِع' : 'ابدأ')}${SHELVES.map((s, i) => Z.card(i + 1, s.k, '#shelf-' + s.k, s.t, '', '', shelfIds(s).slice(0, 3).map(secTitle))).join('')}</div>`;
  },
  wireHome() {
    const d = $('deck'); if (!lastNavBack && !RM()) d.classList.add('in');
    let y0 = null, x0 = 0, moved = false, open = false, hold = false;
    const gap = g => d.style.setProperty('--gap', g + 'px');
    d.addEventListener('touchstart', e => { y0 = scrollY <= 4 ? e.touches[0].clientY : null; x0 = e.touches[0].clientX; moved = hold = false; }, { passive: true });
    d.addEventListener('touchmove', e => {
      if (hold) { if (e.cancelable) e.preventDefault(); return; } if (y0 == null) return; const dy = e.touches[0].clientY - y0;
      if (open && dy < 0 && scrollY <= 4 && Math.abs(e.touches[0].clientX - x0) < -dy + 4) { if (e.cancelable) e.preventDefault(); if (dy < -24) { open = false; hold = true; d.classList.remove('open'); gap(64); } return; }
      if (!open && dy > 6 && Math.abs(e.touches[0].clientX - x0) < dy && scrollY <= 0) { moved = true; d.classList.add('drag'); e.preventDefault(); d.classList.add('open'); gap(64 + Math.min(74, dy * .5)); d.dataset.dy = dy; }
    }, { passive: false });
    const end = () => { if (!moved) return; moved = false; d.classList.remove('drag'); open = +d.dataset.dy > 90; d.classList.toggle('open', open); gap(open ? 138 : 64); };
    d.addEventListener('touchend', end); d.addEventListener('touchcancel', end);
    d.addEventListener('click', e => {
      const c = e.target.closest('.rz-c'); if (!c || RM() || e.metaKey || e.ctrlKey || !/^#shelf/.test(c.getAttribute('href'))) return;
      e.preventDefault(); Z.lift(d, c); setTimeout(() => go(c.getAttribute('href').slice(1)), 300);
    });
  },
  lift(d, c) { [...d.children].forEach(x => x === c ? x.classList.add('lift') : x.classList.add('fall')); c.style.setProperty('--up', -(c.offsetTop - d.scrollTop - (window.scrollY || 0)) + 'px'); },
  head: (ac, i, t) => `<div class="rz-head" data-ac="${ac}">${pat(i)}<h1>${word(t)}</h1></div>`,
  shelf(k) {
    const sh = SHELVES[shIdx(k)], ids = shelfIds(sh);
    return Z.head(k, shIdx(k) + 2, sh.t) + `<div class="rz-car" id="car">${ids.map((id, i) => `<a class="rz-it" style="--i:${i}" data-id="${id}" href="${secHref(id)}"><img src="${secImg(IX.sec[id])}" alt="" loading="lazy"><b>${esc(IX.sec[id].t)}</b>${isSoon(id) ? '<i class="soon">قريبًا</i>' : ''}</a>`).join('')}</div><div class="rz-now" id="now"></div>`;
  },
  now(id) {
    if (LIVE_SEC[id] || isSoon(id)) return '';
    return `<h2>${esc(secTitle(id))}</h2>${peek(id).slice(0, 4).map(Z.item).join('')}<a class="rz-all" href="#sec-${id}">الكل</a>`;
  },
  tilt(car) { const r = car.getBoundingClientRect(), m = r.left + r.width / 2; let best = null, bd = 1e9; [...car.children].forEach(it => { const b = it.getBoundingClientRect(), off = (b.left + b.width / 2 - m) / r.width; it.style.setProperty('--t', off * -26 + 'deg'); it.style.setProperty('--s', 1 - Math.min(.12, Math.abs(off) * .18)); if (Math.abs(off) < bd) { bd = Math.abs(off); best = it; } }); return best; },
  wireShelf(k) {
    const car = $('car'), now = $('now'); if (lastNavBack) car.scrollLeft = +SS.get('p2-car-' + k) || 0; let cur = null, raf = 0;
    const upd = () => { raf = 0; if (!car.isConnected) return; const b = Z.tilt(car); if (b && b !== cur) { cur = b; now.innerHTML = Z.now(b.dataset.id); } SS.set('p2-car-' + k, car.scrollLeft); };
    car.addEventListener('scroll', () => { raf = raf || requestAnimationFrame(upd); }, { passive: true }); requestAnimationFrame(upd);
  },
  item: (it, i) => `<a class="rz-i" href="#${it.h}">${it.img ? `<img src="${it.img}" alt="" loading="lazy">` : `<span class="no">${AR(i + 1)}</span>`}<span class="tx"><b>${esc(it.t)}</b>${it.m ? `<small>${esc(it.m)}</small>` : ''}</span></a>`,
  secHead: id => { const k = acSec(id); return Z.head(k, shIdx(k) + 2, IX.sec[id].t); },
  list: L => `<div class="rz-l">${L.map(Z.item).join('')}</div>`,
};

// ================= سوالف =================
const avaC = t => { let h = 0; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 7; };
const ava = (t, img, cls = '') => img ? `<span class="av ${cls}"><img src="${img}" alt="" loading="lazy"></span>` : `<span class="av c${avaC(t)} ${cls}">${esc((String(t).replace(/^[«"'“\s\[(]+/, '').replace(HARAKAT, '').replace(/^ال(?=..)/, '') || '؟')[0])}</span>`;
const SW = {
  row: (h, t, msg, img, side = '') => `<a class="sw-r" href="${h}">${ava(t, img)}<span class="tx"><b>${esc(t)}</b>${msg ? `<small>${esc(msg)}</small>` : ''}</span>${side ? `<span class="sd">${side}</span>` : ''}</a>`,
  home(f) {
    const st = IX.sec.prophets && !isSoon('prophets') ? FROM_META.prophets().items.filter(it => it.img).slice(0, 9) : [], td = IX.sec.tadabbur && !isSoon('tadabbur');
    const secs = SHELVES.filter(s => f === '*' || s.k === f).flatMap(shelfIds);
    return `<header class="sw-h"><h1>سوالف</h1>${tools()}</header>${bannerHTML()}
    <div class="sw-st">${td ? `<a href="#sec-tadabbur" id="swT">${ava('اليوم', secImg(IX.sec.tadabbur), 'lg')}<small>اليوم</small></a>` : ''}${st.map(it => `<a href="#${it.h}">${ava(it.t, it.img, 'lg')}<small>${esc(it.t)}</small></a>`).join('')}</div>
    ${chipsHTML([['*', 'الكل']].concat(SHELVES.map(s => [s.k, s.t])), f)}
    <div class="sw-l">${secs.map(id => { const pk = LIVE_SEC[id] ? null : peek(id)[0]; return SW.row(secHref(id), IX.sec[id].t, isSoon(id) ? soonText(id) : pk && pk.t, secImg(IX.sec[id])); }).join('')}</div>`;
  },
  wireHome() {
    wireChips('lib', k => { SS.set('p2-sf', k); const y = scrollY; view().querySelector('.sw-l').outerHTML = SW.home(k).match(/<div class="sw-l">[\s\S]*$/)[0]; fixLinks(view()); replaceH('lib'); window.scrollTo(0, Math.min(y, scrollY)); });
    todayItem().then(x => { const a = $('swT'); if (a) a.href = '#' + x.h; }).catch(() => {});
  },
  bar: (t, img, par, sub) => `<header class="bar sw-b" id="bar"><button class="ib" type="button" data-back="${par}" aria-label="رجوع">${I.back}</button>${ava(t, img)}<span class="t on"><b>${esc(t)}</b>${sub ? `<small>${sub}</small>` : ''}</span>${toM()}</header>`,
  list: L => `<div class="sw-l">${L.map(it => SW.row('#' + it.h, it.t, it.m, it.img)).join('')}</div>`,
};

// ---------- the screens ----------
function viewHome(k) {
  const T = tpl();
  document.title = TPLS.find(x => x[0] === T)[1];
  if (T === 'sawalef') { const f = k || SS.get('p2-sf') || '*'; if (k) SS.set('p2-sf', k); paint(SW.home(SHELVES.some(s => s.k === f) ? f : '*')); return SW.wireHome(); }
  if (k) { const sh = SHELVES[shIdx(k)]; document.title = sh.t; paint(topbar(sh.t, 'lib') + Z.shelf(k)); return Z.wireShelf(k); }
  paint(Z.home()); Z.wireHome();
}
const viewShelf = k => shIdx(k) < 0 ? go('lib', true) : viewHome(k);
async function viewSec(id, g) {
  const S = IX.sec[id]; if (!S) return go('lib', true);
  if (id === 'ulum') return go('shelf-ulum', true);
  const K = tpl(), par = parentOf(id), T = token(); document.title = S.t;
  const bar = sub => K === 'sawalef' ? SW.bar(S.t, secImg(S), par, sub) : topbar(S.t, par);
  if (LIVE_SEC[id]) return location.replace(LIVE_SEC[id]);
  if (S.soon) return paint(bar() + (K === 'rizma' ? Z.secHead(id) : '') + `<p class="empty">${esc(soonText(id))}</p>`);
  if (!FROM_META[id]) paint(bar() + loading());
  let o; try { o = await model(id); } catch (e) { if (T()) paint(bar() + failHTML()); return; }
  if (!T()) return;
  let cur = o.groups.some(x => x[0] === g) ? g : '*', shown = lastNavBack ? +SS.get('p2-sh-' + id) || 40 : 40;
  const sel = () => cur === '*' ? o.items.filter(it => !it.dup) : o.items.filter(it => it.g === cur);
  const body = () => { const L = sel(); return `<div id="lst">${(K === 'rizma' ? Z.list : SW.list)(L.slice(0, shown)) + (L.length > shown ? moreBtn() : '')}</div>`; };
  const wire = () => { const b = $('more'); if (b) b.onclick = () => { shown += 60; SS.set('p2-sh-' + id, shown); $('lst').outerHTML = body(); wire(); }; };
  paint(bar() + (K === 'rizma' ? Z.secHead(id) : '') + (o.groups.length > 1 ? chipsHTML([['*', 'الكل']].concat(o.groups), cur) : '') + (id === 'prophets' ? `<a class="sec-all" href="#pduas">${I.book || I.mushaf}<span>أدعية الأنبياء</span>${I.chev}</a>` : '') + (M.all[id] ? `<a class="sec-all" href="#all-${id}">${I.mushaf}<span>كل المواضع في المصحف</span>${I.chev}</a>` : '') + body());
  if (id === 'prophets') view().insertAdjacentHTML('beforeend', '<p class="empty">الترتيب تقريبي، على المشهور عند أهل العلم.</p>');
  if (!lastNavBack) SS.del('p2-sh-' + id);
  wireChips('sec-' + id, k => { cur = k; shown = 40; SS.del('p2-sh-' + id); $('lst').outerHTML = body(); wire(); const c = view().querySelector('.chips'), y = c.offsetTop; if (scrollY > y) window.scrollTo(0, y); });
  wire();
}

// ---------- the reading page, dressed for each way ----------
const topItems = d => [...d.children].flatMap(e => e.matches('.prose') ? [...e.children] : [e]);
function dress(v, K = tpl(), demo = false) {
  document.querySelectorAll('.sw-re').forEach(e => { if (!demo) e.remove(); });
  const d = v.querySelector('article.doc'); if (!d || !d.querySelector('.dh')) return;
  const dh = d.querySelector('.dh'), pn = d.querySelector(':scope>.pn'), h = demo ? '' : curH, id = secOfH(h);
  // a paragraph for the reader who has just come from the next surah's story (the live app's own rule): others never see it
  const st = !demo && IX.story[h.slice(2)], nb = st && IX.storiesOf[st.num === 1 ? 78 : st.num === 77 ? 1 : st.num + 1];
  if (!nb || !wasSeen('s-' + nb[nb.length - 1].slug)) d.querySelectorAll('p.cond').forEach(e => { e.hidden = true; });
  if (!demo) setNext(v);
  if (K === 'rizma') {
    dh.classList.add('rz-dh'); dh.insertAdjacentHTML('afterbegin', pat(shIdx(v.dataset.ac || 'qisas') + 2));
    const h1 = dh.querySelector('h1'); if (h1) h1.innerHTML = word(h1.textContent);
    const cv = v.querySelector(':scope>.cover'); if (cv) dh.after(cv);
    if (pn) { const n = pn.querySelector('.n'); if (n) n.insertAdjacentHTML('afterbegin', pat(1)); }
    if (!RM() && 'IntersectionObserver' in window && !lastNavBack && !/--at-/.test(h)) {
      const els = topItems(d).filter(e => !e.matches('.dh,.pn,.cover')), io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
      els.forEach(e => { e.classList.add('kin'); io.observe(e); });
    }
  } else SW_chat(v, d, dh, pn, h, id, demo);
  if (!demo && id && pn && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && pn.offsetParent) { io.disconnect(); if (curH === h) setNext(v, true); } });
    io.observe(pn);
  }
}

// a story as a chat: a part arrives, then the reader's reply (the next heading in the text itself) brings the next part
function SW_chat(v, d, dh, pn, h, id, demo) {
  const bar = v.querySelector('.bar'), img = id === 'prophets' ? cover('p-' + h.split('--')[1]) : id === 'stories' ? cover((IX.story[h.slice(2)] || {}).num) : id ? secImg(IX.sec[id]) : demo ? cover(93) : null, title = dh.querySelector('h1').textContent;
  if (bar && !demo) { bar.classList.add('sw-b'); const t = bar.querySelector('.t'); t.classList.add('on'); t.insertAdjacentHTML('beforebegin', ava(title, img)); }
  if (bar && !demo) { const act = document.createElement('div'); act.className = 'sw-act'; bar.querySelectorAll('.sv-b,[data-aa]').forEach(b => act.append(b)); if (act.children.length) dh.append(act); }
  dh.classList.add('sw-dh'); const cv = v.querySelector(':scope>.cover'); if (cv) cv.remove();
  dh.insertAdjacentHTML('afterbegin', ava(title, img, 'big'));
  const all = topItems(d).filter(e => e !== dh && !e.hidden && e.tagName !== 'HR'), tail = all.filter(e => e.matches('.src,.go-m,.grp,.list,.pn,.share-b,details')), units = all.filter(e => !tail.includes(e));
  const parts = []; let c = null;
  units.forEach(e => { const hd = /^H[23]$/.test(e.tagName); if (!c || hd || c.length >= 6) { c = []; parts.push(c); } c.push(e); });
  if (parts.length > 1 && parts[0].length === 1 && /^H/.test(parts[0][0].tagName)) parts[1].unshift(...parts.shift());
  if (!demo && (lastNavBack || /--at-/.test(h) || parts.length < 2 || wasSeen(seenKey(h)))) return;
  units.concat(tail).forEach(e => e.classList.add('wait'));
  const re = document.createElement('div'); re.className = 'sw-re'; (demo ? v : document.body).append(re);
  let i = 0;
  const isH = p => p && /^H[23]$/.test(p[0].tagName);
  const ask = () => {
    if (i >= parts.length) { re.remove(); return; }
    re.innerHTML = `<button type="button" class="main">${esc(isH(parts[i]) ? parts[i][0].textContent.trim() : 'أكمل')}</button><button type="button" class="al">الكل</button>`;
    re.firstChild.onclick = () => step(); re.lastChild.onclick = () => { while (i < parts.length) show(parts[i++]); fin(); re.remove(); };
  };
  const show = (p, an) => p.forEach((e, k) => { e.classList.remove('wait'); if (an) { e.classList.add('pop'); e.style.animationDelay = Math.min(k, 6) * 110 + 'ms'; } });
  const fin = () => { if (i >= parts.length) tail.forEach(e => e.classList.remove('wait')); };
  async function step(first) {
    const p = parts[i++]; let rest = p;
    if (isH(p)) { show([p[0]], true); rest = p.slice(1); }
    re.innerHTML = '';
    const ty = document.createElement('div'); ty.className = 'typing'; ty.innerHTML = '<i></i><i></i><i></i>'; const at = rest[0] || p[0]; at.before(ty);
    if (!demo && !first) (isH(p) ? p[0] : ty).scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
    await sleep(RM() ? 0 : first ? 250 : 600); ty.remove(); if (!d.isConnected) { re.remove(); return; }
    show(rest, true); fin(); ask();
  }
  SW_chat.step = demo ? step : null;
  step(true);
}

// ---------- the first time in the library: pick a way, each one shown at work ----------
let RUN = 0;
function viewStart() {
  document.title = 'كيف تتصفح المكتبة؟';
  const cur = tplSet() ? TPLS.findIndex(x => x[0] === tpl()) : 0;
  paint(`<div class="st"><button class="ib st-b" type="button" data-back="m${lastPage()}" aria-label="رجوع">${I.back}</button><h1>كيف تتصفح المكتبة؟</h1><div class="st-t" role="group" aria-label="طرق التصفح">${TPLS.map(([k, t]) => `<button type="button" data-k="${k}">${t}</button>`).join('')}</div>
    <div class="st-c" id="stC">${TPLS.map(([k]) => `<div class="st-s"><div class="st-ph" data-tpl="${k}" aria-hidden="true" inert><div class="st-in"></div><i class="fing"></i></div></div>`).join('')}</div>
    <button class="st-go" type="button" id="stGo">ابدأ</button></div>`);
  const C = $('stC'), tabs = [...view().querySelectorAll('.st-t button')], ph = [...C.querySelectorAll('.st-ph')]; let at = -1, raf = 0;
  const wide = () => innerWidth >= 1000;
  const size = () => { const s = Math.min((C.clientHeight - 16) / 780, (C.clientWidth - 40) / (wide() ? 2.3 : 1) / 390, 1); C.style.setProperty('--sc', s); };
  const set = i => { if (i === at) return; at = i; tabs.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j))); $('stGo').textContent = 'ابدأ ب' + TPLS[i][1]; view().querySelector('.st').dataset.at = TPLS[i][0]; play(); };
  const play = () => { const me = ++RUN; (wide() ? ph : [ph[at]]).forEach(p => demo(p, p.dataset.tpl, () => me === RUN && p.isConnected && !document.hidden)); };
  const to = (i, now) => { if (wide()) return set(i); C.scrollTo({ left: -i * C.clientWidth, behavior: now || RM() ? 'instant' : 'smooth' }); if (now) set(i); };
  C.addEventListener('scroll', () => { if (wide()) return; raf = raf || requestAnimationFrame(() => { raf = 0; if (C.isConnected) set(Math.min(TPLS.length - 1, Math.round(Math.abs(C.scrollLeft) / C.clientWidth))); }); }, { passive: true });
  tabs.forEach((b, i) => (b.onclick = () => to(i)));
  ph.forEach((p, i) => (p.parentNode.onclick = () => to(i)));
  $('stGo').onclick = () => { LS.set('p2-tpl', TPLS[at][0]); SS.del('p2-sf'); applyTpl(); RUN++; if (prevH() === 'me' && STK[curD - 2] === 'lib') history.go(-2); else go('lib', true); };
  size(); to(cur, true); addEventListener('resize', size);
}
document.addEventListener('visibilitychange', () => { const c = $('stC'); if (c && !document.hidden) { c.closest('.st').querySelector('.st-t [aria-pressed="true"]').click(); const i = TPLS.findIndex(x => x[0] === c.closest('.st').dataset.at), me = ++RUN, p = c.querySelectorAll('.st-ph')[i]; demo(p, p.dataset.tpl, () => me === RUN && p.isConnected && !document.hidden); } });
// a real screen of the app, run by a finger that is not there
async function demo(ph, K, live) {
  const box = ph.querySelector('.st-in'), f = ph.querySelector('.fing'), sc = () => ph.getBoundingClientRect().width / 390 || 1;
  const set = html => { box.innerHTML = `<div class="st-sc">${html.replace(/ id="[^"]*"/g, '')}</div>`; box.firstChild.dataset.ac = 'qisas'; return box.firstChild; };
  const W = async ms => { await sleep(ms); if (!live()) throw 0; };
  const tap = async el => { if (!el) return; const r = el.getBoundingClientRect(), b = ph.getBoundingClientRect(); f.style.transform = `translate(${(r.left - b.left + r.width / 2) / sc() - 24}px,${(r.top - b.top + Math.min(r.height / 2, 40)) / sc() - 24}px)`; f.classList.add('on'); await W(650); f.classList.add('dn'); await W(220); f.classList.remove('dn', 'on'); };
  const slide = async (el, dx, dy, ms = 900) => { const x0 = el.scrollLeft, y0 = el.scrollTop, t0 = performance.now(); for (;;) { const k = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - k, 3); el.scrollLeft = x0 + dx * e; el.scrollTop = y0 + dy * e; if (k >= 1) break; await W(16); } };
  const st = IX.story['ad-duha'] || IX.storyList[0], bar = t => `<header class="bar"><span class="ib">${I.back}</span><span class="t">${esc(t)}</span></header>`;
  let txt = ''; try { const h = document.createElement('div'); h.innerHTML = await getText(`stories/${st.slug}.html`); h.querySelectorAll('.cond').forEach(e => e.remove()); txt = [...h.children].slice(0, 9).map(e => e.outerHTML).join(''); } catch (e) {}
  const read = () => { const s = set(bar(st.title) + `<article class="doc"><header class="dh"><span class="k">قصص السور</span><h1>${esc(st.title)}</h1></header><div class="prose">${txt}</div></article>`); s.dataset.ac = 'qisas'; dress(s, K, true); return s; };
  const items = FROM_META.stories().items.filter(it => it.g === 'd').slice(39, 53);
  const still = () => set(K === 'rizma' ? Z.home() : SW.home('*'));
  try {
    if (!live()) return; f.classList.remove('on', 'dn');
    if (RM()) { still(); return; }
    for (;;) {
      if (K === 'rizma') {
        let s = set(Z.home()); const d = s.querySelector('.rz-deck'); d.classList.add('in'); await W(1900);
        d.classList.add('open'); d.style.setProperty('--gap', '138px'); await W(1500); d.classList.remove('open'); d.style.setProperty('--gap', '64px'); await W(700);
        const c = d.children[1]; await tap(c); Z.lift(d, c); await W(380);
        s = set(bar('') + Z.shelf('qisas')); const car = s.querySelector('.rz-car'), now = s.querySelector('.rz-now'); now.innerHTML = Z.now('stories'); Z.tilt(car); await W(1100);
        const T0 = performance.now(), wx = 246; for (;;) { const k = Math.min(1, (performance.now() - T0) / 900); car.scrollLeft = -wx * (1 - Math.pow(1 - k, 3)); Z.tilt(car); if (k >= 1) break; await W(16); }
        now.innerHTML = Z.now('prophets'); await W(1100); car.scrollLeft = 0; Z.tilt(car); now.innerHTML = Z.now('stories'); await W(500); await tap(car.children[0]);
        s = set(bar('') + Z.secHead('stories') + Z.list(items)); await W(700); await slide(s, 0, 420, 1500); await W(400); await tap(s.querySelectorAll('.rz-i')[4]);
        s = read(); await W(1500); await slide(s, 0, 640, 3600); await W(1200);
      } else {
        let s = set(SW.home('*')); await W(1500); await slide(s, 0, 170, 900); await W(500); await slide(s, 0, -170, 500); await tap(s.querySelector('.sw-r'));
        s = set(SW.bar('قصص السور', secImg(IX.sec.stories), 'lib', '') + SW.list(items)); await W(1100); await tap(s.querySelectorAll('.sw-r')[4]);
        s = read(); s.querySelector('.bar').outerHTML = SW.bar(st.title, cover(st.num), 'lib', ''); await W(2300); const b = s.querySelector('.sw-re .main'); await tap(b); SW_chat.step && SW_chat.step(); await W(200); await slide(s, 0, 420, 700); await W(1200); await slide(s, 0, 300, 1500); await W(1600);
      }
    }
  } catch (e) { if (e !== 0) console.warn(e); }
}

on(/^start$/, viewStart);
on(/^lib$/, () => tplSet() ? viewHome() : go('start', true));
on(/^shelf-([a-z]+)$/, m => viewShelf(m[1]));
on(/^sec-([a-z]+)(?:--([a-z0-9-]+))?$/, m => viewSec(m[1], m[2]));
on(/^j--([a-z0-9-]+)$/, m => viewSec('tadabbur', m[1]));
boot();
