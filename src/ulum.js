// «علوم القرآن»: the #ulum hub and the fifteen sciences' own homes and pieces, added to the second-wave engine
// (src/extra.js) through EXTRA.UI. Each piece is small and optional: an entry without its field falls back to the
// plain engine. Motion is gentle and stops under prefers-reduced-motion. What the reader ticks stays on this device.
(() => {
'use strict';
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, I, hue, card, hero, searchBox, wireSearch, savedLink, defaultHome, versesBlock, ayahLabel, draftNote, isRead, st, save, SEC, HUB } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const strip = t => String(t).replace(/[ً-ْٰۡ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const where = (d, v) => `سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}`;
const fig = (d, v, cls = '', body) => `<figure class="x-verse ${cls}"><blockquote>${body || esc(v.q)}</blockquote><figcaption>${where(d, v)}</figcaption></figure>`;
const readOf = id => Object.keys(st.read).filter(k => k.startsWith(id + '/')).length;
const ic = {
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  step: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19h5v-5h5V9h6"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4.5-1 10-10a2.1 2.1 0 00-3-3l-10 10z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
};

// ---------- the #ulum hub: four shelves of tiles, each with how much you read ----------
UI.ulum = {
  home(s) {
    const H = SEC.ulum, by = Object.fromEntries(HUB.map(x => [x.id, x]));
    let i = 0;
    const tile = x => { const r = readOf(x.id), pct = x.n ? Math.round(r / x.n * 100) : 0;
      return `<a class="u-tile" href="#${x.id}" style="${hue(x.hue)};--i:${i++}"><span class="u-tile-art">${artSVG(x.art, 'sec-' + x.id)}</span>
        <span class="u-tile-in"><b>${esc(x.t)}</b><small>${esc(x.s)}</small>
        <span class="u-tile-bar" aria-label="${r ? `قرأت ${AR(r)} من ${AR(x.n)}` : `${AR(x.n)} ${x.unit || 'موضوع'}`}"><i style="width:${pct}%"></i></span>
        <span class="u-tile-n">${r ? `قرأت ${AR(r)} من ${AR(x.n)}` : `${AR(x.n)} ${x.unit || 'موضوع'}`}</span></span></a>`; };
    return `<div class="u-hub-hero" style="${hue(H.hue)}"><div class="u-orbit" aria-hidden="true">${'<i></i>'.repeat(15)}</div>
        <div class="x-hero-in"><a class="round" href="#sections" aria-label="الأقسام">${I.back}</a>
        <h1>علوم القرآن</h1><p>العلوم اللي يحتاجها أي واحد يبي يفهم القرآن: كيف نزل، وكيف وصلنا، وكيف نقرأه ونفهمه. كل علم بقصصه وأمثلته من القرآن.</p></div></div>
      ${H.shelves.map(([t, line, ids]) => `<h2 class="x-h2 u-shelf">${esc(t)}<small>${esc(line)}</small></h2><div class="u-tiles">${ids.map(id => tile(by[id])).join('')}</div>`).join('')}
      ${draftNote}`;
  },
};

// ---------- 114 surahs as a mosaic that rearranges itself: mushaf order or the order of revelation ----------
function mosaic(s, d, startOrder) {
  const m = d.meta;
  const tiles = m.map(x => `<button class="u-m ${x.meccan ? 'mk' : 'md'}" type="button" data-s="${x.s}" data-o="${x.order}" aria-label="سورة ${d.names[x.s - 1]}، ${x.meccan ? 'مكية' : 'مدنية'}، ترتيبها في النزول ${AR(x.order)}"><span>${AR(startOrder === 'nuzul' ? x.order : x.s)}</span></button>`).join('');
  const mk = m.filter(x => x.meccan).length;
  return `<div class="u-mosaic-box"><div class="u-mosaic-top"><span class="u-key"><i class="mk"></i>مكية ${AR(mk)}</span><span class="u-key"><i class="md"></i>مدنية ${AR(m.length - mk)}</span>
      <div class="u-seg" role="group" aria-label="الترتيب"><button type="button" data-ord="mushaf" aria-pressed="${startOrder !== 'nuzul'}">ترتيب المصحف</button><button type="button" data-ord="nuzul" aria-pressed="${startOrder === 'nuzul'}">ترتيب النزول</button></div></div>
    <div class="u-mosaic" id="uMosaic">${tiles}</div><div class="u-mcard" id="uMcard" hidden></div>
    <p class="u-fine">ترتيب النزول هنا هو القائمة المشهورة اللي اعتمدها كثير من المصاحف، وهو اجتهاد من العلماء مبني على الروايات، وفيه خلاف في بعض السور.</p></div>`;
}
function wireMosaic(d, start) {
  const box = $('uMosaic'); if (!box) return;
  const tiles = [...box.children];
  const order = o => tiles.slice().sort((a, b) => o === 'nuzul' ? a.dataset.o - b.dataset.o : a.dataset.s - b.dataset.s);
  const arrange = (o, animate) => {
    const first = new Map(tiles.map(t => [t, t.getBoundingClientRect()]));
    order(o).forEach(t => { box.appendChild(t); t.firstChild.textContent = AR(o === 'nuzul' ? t.dataset.o : t.dataset.s); });
    if (!animate || still()) return;
    tiles.forEach((t, k) => { const a = first.get(t), b = t.getBoundingClientRect(); const dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy) return;
      t.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 620 + (k % 12) * 18, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
  };
  if (start === 'nuzul') arrange('nuzul', false);
  document.querySelectorAll('.u-seg button').forEach(b => b.onclick = () => {
    document.querySelectorAll('.u-seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); arrange(b.dataset.ord, true); });
  const mc = $('uMcard');
  tiles.forEach(t => t.onclick = () => { tiles.forEach(x => x.classList.toggle('on', x === t)); const x = d.meta[t.dataset.s - 1];
    mc.hidden = false; mc.innerHTML = `<b>سورة ${d.names[x.s - 1]}</b><span>${x.meccan ? 'مكية' : 'مدنية'} · رقمها في المصحف ${AR(x.s)} · ترتيبها في النزول ${AR(x.order)}</span><a href="#names/e/s${x.s}">ليش سُمّيت كذا؟${I.chev}</a>`; });
  // a soft wave across the tiles the first time it shows
  if (!still()) tiles.forEach((t, k) => t.style.animationDelay = (k * 9) + 'ms');
}

// ---------- المكي والمدني ----------
UI.makki = {
  home: (s, d) => defaultHome(s, d, d.meta ? `<h2 class="x-h2">السور كلها، مكية ومدنية</h2><p class="x-sub">اضغط على أي سورة. وجرّب «ترتيب النزول» وشوف كيف تتحرك.</p>${mosaic(s, d, 'mushaf')}` : ''),
  wire: (s, d) => wireMosaic(d, 'mushaf'),
};

// ---------- رحلة النزول: a timeline of stations by year, and the same mosaic in the order of revelation ----------
const yrLabel = y => y === 0 ? 'سنة الهجرة' : y < 0 ? `قبل الهجرة بـ${AR(Math.round(-y))} ${Math.round(-y) > 2 && Math.round(-y) < 11 ? 'سنين' : 'سنة'}` : `السنة ${AR(Math.round(y))} للهجرة`;
UI.nuzul = {
  home(s, d) {
    const list = d.items.slice().sort((a, b) => a.yr - b.yr || a.n - b.n);
    const pos = y => ((y + 13) / 24 * 100).toFixed(2);
    const line = `<div class="u-years" aria-hidden="true"><i class="mk" style="width:${pos(0)}%"></i><i class="md" style="width:${(100 - pos(0)).toFixed(2)}%"></i>
      ${list.map(e => `<b style="inset-inline-start:${pos(e.yr)}%"></b>`).join('')}<span style="inset-inline-start:0">البعثة</span><span style="inset-inline-start:${pos(0)}%">الهجرة</span><span style="inset-inline-start:100%">الوفاة</span></div>`;
    let lastG = '';
    const stations = list.map(e => { const g = d.group[e.g]; const head = e.g !== lastG ? `<h3 class="u-era" style="${hue(g.h)}">${esc(g.t)}</h3>` : ''; lastG = e.g;
      return `${head}<a class="u-st${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)}"><span class="u-st-dot"></span><span class="u-st-in"><small>${esc(e.when)}</small><b>${esc(e.t)}</b>${e.h ? `<span>${esc(e.h)}</span>` : ''}</span></a>`; }).join('');
    return `${hero(s, d)}${searchBox()}<div id="xMain"><h2 class="x-h2">٢٣ سنة على خط واحد</h2>${line}
      <div class="u-line" id="uLine">${stations}</div>
      ${d.meta ? `<h2 class="x-h2">السور بترتيب نزولها</h2><p class="x-sub">كل مربع سورة، والرقم ترتيبها في النزول. اضغط «ترتيب المصحف» وشوف وين راحت كل سورة.</p>${mosaic(s, d, 'nuzul')}` : ''}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    wireMosaic(d, 'nuzul');
    const box = $('uLine'); if (!box || still() || !('IntersectionObserver' in window)) { if (box) box.classList.add('all'); return; }
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('seen'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -12% 0px' });
    box.querySelectorAll('.u-st').forEach(x => io.observe(x));
  },
  head: (s, d, e) => `<div class="u-when"><span>${esc(e.when)}</span><span class="u-when-bar" aria-hidden="true"><i style="inset-inline-start:${((e.yr + 13) / 24 * 100).toFixed(1)}%"></i></span><small>${yrLabel(e.yr)}</small></div>`,
};

// ---------- أسباب النزول: the scene first, then «وش نزل؟» unveils the verse and the story ----------
UI.asbab = {
  verses: (s, d, e) => e.scene ? `<div class="u-scene"><span class="u-scene-k">${ic.eye}المشهد</span><p>${prose(e.scene)}</p></div>
    <button class="btn primary u-reveal" id="uReveal" type="button">وش نزل؟</button><div class="u-veiled" id="uVeiled">${versesBlock(d, e)}</div>` : versesBlock(d, e),
  wireEntry(s, d, e) {
    const b = $('uReveal'); if (!b) return;
    const art = K.root().querySelector('.x-entry'); art.classList.add('u-wait');
    b.onclick = () => { b.remove(); art.classList.remove('u-wait'); art.classList.add('u-shown'); $('uVeiled').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' }); };
  },
};

// ---------- الناسخ والمنسوخ: a staircase, one step at a time ----------
UI.naskh = {
  verses: (s, d, e) => e.steps ? '' : versesBlock(d, e),
  mid: (s, d, e) => e.steps ? `<div class="u-stairs" id="uStairs">${e.steps.map((x, k) => `<div class="u-stair${k ? '' : ' on'}" style="--k:${k}"><span class="u-stair-n">${AR(k + 1)}</span><div class="u-stair-in"><b>${esc(x.t)}</b>${fig(d, x)}</div></div>`).join('')}</div>
    ${e.steps.length > 1 ? `<button class="btn ghost u-next-step" id="uStep" type="button">${ic.step}الخطوة اللي بعدها</button>` : ''}` : '',
  wireEntry() {
    const b = $('uStep'); if (!b) return;
    b.onclick = () => { const next = $('uStairs').querySelector('.u-stair:not(.on)'); if (next) { next.classList.add('on'); next.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }); }
      if (!$('uStairs').querySelector('.u-stair:not(.on)')) b.remove(); };
  },
};

// ---------- المتشابه اللفظي: the two verses side by side, the different words lit; and a quiz ----------
// Word-level difference: words of a that are not in the longest common run with b (tashkeel ignored).
function diffMarks(a, b, da = '', db = '') {
  const A = a.split(' '), B = b.split(' '), x = A.map(strip), y = B.map(strip);
  const L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0));
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const okA = new Set(), okB = new Set();
  let i = 0, j = 0;
  while (i < A.length && j < B.length) { if (x[i] === y[j]) { okA.add(i++); okB.add(j++); } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  // Words the two quotes don't share, but only between their first and last shared word (a quote cut shorter is not a
  // difference), plus the words the entry names as its difference (da / db).
  const span = (W, s) => { if (!s) return [-1, -1]; const k = W.join(' ').indexOf(s); if (k < 0) return [-1, -1]; const f = W.join(' ').slice(0, k).split(' ').length - 1; return [f, f + s.split(' ').length - 1]; };
  const out = (W, ok, s) => { const m = [...ok], lo = Math.min(...m), hi = Math.max(...m), [f, l] = span(W, s);
    return W.map((w, k) => (!ok.has(k) && k > lo && k < hi) || (k >= f && k <= l) ? `<mark class="u-diff">${esc(w)}</mark>` : esc(w)).join(' '); };
  return [out(A, okA, da), out(B, okB, db)];
}
const pairView = (d, e) => { const [a, b] = diffMarks(e.v[0].q, e.v[1].q, e.da, e.db);
  return `<div class="u-pair">${fig(d, e.v[0], 'u-pa', a)}<span class="u-pair-vs" aria-hidden="true">≈</span>${fig(d, e.v[1], 'u-pb', b)}</div>`; };
const QN = 8;
let G = null;
UI.mutashabih = {
  home(s, d) {
    const g = st.mt || {}, ok = d.items.filter(e => g[e.id] === 1).length;
    return `${hero(s, d)}<div class="x-qhome"><a class="btn primary x-qgo" href="#${s}/play">${ok ? 'جولة جديدة' : 'اختبر حفظك'}: ${AR(Math.min(QN, d.items.length))} أسئلة</a>
      <p class="x-sub">يطلع لك جزء من آية فيه فراغ، واختر الكلمة الصح من كلمتين. بعدها تشوف الآيتين جنب بعض، ونقول لك ليش كل كلمة في مكانها.</p></div>
      ${defaultHome(s, d).replace(/^[\s\S]*?<label class="x-search">/, '<label class="x-search">')}`;
  },
  route(s, d, kind) { if (kind !== 'play') return false; play(s, d); return true; },
  verses: (s, d, e) => e.v.length === 2 ? pairView(d, e) : versesBlock(d, e),
  head: (s, d, e) => e.ask ? `<p class="u-ask">${esc(e.ask)}</p>` : '',
};
function play(s, d) {
  const g = (st.mt ||= {});
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fresh = d.items.filter(e => g[e.id] !== 1), pool = fresh.length >= QN ? fresh : fresh.concat(shuffle(d.items.filter(e => g[e.id] === 1)));
  G = { s, qs: shuffle(pool).slice(0, QN).map(e => ({ e, opts: shuffle([e.da, e.db]) })), i: 0, score: 0 };
  ask(d);
}
function ask(d) {
  const { s } = G, Q = G.qs[G.i], e = Q.e, R = K.root();
  const gap = esc(e.v[0].q).replace(esc(e.da), '<span class="u-gap" id="uGap">؟</span>');
  R.innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a><span class="x-qcount">${AR(G.i + 1)} من ${AR(G.qs.length)}</span></div>
    <div class="x-qbar">${G.qs.map((x, i) => `<i class="${i < G.i ? (x.ok ? 'ok' : 'no') : i === G.i ? 'on' : ''}"></i>`).join('')}</div>
    <p class="u-ask">${esc(e.ask)}</p>
    <figure class="x-qverse"><blockquote>${gap}</blockquote><figcaption>${where(d, e.v[0])}</figcaption></figure>
    <div class="x-opts u-opts">${Q.opts.map((o, k) => `<button class="x-opt" type="button" data-k="${k}">${esc(o)}</button>`).join('')}</div><div id="xFb"></div>`;
  R.querySelectorAll('.x-opt').forEach(b => b.onclick = () => {
    if (Q.done) return; Q.done = true;
    const ok = Q.opts[+b.dataset.k] === e.da; Q.ok = ok; if (ok) G.score++;
    st.mt[e.id] = ok ? 1 : 0; save();
    R.querySelectorAll('.x-opt').forEach(x => { x.disabled = true; if (Q.opts[+x.dataset.k] === e.da) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    const gp = $('uGap'); gp.textContent = e.da; gp.classList.add(ok ? 'ok' : 'no');
    const last = G.i === G.qs.length - 1, why = e.b.split(/\n\n/)[0];
    $('xFb').innerHTML = `<div class="x-fb ${ok ? 'ok' : 'no'}"><p class="x-fb-k">${ok ? 'صح، ما شاء الله' : 'قريبة، بس الكلمة هنا غير'}</p>${pairView(d, e)}<p>${prose(why)}</p><a class="u-more" href="#${s}/e/${e.id}">الشرح كامل${I.chev}</a></div>
      <button class="btn primary x-qnext" type="button" id="xNext">${last ? 'شوف نتيجتك' : 'اللي بعده'}</button>`;
    $('xNext').onclick = () => { if (last) end(d); else { G.i++; ask(d); scrollTo(0, 0); } };
    $('xFb').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' });
  });
}
function end(d) {
  const { s, score } = G, n = G.qs.length, R = K.root();
  const line = score === n ? 'كاملة! حفظك مضبوط' : score >= n * 0.7 ? 'ممتاز، قريب من الكمال' : score >= n * 0.4 ? 'حلو، وكل جولة تثبت الفروق أكثر' : 'هذي أصعب مواضع الحفظ فعلًا. راجعها وارجع لها';
  R.innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div><div class="x-qend"><p class="x-qend-n">${AR(score)}<span>/${AR(n)}</span></p><h2>${line}</h2></div>
    <div class="x-list">${G.qs.filter(x => !x.ok).map(x => card(s, d, x.e)).join('')}</div>
    <div class="x-qhome"><a class="btn primary x-qgo" href="#${s}/play" id="xAgain">جولة ثانية</a><a class="btn ghost x-qgo" href="#${s}">كل الأزواج</a></div>`;
  if (score === n) K.ctx().confetti(['#C04BC9', '#FFB547', '#2EC4B6', '#5B8DEF']);
  $('xAgain').onclick = ev => { ev.preventDefault(); play(s, d); };
}

// ---------- المحكم والمتشابه: «ردّها للمحكم» brings the clear verse up to the one that needs thought ----------
UI.muhkam = {
  verses: (s, d, e) => e.pair ? '' : versesBlock(d, e),
  mid: (s, d, e) => e.pair ? `<div class="u-join" id="uJoin"><span class="u-join-k">آية تحتاج تأمل</span>${fig(d, e.pair.t, 'u-jt')}
    <button class="btn primary u-join-btn" id="uJoinBtn" type="button">${ic.link}ردّها للمحكم</button>
    <div class="u-jm-wrap"><span class="u-join-k m">الآية الواضحة اللي تبيّنها</span>${fig(d, e.pair.m, 'u-jm')}</div></div>` : '',
  wireEntry() { const b = $('uJoinBtn'); if (b) b.onclick = () => { $('uJoin').classList.add('joined'); b.remove(); }; },
};

// ---------- الحروف المقطعة: the 29 openings, and the 14 letters that light up ----------
const LETTER = { 'ا': 'ألف', 'ل': 'لام', 'م': 'ميم', 'ص': 'صاد', 'ر': 'را', 'ك': 'كاف', 'ه': 'ها', 'ي': 'يا', 'ع': 'عين', 'ط': 'طا', 'س': 'سين', 'ح': 'حا', 'ق': 'قاف', 'ن': 'نون' };
UI.huruf = {
  home(s, d) {
    if (!d.huruf) return defaultHome(s, d);
    const letters = Object.keys(LETTER);
    const tiles = d.huruf.map(([n, h]) => `<button class="u-hf" type="button" data-l="${esc(h.replace(/ /g, ''))}"><b>${esc(h)}</b><small>${d.names[n - 1]}</small><span class="u-hf-say">${[...h.replace(/ /g, '')].map(c => LETTER[c]).join(' ')}</span></button>`).join('');
    return defaultHome(s, d, `<h2 class="x-h2">٢٩ سورة تبدأ بحروف</h2>
      <div class="u-abc" id="uAbc" aria-label="الحروف المستعملة">${letters.map(c => `<span data-c="${c}">${c}</span>`).join('')}</div>
      <p class="x-sub">${AR(letters.length)} حرف، نصف حروف العربية. اضغط على أي سورة وشوف حروفها وكيف تنقرأ.</p><div class="u-hfs" id="uHfs">${tiles}</div>`);
  },
  wire() {
    const abc = $('uAbc'); if (!abc) return;
    $('uHfs').querySelectorAll('.u-hf').forEach(b => b.onclick = () => {
      const on = !b.classList.contains('on'); $('uHfs').querySelectorAll('.u-hf').forEach(x => x.classList.remove('on')); b.classList.toggle('on', on);
      const set = on ? new Set(b.dataset.l) : new Set(); abc.querySelectorAll('span').forEach((x, k) => { x.classList.toggle('on', set.has(x.dataset.c)); x.style.transitionDelay = (k * 25) + 'ms'; });
    });
  },
};

// ---------- جمع القرآن: the journey in stages along one path ----------
const STAGE = {
  nabi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21V9M12 9c0-3 2-5 5-6-1 3-2 5-5 6zM12 12c0-3-2-5-5-6 1 3 2 5 5 6zM12 15.5c0-2.5 2-4 4.5-4.5-.7 2.5-2 4-4.5 4.5z"/></svg>',
  abubakr: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h9l3 3v13H6z"/><path d="M9 10h6M9 13.5h6M9 17h4"/></svg>',
  uthman: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h6.5A2.5 2.5 0 0113 8v12a2 2 0 00-2-2H4zM20 5.5h-6.5A2.5 2.5 0 0011 8v12a2 2 0 012-2h7z"/></svg>',
  baad: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="7" cy="12" r="1.6"/><circle cx="12" cy="8" r="1.6"/><circle cx="17" cy="12" r="1.6"/><path d="M5 17.5c2.5-1.5 11.5-1.5 14 0"/></svg>',
  thiqa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
};
UI.jam = {
  home(s, d) {
    const used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
    return `${hero(s, d)}${searchBox()}<div id="xMain"><h2 class="x-h2">رحلة المصحف</h2><p class="x-sub">من صدور الصحابة وقطع الجلد والعظم، إلى المصحف اللي بين يديك. امشِ معها مرحلة مرحلة.</p>
      <div class="u-road">${used.map(([k, t, h], i) => `<section class="u-stage" style="${hue(h)}"><div class="u-stage-h"><span class="u-stage-ic">${STAGE[k] || I.spark}</span><span><small>المرحلة ${AR(i + 1)}</small><b>${esc(t)}</b></span></div>
        <div class="x-list">${d.items.filter(e => e.g === k).map(e => card(s, d, e, true)).join('')}</div></section>`).join('')}</div>
      ${savedLink(s)}${draftNote}</div>`;
  },
  head: (s, d, e) => e.when ? `<div class="u-when"><span>${esc(e.when)}</span></div>` : '',
};

// ---------- رسم المصحف: the word in ordinary spelling turns into its mushaf spelling ----------
UI.rasm = {
  mid: (s, d, e) => e.rasm ? `<div class="u-rasm">${e.rasm.map((x, k) => `<button class="u-morph" type="button" data-k="${k}" aria-label="بدّل بين الإملاء ورسم المصحف">
      <span class="u-morph-k"><span class="a">بالإملاء اللي تعرفه</span><span class="b">في المصحف</span></span>
      <span class="u-morph-w"><span class="a">${esc(x.im)}</span><span class="b u-uth">${esc(x.w)}</span></span>
      <small>سورة ${d.names[+x.ref.split(':')[0] - 1]} · ${ayahLabel(x.ref.split(':')[1])}</small></button>`).join('')}</div>` : '',
  wireEntry() {
    const ms = K.root().querySelectorAll('.u-morph'); ms.forEach(m => m.onclick = () => m.classList.toggle('on'));
    if (!still()) setTimeout(() => ms.forEach((m, k) => setTimeout(() => m.classList.add('on'), k * 380)), 900);
  },
};

// ---------- القراءات: one switch per reading; the word flips and the meaning under it changes ----------
UI.qiraat = {
  verses(s, d, e) {
    if (!e.qr) return versesBlock(d, e);
    const v = e.v[0], w = e.qr[0].t, body = esc(v.q).replace(esc(w), `<mark class="u-qw">${esc(w)}</mark>`);
    return `${fig(d, v, '', body)}<div class="u-qr" id="uQr">
      <div class="u-seg u-qr-seg" role="tablist">${e.qr.map((r, k) => `<button type="button" role="tab" data-k="${k}" aria-selected="${!k}">${k ? `القراءة ${['', 'الثانية', 'الثالثة', 'الرابعة'][k]}` : 'رواية حفص'}</button>`).join('')}</div>
      <div class="u-qr-stage"><span class="u-qr-word" id="uQrW">${esc(w)}</span></div>
      <p class="u-qr-who" id="uQrWho">${esc(e.qr[0].who)}</p><p class="u-qr-m" id="uQrM">${esc(e.qr[0].m)}</p>
      <div class="u-qr-full" id="uQrFull"></div></div>${e.v.length > 1 ? versesBlock(d, { ...e, v: e.v.slice(1) }) : ''}`;
  },
  wireEntry(s, d, e) {
    const box = $('uQr'); if (!box) return;
    box.querySelectorAll('.u-qr-seg button').forEach(b => b.onclick = () => {
      const r = e.qr[+b.dataset.k];
      box.querySelectorAll('.u-qr-seg button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      const W = $('uQrW'); W.classList.remove('flip'); void W.offsetWidth; if (!still()) W.classList.add('flip');
      setTimeout(() => { W.textContent = r.t; $('uQrWho').textContent = r.who; $('uQrM').textContent = r.m;
        $('uQrFull').innerHTML = r.rt ? `<figure class="x-verse u-rw"><blockquote>${esc(r.rt)}</blockquote><figcaption>الآية كاملة برواية ${esc(r.rn)}</figcaption></figure>` : ''; }, still() ? 0 : 180);
    });
  },
};

// ---------- الوقف والابتداء: tap where to stop; the verse parts there and tells you what it now means ----------
UI.waqf = {
  verses: (s, d, e) => e.cut ? (e.v.length ? versesBlock(d, { ...e, v: e.v.filter(v => !(v.s === e.cut.s && v.a === e.cut.a)) }) : '') : versesBlock(d, e),
  mid(s, d, e) {
    if (!e.cut) return '';
    const W = e.cut.q.split(' '), at = e.cut.stops.map(x => x.at.split(' ').length);
    const words = W.map((w, k) => `<span class="u-w" data-k="${k}">${esc(w)}</span>${at.includes(k + 1) ? `<button class="u-stop" type="button" data-n="${at.indexOf(k + 1)}" aria-label="قف هنا"><i></i></button>` : ''}`).join(' ');
    return `<div class="u-waqf" id="uWaqf"><p class="u-waqf-k">${ic.pen}اضغط على علامة الوقف وشوف وش يصير المعنى</p>
      <div class="u-waqf-v">${words}</div><p class="u-waqf-cap">${where(d, e.cut)}</p><div class="u-waqf-m" id="uWaqfM" aria-live="polite"></div></div>`;
  },
  wireEntry(s, d, e) {
    const box = $('uWaqf'); if (!box) return;
    box.querySelectorAll('.u-stop').forEach(b => b.onclick = () => {
      const st = e.cut.stops[+b.dataset.n], n = st.at.split(' ').length, again = b.classList.contains('on');
      box.querySelectorAll('.u-stop').forEach(x => x.classList.remove('on'));
      box.querySelectorAll('.u-w').forEach(w => w.classList.toggle('after', !again && +w.dataset.k >= n));
      box.classList.toggle('cut', !again); box.classList.toggle('bad', !again && !st.ok);
      if (again) { $('uWaqfM').innerHTML = ''; return; }
      b.classList.add('on');
      $('uWaqfM').innerHTML = `<div class="u-waqf-b ${st.ok ? 'ok' : 'no'}"><b>${st.ok ? 'وقف صحيح' : 'انتبه: هالوقف يغيّر المعنى'}</b><p>${esc(st.m)}</p></div>`;
    });
  },
};

// ---------- آيات الأحكام: «في يومك», a small list you can tick ----------
UI.ahkam = {
  after(s, d, e) {
    if (!e.do) return '';
    const done = ((st.do ||= {})[s + '/' + e.id]) || [];
    return `<div class="u-do" id="uDo"><h2 class="x-h2">${ic.check}في يومك</h2>${e.do.map((t, k) => `<label class="u-do-i${done[k] ? ' on' : ''}"><input type="checkbox" data-k="${k}"${done[k] ? ' checked' : ''}><span class="u-do-box">${ic.check}</span><span>${esc(t)}</span></label>`).join('')}</div>`;
  },
  wireEntry(s, d, e) {
    const box = $('uDo'); if (!box) return;
    box.querySelectorAll('input').forEach(c => c.onchange = () => {
      const k = s + '/' + e.id, arr = (st.do[k] ||= []); arr[+c.dataset.k] = c.checked ? 1 : 0; save();
      c.closest('.u-do-i').classList.toggle('on', c.checked);
      if (e.do.every((x, i) => arr[i])) K.ctx().toast('الله يتقبل منك');
    });
  },
};

// ---------- من باب أولى: the said thing and the unsaid one, joined by an arrow that grows (أولى), stays level (مثله),
// or is cut (a qualifier that does not make the rest allowed) ----------
const SCALE = { awla: ['المذكور في الآية', 'المسكوت عنه، أولى بالحكم', 'من باب أولى'], musawi: ['المذكور في الآية', 'المسكوت عنه، مثله تمامًا', 'بالمساواة'],
  qayd: ['قيد في الآية', 'ما يعني إنه خارج الحكم', 'ليس له مفهوم'] };
UI.awla = {
  mid(s, d, e) {
    const sc = e.scale; if (!sc) return '';
    const [a, b, link] = SCALE[sc.k] || SCALE.awla;
    return `<div class="u-awla u-awla-${sc.k}" id="uAwla" role="group" aria-label="${esc(`${sc.from}، ${link}: ${sc.to}`)}">
      <span class="u-aw-a"><small>${a}</small><b>${esc(sc.from)}</b></span>
      <span class="u-aw-arrow" aria-hidden="true"><i></i><em>${link}</em></span>
      <span class="u-aw-b"><small>${b}</small><b>${esc(sc.to)}</b></span></div>`;
  },
  after: (s, d, e) => UI.ahkam.after(s, d, e),
  wireEntry(s, d, e) {
    UI.ahkam.wireEntry(s, d, e);
    const el = $('uAwla'); if (!el || still()) return;
    const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { el.classList.add('go'); io.disconnect(); } }), { threshold: .5 });
    io.observe(el);
  },
};

// ---------- الوجوه والنظائر: the word in the middle, its meanings around it as petals ----------
UI.wujuh = {
  mid(s, d, e) {
    if (!e.faces) return '';
    const n = e.faces.length;
    return `<div class="u-flower" id="uFlower" style="--n:${n}"><div class="u-core"><b>${esc(e.w || '')}</b><small>${AR(n)} معاني</small></div>
      ${e.faces.map((f, k) => `<button class="u-petal" type="button" data-k="${k}" style="--a:${(360 / n * k).toFixed(1)}deg;--k:${k}"><span>${esc(f.m)}</span></button>`).join('')}</div>
      <div class="u-face" id="uFace" aria-live="polite"><p class="u-face-hint">اضغط على أي معنى وشوف الآية</p></div>`;
  },
  wireEntry(s, d, e) {
    const fl = $('uFlower'); if (!fl) return;
    const w = strip(e.w || '').replace(/^ال/, '');
    fl.querySelectorAll('.u-petal').forEach(b => b.onclick = () => {
      fl.querySelectorAll('.u-petal').forEach(x => x.classList.toggle('on', x === b));
      const f = e.faces[+b.dataset.k];
      const q = esc(f.q).split(' ').map(x => w && strip(x).includes(w) ? `<mark class="u-qw">${x}</mark>` : x).join(' ');
      $('uFace').innerHTML = `<div class="u-face-in" style="--k:${b.dataset.k}"><span class="u-face-m">${esc(f.m)}</span>${fig(d, f, '', q)}<p>${prose(f.d)}</p>
        ${f.src ? `<p class="u-face-src"><b>${esc(f.src.n)}</b>«${esc(f.src.q)}»</p>` : ''}</div>`;
    });
  },
};

// ---------- فضائل السور: a sky of 114 surahs where the ones with an authentic virtue shine ----------
UI.fadail = {
  hdFirst: true,
  home(s, d) {
    const star = {}; for (const e of d.items) for (const n of e.ss || []) (star[n] ||= []).push(e);
    const sky = d.names.map((nm, i) => { const n = i + 1, es = star[n];
      return es ? `<a class="u-star" href="#${s}/e/${es[0].id}" style="--i:${i}" aria-label="سورة ${nm}"><i></i><small>${nm}</small></a>` : `<span class="u-dot" title="سورة ${nm}"></span>`; }).join('');
    return defaultHome(s, d, `<h2 class="x-h2">${I.spark}سماء السور</h2><p class="x-sub">كل نقطة سورة بترتيب المصحف. اللي تلمع صح فيها فضل في صحيح البخاري أو مسلم.</p><div class="u-sky">${sky}</div>`);
  },
};

// ---------- مناهج المفسرين: a shelf of books, and «عدسات»: one verse through several books ----------
UI.manahij = {
  home(s, d) {
    const books = d.items.filter(e => e.g === 'kutub');
    const shelf = books.length ? `<h2 class="x-h2">${I.book}رف التفاسير</h2><div class="u-shelf-box"><div class="u-books">${books.map((e, k) => `<a class="u-book" href="#${s}/e/${e.id}" style="--h:${(k * 47 + 15) % 360};--t:${(k * 37) % 5}"><b>${esc(e.t.length > 26 ? (e.book && SEC_BOOK[e.book]) || e.t : e.t)}</b>${e.died ? `<small>${esc(e.died)}</small>` : ''}</a>`).join('')}</div><i class="u-wood"></i></div>` : '';
    const lens = (d.lens || []).length ? `<h2 class="x-h2">${ic.eye}عدسات: آية وحدة بعيون كثيرة</h2><p class="x-sub">نفس الآية، وكل كتاب يشرحها بطريقته. اضغط على اسم الكتاب وشوف نص كلامه.</p>
      ${d.lens.map((l, i) => `<div class="u-lens" data-i="${i}">${fig(d, l)}<p class="u-lens-note">${esc(l.note)}</p>
        <div class="u-lens-tabs" role="tablist">${l.items.map((x, k) => `<button type="button" role="tab" data-k="${k}" aria-selected="${!k}">${esc(x.n.split('،')[0])}</button>`).join('')}</div>
        <div class="u-lens-out"></div></div>`).join('')}` : '';
    return defaultHome(s, d, shelf + lens);
  },
  wire(s, d) {
    K.root().querySelectorAll('.u-book').forEach(a => a.onclick = ev => { if (still()) return; ev.preventDefault(); a.classList.add('out'); setTimeout(() => { location.hash = a.getAttribute('href'); }, 260); });
    K.root().querySelectorAll('.u-lens').forEach(box => {
      const l = d.lens[+box.dataset.i], out = box.querySelector('.u-lens-out');
      const showK = k => { const x = l.items[k]; out.innerHTML = `<div class="u-lens-q"><b>${esc(x.n)}</b><blockquote>«${esc(x.q)}»</blockquote><p>${esc(x.say)}</p></div>`;
        box.querySelectorAll('.u-lens-tabs button').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.k === k))); };
      box.querySelectorAll('.u-lens-tabs button').forEach(b => b.onclick = () => showK(+b.dataset.k)); showK(0);
    });
  },
  head: (s, d, e) => e.died || e.kind ? `<div class="x-meta">${e.died ? `<span><small>توفي</small><b>${esc(e.died)}</b></span>` : ''}${e.kind ? `<span><small>نوع الكتاب</small><b>${esc(e.kind)}</b></span>` : ''}</div>` : '',
};
const SEC_BOOK = { tabari: 'الطبري', ibnkathir: 'ابن كثير', baghawi: 'البغوي', qurtubi: 'القرطبي', saadi: 'السعدي', muyassar: 'الميسر', mukhtasar: 'المختصر', tanwir: 'ابن عاشور', adwa: 'أضواء البيان', bahr: 'البحر المحيط', kashshaf: 'الكشاف', razi: 'الرازي', alusi: 'الآلوسي', abusuud: 'أبو السعود', biqai: 'نظم الدرر', uthaymeen: 'ابن عثيمين', shawkani: 'فتح القدير', tabari2: '' };
})();
