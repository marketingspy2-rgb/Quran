// «فأتوا بسورة» (scripts/ijaz.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI.
// A home with the verse of the challenge, the short film of the challenge (التحدي ينزل درجة درجة), «خريطة الأبواب»
// (the doors of i'jaz, each jumping to its shelf) and the shelves. Each entry ends with «وش قال العلماء» (the scholars
// in a line), «وش يعني لك», «شواهد من عجائب القرآن» (wonders that show the same door, opening in that section) and
// entries of other sections that go with it. The film opens the entry of the challenge. Motion stops under
// prefers-reduced-motion: the film then shows its last picture with the verse.
const IJAZ = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const S_ID = 'ijaz', FILM_ON = 'tahaddi-daraj';
const ic = {
  scholar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h5.5A2.5 2.5 0 0113 7v13a2 2 0 00-2-2H5zM19 4.5h-5.5A2.5 2.5 0 0011 7v13a2 2 0 012-2h6z"/></svg>',
  you: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2 6.5L20.5 12 14 14.5 12 21l-2-6.5L3.5 12 10 9.5z"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
};
// One small drawing for each door.
const DOOR = {
  fahm: '<circle cx="12" cy="12" r="8"/><path d="M12 8v.5M12 11v5"/>',
  tahaddi: '<path d="M4 6h6v4h5v4h5v4"/><path d="M4 6v12h16"/>',
  tathir: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  shahid: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/><path d="M16.5 4.5l2 2 3-3"/>',
  ghayb: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  bayan: '<path d="M4 18h16M6 14l4-9 4 9M7.5 11h5M16 6h4M16 10h4"/>',
  ihkam: '<path d="M4 12h4l2-6 4 12 2-6h4"/>',
  tashri: '<path d="M12 4v16M5 8h14M7 8l-3 6a3 3 0 006 0zM17 8l-3 6a3 3 0 006 0z"/>',
  hadhar: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/>',
};
const doorIcon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${DOOR[k] || DOOR.fahm}</svg>`;

function icard(s, d, e, i) {
  const g = d.group[e.g], v = e.v[0];
  return `<a class="ij-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)};--i:${Math.min(i, 14)}">
    <b>${prose(e.t)}</b><small>${esc(e.h)}</small>
    <span class="ij-card-s">${v ? `سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}` : ''}${e.id === FILM_ON ? ` <i class="ij-card-f">${ic.play}مشهد متحرك</i>` : ''}${e.sh ? ` <i class="ij-card-w">${AR(e.sh.length)} شاهد</i>` : ''}</span></a>`;
}

UI[S_ID] = {
  home(s, d) {
    const S = d.stats || { g: {}, sh: 0 };
    const read = d.items.filter(e => isRead(s, e.id)).length;
    const used = d.groups.filter(([k]) => S.g[k]);
    const film = d.byId[FILM_ON];
    let i = 0;
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(d.items.length)} مدخل`}</span>`)}
      <figure class="ij-ayah"><blockquote>وَإِنْ كُنْتُمْ فِي رَيْبٍ مِمَّا نَزَّلْنَا عَلَىٰ عَبْدِنَا فَأْتُوا بِسُورَةٍ مِنْ مِثْلِهِ</blockquote><figcaption>سورة البقرة · ${ayahLabel('23')}</figcaption></figure>
      <p class="x-sub ij-intro">«معجزة» يعني شي يعجز الناس إنهم يسوون مثله، يشهد إن اللي جاب به صادق. والقرآن ما صار معجزة من باب واحد: من كلماته، ومن أثره في القلوب، ومن حال النبي ﷺ اللي جاب به، ومن أخبار ما كان يعرفها أحد، ومن أحكامه. وكل باب هنا تقدر تقراه لحاله.</p>
      ${film ? `<a class="ij-film-card" href="#${s}/e/${film.id}"><span class="ij-film-art" aria-hidden="true"><i style="--k:0"></i><i style="--k:1"></i><i style="--k:2"></i><i style="--k:3"></i></span>
        <span class="ij-film-in"><small>مشهد متحرك · أقل من دقيقة</small><b>${prose(film.t)}</b><span>${esc(film.h)}</span></span><span class="ij-film-go" aria-hidden="true">${ic.play}</span></a>` : ''}
      <section class="ij-doors" aria-label="خريطة الأبواب"><h2 class="x-h2">من كم باب صار القرآن معجز؟<small>اختر باب وابدأ منه</small></h2>
        <ol>${used.map(([k, t, h], j) => `<li style="${hue(h)};--j:${j}"><a href="#xg-${k}"><span class="ij-door-i">${doorIcon(k)}</span><b>${esc(t)}</b><small>${AR(S.g[k])} ${S.g[k] > 2 && S.g[k] < 11 ? 'مداخل' : 'مدخل'}</small></a></li>`).join('')}</ol></section>
      ${S.sh ? `<a class="ij-wn" href="#wonders"><span>${ic.spark}</span><span><b>${AR(S.sh)} شاهد من «عجائب القرآن»</b><small>الأمثلة على كل باب موجودة هناك، وتلقاها مربوطة تحت كل مدخل هنا</small></span>${I.chev}</a>` : ''}
      ${searchBox()}<div id="xMain">
      ${used.map(([k, t, h, line]) => `<h2 class="x-h2 ij-shelf" id="xg-${k}" style="${hue(h)}"><span class="ij-shelf-i">${doorIcon(k)}</span>${esc(t)}<small>${esc(line)}</small></h2>
        <div class="ij-cards">${d.items.filter(e => e.g === k).map(e => icard(s, d, e, i++)).join('')}</div>`).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    // A door on the map scrolls to its shelf without changing the address.
    K.root().querySelectorAll('.ij-doors a').forEach(a => a.onclick = ev => { ev.preventDefault(); const t = document.getElementById(a.getAttribute('href').slice(1)); if (t) t.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); });
  },
  head(s, d, e) { return e.id === FILM_ON ? filmHTML() : ''; },
  after(s, d, e) {
    const rel = (e.rel || []).filter(r => K.SEC[r.x]);
    return `${e.ulama ? `<div class="ij-box ij-ulama"><span class="ij-k">${ic.scholar}وش قال العلماء</span><p>${prose(e.ulama)}</p></div>` : ''}
      ${e.ant ? `<div class="ij-box ij-ant"><span class="ij-k">${ic.you}وش يعني لك</span><p>${prose(e.ant)}</p></div>` : ''}
      ${e.sh && e.sh.length ? `<section class="ij-sh"><span class="ij-k">${ic.spark}شواهد من «عجائب القرآن»</span><p class="ij-sh-l">أمثلة على نفس الباب، كل واحد بقصته:</p>
        <div class="ij-sh-row">${e.sh.map((w, k) => `<a href="#wonders/${w.id}" style="--k:${k}"><small>${esc(w.c)}</small><b>${esc(w.t)}</b></a>`).join('')}</div></section>` : ''}
      ${rel.length ? `<div class="ij-rel"><span class="ij-k">${ic.link}يكمّل الموضوع</span>${rel.map(r => `<a href="#${r.x}/e/${r.id}"><small>${esc(K.SEC[r.x].t)}</small><b>${prose(r.t)}</b>${I.chev}</a>`).join('')}</div>` : ''}`;
  },
  wireEntry(s, d, e) { if (e.id === FILM_ON) wireFilm(); },
};

// ---------- the film of the challenge ----------
// Beats on an SVG stage, each with a short caption: the Quran is called «his own words»; the challenge asks for a
// discourse like it, then ten surahs, then one surah; then «ولن تفعلوا». Each step leaves a stair behind, and the
// last stair is an empty square. It starts on a tap (sound needs one), pauses on a tap, and ends on the verse.
const NS = 'http://www.w3.org/2000/svg';
const END = ['﴿وَإِنْ كُنْتُمْ فِي رَيْبٍ مِمَّا نَزَّلْنَا عَلَىٰ عَبْدِنَا فَأْتُوا بِسُورَةٍ مِنْ مِثْلِهِ وَادْعُوا شُهَدَاءَكُمْ مِنْ دُونِ اللَّهِ إِنْ كُنْتُمْ صَادِقِينَ﴾', 'البقرة ٢٣'];
function filmHTML() {
  return `<div class="ij-film"><div class="ij-stage" id="ijStage" role="button" tabindex="0" aria-label="مشهد التحدي: اضغط للإيقاف المؤقت">
      <svg viewBox="0 0 400 500" aria-hidden="true" id="ijSvg"></svg>
      <div class="ij-bars" id="ijBars"></div>
      <button class="ij-mute" id="ijMute" type="button" aria-label="الصوت" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w" d="M16 9a4 4 0 010 6"/></svg></button>
      <div class="ij-pause" aria-hidden="true"><span>${ic.play}</span></div>
      <div class="ij-cap" id="ijCap" aria-live="polite"></div>
      <div class="ij-start" id="ijStart"><button type="button" id="ijGo">${ic.play}شغّل المشهد</button><p>أقل من دقيقة · بصوت هادئ</p></div>
      <div class="ij-end" id="ijEnd"><p class="v">${esc(END[0])}</p><p class="r">${esc(END[1])}</p><button type="button" id="ijAgain">شاهد مرة ثانية</button></div>
    </div></div>`;
}
function wireFilm() {
  const st = $('ijStage'); if (!st) return;
  const svg = $('ijSvg'), cap = $('ijCap'), bars = $('ijBars');
  let ac = null, muted = false;
  const el = (t, at, p = svg) => { const x = document.createElementNS(NS, t); for (const k in at) x.setAttribute(k, at[k]); p.appendChild(x); return x; };
  const snd = {
    pluck(fr = 660, v = .05) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = fr; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + .6); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .65); },
    low() { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, ac.currentTime); o.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 1.6); g.gain.setValueAtTime(.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + 1.8); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 1.9); },
    hum(fs = [196, 247, 294]) { if (!ac || muted) return; fs.forEach((fr, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fr; g.gain.value = 0; g.gain.linearRampToValueAtTime(.022, ac.currentTime + 1.4 + i * .3); g.gain.linearRampToValueAtTime(0, ac.currentTime + 5.5); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 5.7); }); },
  };
  const say = (t, small) => { cap.classList.remove('on'); setTimeout(() => { cap.innerHTML = `${t.startsWith('﴿') ? `<span class="ayah">${esc(t)}</span>` : esc(t)}${small ? `<small>${esc(small)}</small>` : ''}`; cap.classList.add('on'); }, 350); };

  // The stage: a night sky, a low town, the four blocks (the whole, ten, one, nothing) and the stairs they leave.
  svg.innerHTML = `<defs><radialGradient id="ijLt" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient></defs>
    <g class="ij-stars"></g><g class="ij-town"></g><circle class="ij-lamp" cx="212" cy="404" r="34" fill="url(#ijLt)" stroke="none"/>
    <g class="ij-words"></g><g class="ij-blocks"></g><rect class="ij-beam" x="82" y="-20" width="60" height="200" fill="url(#ijLt)" stroke="none"/>`;
  const q = c => svg.querySelector(c);
  const stars = q('.ij-stars'), town = q('.ij-town'), words = q('.ij-words'), blocks = q('.ij-blocks'), beam = q('.ij-beam'), lamp = q('.ij-lamp');
  for (let k = 0; k < 46; k++) el('circle', { cx: (k * 97) % 400, cy: (k * 53) % 300, r: k % 5 ? .9 : 1.5, fill: '#fff', opacity: .25 + (k % 4) * .15 }, stars);
  [[0, 420, 60, 80], [52, 400, 50, 100], [96, 430, 70, 70], [160, 410, 44, 90], [196, 392, 36, 108], [226, 418, 64, 82], [284, 404, 48, 96], [326, 426, 80, 74]]
    .forEach(([x, y, w, h], k) => { el('rect', { x, y, width: w, height: h, fill: k % 2 ? '#191c2e' : '#14172a' }, town); if (k === 4) el('rect', { x: x + 13, y: y + 18, width: 10, height: 14, rx: 2, fill: '#ffd98a' }, town); });
  const WORDS = ['شاعر', 'ساحر', 'كاهن', 'ألّفه', 'أساطير', 'افتراه'];
  WORDS.forEach((w, k) => { const t = el('text', { x: 60 + (k % 3) * 140, y: 250 + Math.floor(k / 3) * 70 + (k % 2) * 14, 'text-anchor': 'middle', class: 'ij-w' }, words); t.textContent = w; t.style.setProperty('--k', k); });
  // Each block is drawn around (0,0) and moved with a CSS transform.
  const mk = (cls, draw, label) => { const g = el('g', { class: 'ij-b ' + cls }, blocks); draw(g); const t = el('text', { x: 0, y: 0, 'text-anchor': 'middle', class: 'ij-lab' }, g); t.textContent = label; return g; };
  const lines = (g, x, y, w, n, gap) => { for (let k = 0; k < n; k++) el('rect', { x, y: y + k * gap, width: k % 4 === 3 ? w * .6 : w, height: 2.4, rx: 1.2, fill: '#b9a986' }, g); };
  const b1 = mk('b1', g => { el('rect', { x: -84, y: -104, width: 168, height: 208, rx: 12, fill: '#f4ead8' }, g); el('rect', { x: -74, y: -94, width: 148, height: 188, rx: 8, fill: 'none', stroke: '#d8c7a2', 'stroke-width': 1.4 }, g); lines(g, -62, -80, 124, 17, 10); }, 'كلام مثله');
  const b2 = mk('b2', g => { for (let k = 0; k < 10; k++) { const x = -88 + (k % 5) * 36, y = -46 + Math.floor(k / 5) * 50; el('rect', { x, y, width: 30, height: 42, rx: 5, fill: '#f4ead8', class: 'ij-t', style: `--k:${k}` }, g); lines(g, x + 6, y + 8, 18, 4, 7); } }, 'عشر سور');
  const b3 = mk('b3', g => { el('rect', { x: -32, y: -44, width: 64, height: 88, rx: 8, fill: '#f4ead8' }, g); lines(g, -20, -26, 40, 3, 14); }, 'سورة وحدة');
  const b4 = mk('b4', g => { el('rect', { x: -32, y: -44, width: 64, height: 88, rx: 8, fill: 'none', stroke: '#ffe2a8', 'stroke-width': 2, 'stroke-dasharray': '6 6', class: 'ij-empty' }, g); }, '');
  [b1, b2, b3].forEach(g => g.lastChild.setAttribute('y', g === b1 ? 128 : g === b2 ? 64 : 66));
  // Where each block sits: in the middle while it is asked for, then up on its stair.
  const SPOT = { mid: [200, 228, 0.82], s1: [330, 92, 0.36], s2: [250, 124, 0.36], s3: [180, 150, 0.55], s4: [112, 182, 0.55] };
  const at = (g, p, show = true) => { const [x, y, k] = SPOT[p]; g.style.transform = `translate(${x}px,${y}px) scale(${k})`; g.classList.toggle('on', show); g.classList.toggle('up', p !== 'mid'); };
  const reset = () => {
    st.classList.remove('ij-dim', 'ij-dawn'); words.classList.remove('on', 'off'); beam.classList.remove('on'); lamp.classList.remove('off');
    [b1, b2, b3, b4].forEach(g => { g.classList.remove('on', 'small', 'fall', 'glow'); at(g, 'mid', false); });
  };
  const B = [
    { ms: 4200, go() { snd.hum(); say('مكة. رجل منهم يتلو عليهم كلام، ويقول: هذا من عند الله.'); } },
    { ms: 4600, go() { words.classList.add('on'); snd.pluck(330, .03); say('﴿أَمْ يَقُولُونَ تَقَوَّلَهُ﴾', 'قالوا: هو اللي ألّفه · الطور ٣٣'); } },
    { ms: 5200, go() { words.classList.add('off'); lamp.classList.add('off'); st.classList.add('ij-dim'); at(b1, 'mid'); snd.pluck(523); say('﴿فَلْيَأْتُوا بِحَدِيثٍ مِثْلِهِ إِنْ كَانُوا صَادِقِينَ﴾', 'إذا بشر ألّفه، فأنتم بشر: هاتوا مثله · الطور ٣٤'); } },
    { ms: 3400, go() { b1.classList.add('small'); say('ما جابوا شي.'); } },
    { ms: 5400, go() { at(b1, 's1'); at(b2, 'mid'); snd.pluck(587); say('﴿فَأْتُوا بِعَشْرِ سُوَرٍ مِثْلِهِ مُفْتَرَيَاتٍ﴾', 'عشر بس، وحتى لو مكذوبة · هود ١٣'); } },
    { ms: 3600, go() { b2.classList.add('fall'); say('ولا عشر.'); } },
    { ms: 5200, go() { at(b2, 's2'); at(b3, 'mid'); snd.pluck(659); say('﴿فَأْتُوا بِسُورَةٍ مِثْلِهِ﴾', 'سورة وحدة · يونس ٣٨'); } },
    { ms: 4200, go() { b3.classList.add('small'); say('سورة وحدة بس. وأقصر سورة في القرآن ثلاث آيات.'); } },
    { ms: 5400, go() { at(b3, 's3'); at(b4, 'mid'); snd.low(); say('﴿فَإِنْ لَمْ تَفْعَلُوا وَلَنْ تَفْعَلُوا﴾', 'وقالها لهم مقدمًا: ولن تقدرون · البقرة ٢٤'); } },
    { ms: 4800, go() { b4.classList.add('glow'); say('وهم أهل الكلام وفرسانه. وما جابوا ولا سورة.', 'هالترتيب للدرجات على قول كثير من العلماء، وفيه خلاف'); }, still() { [b1, b2, b3].forEach((g, k) => at(g, 's' + (k + 1))); at(b4, 'mid'); b4.classList.add('glow'); st.classList.add('ij-dim'); words.classList.add('off'); } },
    { ms: 4800, go() { at(b4, 's4'); beam.classList.add('on'); st.classList.add('ij-dawn'); snd.hum([262, 330, 392]); say('والتحدي مفتوح لين اليوم، لكل من يسمع.'); } },
  ];
  bars.innerHTML = B.map(() => '<i><b></b></i>').join('');
  let n = -1, timer = 0, paused = false, left = 0, t0 = 0;
  const prog = () => [...bars.children].forEach((x, i) => { x.classList.toggle('done', i < n); const b = x.firstChild;
    if (i === n) { b.style.transition = 'none'; b.style.width = '0'; requestAnimationFrame(() => { b.style.transition = `width ${B[n].ms}ms linear`; b.style.width = '100%'; }); }
    else if (i > n) { b.style.transition = 'none'; b.style.width = '0'; } });
  const step = () => { n++; if (n >= B.length) { st.classList.add('over'); cap.classList.remove('on'); return; } prog(); B[n].go(); left = B[n].ms; t0 = Date.now(); timer = setTimeout(step, left); };
  const stop = () => clearTimeout(timer);
  const begin = () => { stop(); reset(); st.classList.remove('over', 'paused'); paused = false; n = -1;
    if (still()) { n = B.length - 1; prog(); B.forEach(b => b.still && b.still()); st.classList.add('over'); return; } step(); };
  $('ijGo').onclick = ev => { ev.stopPropagation(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {} $('ijStart').remove(); begin(); };
  $('ijAgain').onclick = ev => { ev.stopPropagation(); begin(); };
  const toggle = () => { if ($('ijStart') || st.classList.contains('over')) return; paused = !paused; st.classList.toggle('paused', paused);
    const cb = bars.children[n] && bars.children[n].firstChild;
    if (paused) { clearTimeout(timer); left -= Date.now() - t0; if (cb) { cb.style.width = getComputedStyle(cb).width; cb.style.transition = 'none'; } if (ac) ac.suspend(); }
    else { t0 = Date.now(); timer = setTimeout(step, Math.max(300, left)); if (cb) { cb.style.transition = `width ${left}ms linear`; cb.style.width = '100%'; } if (ac) ac.resume(); } };
  st.onclick = toggle; st.onkeydown = ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); toggle(); } };
  $('ijMute').onclick = ev => { ev.stopPropagation(); muted = !muted; $('ijMute').setAttribute('aria-pressed', String(muted)); };
  // Leaving the entry stops the film and its sound.
  const off = () => { stop(); if (ac) ac.close().catch(() => {}); window.removeEventListener('hashchange', off); };
  window.addEventListener('hashchange', off);
  reset();
}
return {};
})();
