// «قد فعلتُ: خواتيم سورة البقرة» (scripts/isr.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI.
// The home draws the two verses as a path: every phrase is a door to its station, and the إصر phrase opens onto the
// shelf «كان عليهم، وصار لنا». Each card of that shelf shows what was on them and what became ours, the second sliding
// in over the first, each with what it rests on (a verse, a sound hadith, a companion's saying). Every entry ends with
// «وأنت؟». #qadfaalt/f/<id> plays a moving scene (مشهد متحرك) that tells its story by itself, captions inside the stage.
// Motion is gentle and stops under prefers-reduced-motion: a scene then moves one tap at a time.
const ISR = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, I, hue, hero, searchBox, savedLink, draftNote, isRead } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  you: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M10 7l-5 5 5 5"/></svg>',
};
const W = 800, H = 500;

// ---------- the picture of the scene: a night sky, people with no faces, a weight that comes down and is lifted ----------
const L = (id, cls, body) => `<g data-l="${id}" class="qf-l ${cls}">${body}</g>`;
const stars = () => { let r = 7, o = ''; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 70; i++) o += `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 300).toFixed(0)}" r="${(0.6 + rnd() * 1.4).toFixed(1)}" style="--tw:${(2 + rnd() * 4).toFixed(1)}s"/>`; return o; };
const person = (x, y, h) => `<g transform="translate(${x} ${y})"><circle cx="0" cy="${-h - 13}" r="12"/><path d="M-17 0 Q-19 ${-h * .6} -10 ${-h} L10 ${-h} Q19 ${-h * .6} 17 0 Z"/></g>`;
const crowd = h => [150, 235, 320, 400, 480, 565, 650].map((x, i) => person(x, 430 + (i % 2) * 8, h - (i % 3) * 6)).join('');
const ART = {
  nuzul: () => `<defs><radialGradient id="qfGlow" cx="50%" cy="0%" r="75%"><stop offset="0" stop-color="#ffe3a3" stop-opacity=".55"/><stop offset="1" stop-color="#ffe3a3" stop-opacity="0"/></radialGradient></defs>
    ${L('sky', 'qf-sky', `<g class="qf-stars">${stars()}</g><path d="M0 455 Q400 430 800 455 V500 H0Z" class="qf-ground"/>`)}
    ${L('light', 'qf-fade', `<rect width="${W}" height="${H}" fill="url(#qfGlow)"/>`)}
    ${L('weight', 'qf-weight', `<rect x="120" y="250" width="560" height="64" rx="14" class="qf-block"/><path d="M130 250 L670 250" class="qf-crack"/>`)}
    ${L('lift', 'qf-lift', `<rect x="120" y="250" width="560" height="64" rx="14" class="qf-block"/>`)}
    ${L('stand', 'qf-fade qf-people', crowd(70))}
    ${L('kneel', 'qf-fade qf-people', crowd(40))}
    ${L('ring', 'qf-fade', `<circle cx="400" cy="200" r="70" class="qf-ring"/><circle cx="400" cy="200" r="110" class="qf-ring two"/>`)}
    ${L('words', 'qf-rise', [0, 1, 2].map(i => `<rect x="${250 + i * 25}" y="${330 - i * 34}" width="${300 - i * 50}" height="10" rx="5" class="qf-word" style="--d:${i * .35}s"/>`).join(''))}
    ${L('dua', 'qf-rise', [0, 1, 2, 3].map(i => `<path d="M${250 + i * 100} 380 C${240 + i * 100} 300 ${280 + i * 100} 220 ${260 + i * 100} 120" class="qf-dua" style="--d:${i * .3}s"/>`).join(''))}
    ${L('answer', 'qf-fade', [0, 1, 2, 3].map(i => `<circle cx="${260 + i * 100}" cy="118" r="9" class="qf-ans" style="--d:${.4 + i * .35}s"/>`).join(''))}`,
};

// ---------- the scene player ----------
const P = { timer: 0, at: 0, paused: false };
const halt = () => { clearTimeout(P.timer); P.timer = 0; };
function sceneScreen(s, d, id) {
  const F = (d.films || []).find(f => f.id === id); if (!F || !ART[F.id]) return K.notFound(s);
  const reduce = still(), N = F.s.length;
  K.root().innerHTML = `<div class="qf-film"><div class="x-top"><a class="round" href="#${s}" aria-label="سكّر">${ic.x}</a><span class="qf-film-t">${esc(F.t)}</span><button class="round" id="qfTopShare" type="button" aria-label="شارك المشهد">${I.share}</button></div>
    <div class="qf-stage" id="qfStage" role="button" tabindex="0" aria-label="المشهد: اضغط يسار للي بعده، ويمين للي قبله، والوسط للإيقاف">
      <svg class="qf-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[F.id]()}</svg>
      <p class="qf-big" id="qfBig" aria-hidden="true"></p>
      <div class="qf-cap" id="qfCap" aria-live="polite"></div>
      <div class="qf-end" id="qfEnd"></div>
      <span class="qf-pause" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></span>
    </div>
    <div class="qf-bar" aria-hidden="true">${F.s.map(() => '<i></i>').join('')}</div>
    ${reduce ? '<p class="qf-hint">الحركة متوقفة في جهازك: اضغط يسار الصورة للقطة اللي بعدها، ويمينها للي قبلها.</p>' : '<p class="qf-hint">اضغط يسار المشهد للقطة اللي بعدها، ويمينه للي قبلها، ووسطه للإيقاف.</p>'}
    <details class="x-src"><summary>${I.book}<span>الحديث اللي يحكيه المشهد <b>${esc(F.hdHead || 'صحيح مسلم')}</b></span></summary>
      ${F.hdNote ? `<p class="x-src-note">${esc(F.hdNote)}</p>` : ''}
      ${F.hd.map(x => `<p class="x-src-q"><b>${esc(x.n)}، ${esc(x.k)}</b>«${esc(x.q)}»</p>`).join('')}
      <p class="x-src-note">ما رسمنا وجه أحد، ولا النبي صلى الله عليه وسلم ولا أصحابه. الأشكال رموز تمثّل المعنى، مو صورة لما حدث.</p></details>
    ${F.e && d.byId[F.e] ? `<a class="qf-more" href="#${s}/e/${F.e}">اقرأ القصة كاملة: ${esc(d.byId[F.e].t)}${I.chev}</a>` : ''}${draftNote}</div>`;
  window.scrollTo(0, 0);
  const st0 = $('qfStage'), layers = [...st0.querySelectorAll('[data-l]')], bars = [...K.root().querySelectorAll('.qf-bar i')];
  const gone = () => !st0.isConnected;
  function scene() {
    if (gone()) return halt();
    bars.forEach((b, i) => b.classList.toggle('on', i <= P.at));
    if (P.at >= N) return finish();
    const c = F.s[P.at], on = new Set(c.on || []);
    layers.forEach(l => l.classList.toggle('on', on.has(l.dataset.l)));
    const cap = $('qfCap'), big = $('qfBig');
    cap.classList.remove('in'); big.classList.remove('in'); st0.classList.remove('done');
    setTimeout(() => {
      if (gone()) return;
      cap.innerHTML = `<p>${esc(c.c)}</p>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}`; cap.classList.add('in');
      big.textContent = c.big || ''; big.classList.toggle('verse', /^﴿/.test(c.big || '')); if (c.big) big.classList.add('in');
    }, reduce ? 0 : 420);
    next(c.d * 1000);
  }
  function finish() {
    halt(); $('qfCap').classList.remove('in'); $('qfBig').classList.remove('in');
    st0.classList.add('done');
    $('qfEnd').innerHTML = `<div>${F.end.v.map(v => `<p class="qf-v">﴿${esc(v.q)}﴾</p><small>سورة ${d.names[+v.n.split(':')[0] - 1]} · ${AR(v.n.split(':')[1])}</small>`).join('')}
      <p class="qf-say">${esc(F.end.say)}</p><div class="qf-acts"><button class="btn primary" id="qfAgain" type="button">شغّله مرة ثانية</button><button class="btn ghost" id="qfShare" type="button">شارك</button></div></div>`;
    $('qfAgain').onclick = ev => { ev.stopPropagation(); P.at = 0; P.paused = false; st0.classList.remove('paused'); scene(); };
    $('qfShare').onclick = ev => { ev.stopPropagation(); share(); };
  }
  const share = () => { const v = F.end.v[0], [vs, va] = v.n.split(':'); K.stageShare({ k: 'note', label: K.SEC[s].t, title: F.t, text: `${F.s.map(x => x.c).slice(0, 4).join('، ')}.\n\n${F.end.say}`, at: { s: +vs, a: va, q: v.q }, num: +vs, link: `${s}/f/${F.id}`, src: F.hdHead || 'صحيح مسلم', id: 'qff' + F.id }); };
  function next(ms) { halt(); if (!P.paused && !reduce) P.timer = setTimeout(() => { P.at++; scene(); }, ms); }
  // Jump to a shot (N is the end screen): it shows at once, and its timer starts again unless the scene is paused.
  const go = i => { if (gone() || i < 0 || i > N || i === P.at) return; halt(); P.at = i; $('qfEnd').innerHTML = ''; scene(); };
  const toggle = () => {
    if (P.at >= N) return;
    if (reduce) return go(P.at + 1);
    P.paused = !P.paused; st0.classList.toggle('paused', P.paused);
    if (P.paused) halt(); else next(1200);
  };
  K.stageNav(st0, { next: () => go(P.at + 1), prev: () => go(P.at - 1), toggle });
  $('qfTopShare').onclick = ev => { ev.stopPropagation(); share(); };
  P.at = 0; P.paused = false; scene();
}
addEventListener('hashchange', () => { if (!/^#qadfaalt\/f\//.test(location.hash)) halt(); });

// ---------- the two verses as a path of phrases ----------
function path(s, d) {
  const st = d.items.filter(e => e.g === 'jumal' && e.phrase);
  return (d.two || []).map((t, k) => {
    let at = 0, o = '';
    const hits = st.map(e => ({ e, i: t.indexOf(e.phrase) })).filter(x => x.i >= 0).sort((a, b) => a.i - b.i);
    for (const { e, i } of hits) {
      if (i < at) continue;
      o += esc(t.slice(at, i));
      o += `<a class="qf-ph${e.id === 'j-isr' ? ' hot' : ''}${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}">${esc(e.phrase)}</a>`;
      at = i + e.phrase.length;
    }
    return `<p class="qf-verse">${o}${esc(t.slice(at))} <span class="qf-n">﴿${AR(285 + k)}﴾</span></p>`;
  }).join('');
}
const tag = (d, x) => `<span class="qf-tag" data-t="${x.tag}">${esc((d.tags || {})[x.tag] || '')}</span>`;
function shelf(s, d, k) {
  const list = d.items.filter(e => e.g === k); if (!list.length) return '';
  const g = d.group[k];
  const cards = k === 'qabl'
    ? `<div class="qf-cmp-list">${list.map((e, i) => `<a class="qf-mini${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="--i:${i}">
        <span class="qf-mini-k"><small>كان عليهم</small>${esc(e.kan.t)}</span><span class="qf-mini-ar">${ic.arrow}</span><span class="qf-mini-s"><small>وصار لنا</small>${esc(e.sar.t)}</span></a>`).join('')}</div>`
    : k === 'jumal'
      ? `<ol class="qf-stations">${list.map((e, i) => `<li><a class="${isRead(s, e.id) ? 'read' : ''}" href="#${s}/e/${e.id}"><span class="qf-st-n">${AR(i + 1)}</span><span><b>${esc(e.t)}</b><small>${esc(e.h)}</small></span></a></li>`).join('')}</ol>`
      : `<div class="x-list">${list.map(e => K.card(s, d, e, true)).join('')}</div>`;
  return `<section class="qf-shelf" style="${hue(g.h)}"><h2 class="x-h2" id="xg-${k}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small></h2>${cards}</section>`;
}

UI.qadfaalt = {
  home(s, d) {
    const F = (d.films || [])[0];
    return `${hero(s, d)}
      <p class="x-sub qf-intro">آخر آيتين في سورة البقرة. لما نزلت الآية اللي قبلها خاف الصحابة وقالوا «لا نطيقها»، فعلّمهم النبي صلى الله عليه وسلم يقولون «سمعنا وأطعنا»، فنزلت هالآيتين، ومع كل دعوة فيها جاء الجواب من الله: «قد فعلت». هنا نمشي معها جملة جملة، ونوقف عند «ولا تحمل علينا إصرا»: وش هو الإصر، ووش كان على اللي قبلنا، وكيف خفّف الله عنا.</p>
      <div class="qf-two"><span class="qf-two-k">الآيتين، اضغط على أي جملة</span>${path(s, d)}</div>
      ${F && ART[F.id] ? `<a class="qf-fcard" href="#${s}/f/${F.id}"><span class="qf-fcard-art"><svg class="qf-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[F.id]().replace(/data-l="(sky|stand|light|dua|answer)" class="qf-l /g, 'data-l="$1" class="qf-l on ')}</svg><span class="qf-fcard-go">${ic.play}</span></span>
        <span class="qf-fcard-in"><small>${esc(F.k)} · أقل من دقيقة</small><b>${esc(F.t)}</b><span>من «لا نطيقها» إلى «قد فعلت»، يشتغل لحاله</span></span></a>` : ''}
      ${searchBox()}<div id="xMain">${d.groups.map(([k]) => shelf(s, d, k)).join('')}${savedLink(s)}${draftNote}</div>`;
  },
  route(s, d, kind, id) {
    if (kind === 'f') { sceneScreen(s, d, id); return true; }
    return false;
  },
  head(s, d, e) {
    if (e.g === 'jumal' && e.phrase) {
      const st = d.items.filter(x => x.g === 'jumal'), n = st.indexOf(e);
      return `<div class="qf-station"><span class="qf-station-k">المحطة ${AR(n + 1)} من ${AR(st.length)}</span><p>${esc(e.phrase)}</p>
        <span class="qf-dots" aria-hidden="true">${st.map((x, i) => `<i class="${i === n ? 'on' : i < n ? 'past' : ''}"></i>`).join('')}</span></div>`;
    }
    if (e.kan && e.sar) return `<div class="qf-cmp" id="qfCmp"><div class="qf-side kan"><small>كان عليهم</small><b>${esc(e.kan.t)}</b><p>${esc(e.kan.d)}</p>${tag(d, e.kan)}</div>
      <span class="qf-cmp-ar" aria-hidden="true">${ic.arrow}</span>
      <div class="qf-side sar"><small>وصار لنا</small><b>${esc(e.sar.t)}</b><p>${esc(e.sar.d)}</p>${tag(d, e.sar)}</div></div>`;
    const F = e.g === 'layla' && (d.films || []).find(f => f.e === e.id);
    return F ? `<a class="qf-more top" href="#${s}/f/${F.id}">${ic.play}شوف القصة مشهد متحرك (أقل من دقيقة)${I.chev}</a>` : '';
  },
  after(s, d, e) {
    return e.amal ? `<div class="qf-you"><span class="qf-you-k">${ic.you}وأنت؟</span><p>${prose(e.amal)}</p></div>` : '';
  },
  wireEntry(s, d, e) {
    const c = $('qfCmp'); if (!c || still()) return;
    c.classList.add('qf-go');
  },
};
return {};
})();
