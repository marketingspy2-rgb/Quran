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
// The short scenes, by the entry they open (each added below with its build).
const FILMS = {};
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
    <span class="ij-card-s">${v ? `سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}` : ''}${FILMS[e.id] ? ` <i class="ij-card-f">${ic.play}مشهد متحرك</i>` : ''}${e.sh ? ` <i class="ij-card-w">${AR(e.sh.length)} شاهد</i>` : ''}</span></a>`;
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
  head(s, d, e) { return FILMS[e.id] ? filmHTML(FILMS[e.id]) : ''; },
  after(s, d, e) {
    const rel = (e.rel || []).filter(r => K.SEC[r.x]);
    return `${e.ulama ? `<div class="ij-box ij-ulama"><span class="ij-k">${ic.scholar}وش قال العلماء</span><p>${prose(e.ulama)}</p></div>` : ''}
      ${e.ant ? `<div class="ij-box ij-ant"><span class="ij-k">${ic.you}وش يعني لك</span><p>${prose(e.ant)}</p></div>` : ''}
      ${e.sh && e.sh.length ? `<section class="ij-sh"><span class="ij-k">${ic.spark}شواهد من «عجائب القرآن»</span><p class="ij-sh-l">أمثلة على نفس الباب، كل واحد بقصته:</p>
        <div class="ij-sh-row">${e.sh.map((w, k) => `<a href="#wonders/${w.id}" style="--k:${k}"><small>${esc(w.c)}</small><b>${esc(w.t)}</b></a>`).join('')}</div></section>` : ''}
      ${rel.length ? `<div class="ij-rel"><span class="ij-k">${ic.link}يكمّل الموضوع</span>${rel.map(r => `<a href="#${r.x}/e/${r.id}"><small>${esc(K.SEC[r.x].t)}</small><b>${prose(r.t)}</b>${I.chev}</a>`).join('')}</div>` : ''}`;
  },
  wireEntry(s, d, e) { if (FILMS[e.id]) wireFilm(FILMS[e.id], e); },
};

// ---------- the scenes ----------
// A scene is a list of beats on an SVG stage (400×500), each with a short caption inside the stage. It starts on a tap
// (sound needs one), pauses on a tap, and ends on its verse with «شاهد مرة ثانية». No people, no faces: words, letters,
// light and shapes. A film is { len, end: [verse, ref], label, build(api) → { reset(), beats: [{ ms, go(), still? }] } };
// under reduced motion every beat's still() runs and the end shows at once. Sound is made here (Web Audio).
const NS = 'http://www.w3.org/2000/svg';
function filmHTML(f) {
  return `<div class="ij-film"><div class="ij-stage" id="ijStage" role="button" tabindex="0" aria-label="${esc(f.label || 'مشهد متحرك')}: اضغط يسار الصورة للقطة اللي بعدها، ويمينها للي قبلها، ووسطها للإيقاف">
      <svg viewBox="0 0 400 500" aria-hidden="true" id="ijSvg"></svg>
      <div class="ij-bars" id="ijBars"></div>
      <button class="ij-mute" id="ijMute" type="button" aria-label="الصوت" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path class="w" d="M16 9a4 4 0 010 6"/></svg></button><button class="ij-mute sn-shr" id="ijShr" type="button" aria-label="شارك المشهد">${K.I.share}</button>
      <div class="ij-pause" aria-hidden="true"><span>${ic.play}</span></div>
      <div class="ij-cap" id="ijCap" aria-live="polite"></div>
      <div class="ij-start" id="ijStart"><button type="button" id="ijGo">${ic.play}شغّل المشهد</button><p>${esc(f.len || 'أقل من دقيقة · بصوت هادئ')}</p></div>
      <div class="ij-end" id="ijEnd"><p class="v">${esc(f.end[0])}</p><p class="r">${esc(f.end[1])}</p><button type="button" id="ijAgain">شاهد مرة ثانية</button><button type="button" id="ijShare" class="sn-end-shr">شارك</button></div>
    </div></div>`;
}
function wireFilm(f, e) {
  const st = $('ijStage'); if (!st) return;
  const svg = $('ijSvg'), cap = $('ijCap'), bars = $('ijBars');
  let ac = null, muted = false;
  const el = (t, at, p = svg) => { const x = document.createElementNS(NS, t); for (const k in at) x.setAttribute(k, at[k]); p.appendChild(x); return x; };
  const snd = {
    pluck(fr = 660, v = .05) { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = fr; g.gain.setValueAtTime(v, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + .6); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + .65); },
    low() { if (!ac || muted) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(110, ac.currentTime); o.frequency.exponentialRampToValueAtTime(55, ac.currentTime + 1.6); g.gain.setValueAtTime(.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + 1.8); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 1.9); },
    hum(fs = [196, 247, 294]) { if (!ac || muted) return; fs.forEach((fr, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fr; g.gain.value = 0; g.gain.linearRampToValueAtTime(.022, ac.currentTime + 1.4 + i * .3); g.gain.linearRampToValueAtTime(0, ac.currentTime + 5.5); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + 5.7); }); },
    beat(n = 1, gap = 600) { if (!ac || muted) return; for (let i = 0; i < n; i++) { const t = ac.currentTime + i * gap / 1000, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(40, t + .18); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .25); } },
    noise(on, freq = 600, vol = .08) { if (!ac) return; if (on && !snd.w && !muted) { const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = freq; fl.Q.value = .7; const g = ac.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(vol, ac.currentTime + 1.2); n.connect(fl).connect(g).connect(ac.destination); n.start(); snd.w = { n, g }; }
      if (!on && snd.w) { const w = snd.w; snd.w = null; w.g.gain.linearRampToValueAtTime(0, ac.currentTime + 1); setTimeout(() => { try { w.n.stop(); } catch (x) {} }, 1200); } },
  };
  let hush = false, said = null;
  const say = (t, small) => { if (hush) { said = [t, small]; return; } cap.classList.remove('on'); setTimeout(() => { cap.innerHTML = `${t.startsWith('﴿') ? `<span class="ayah">${esc(t)}</span>` : esc(t)}${small ? `<small>${esc(small)}</small>` : ''}`; cap.classList.add('on'); }, 350); };
  const api = { svg, el, snd, say, st, timers: [], later(fn, ms) { if (api.q) return void api.q.push([ms || 0, fn]); api.timers.push(setTimeout(fn, ms)); } };
  const scene = f.build(api), B = scene.beats;
  bars.innerHTML = B.map(() => '<i><b></b></i>').join('');
  let n = -1, timer = 0, paused = false, left = 0, t0 = 0;
  const prog = () => [...bars.children].forEach((x, i) => { x.classList.toggle('done', i < n); const b = x.firstChild;
    if (i === n) { const ms = B[n].ms; b.style.transition = 'none'; b.style.width = '0'; requestAnimationFrame(() => { b.style.transition = `width ${ms}ms linear`; b.style.width = '100%'; }); }
    else if (i > n) { b.style.transition = 'none'; b.style.width = '0'; } });
  const step = () => { n++; if (n >= B.length) { st.classList.add('over'); cap.classList.remove('on'); return; } prog(); B[n].go(); left = B[n].ms; t0 = Date.now(); timer = setTimeout(step, left); };
  const stop = () => { clearTimeout(timer); api.timers.forEach(clearTimeout); api.timers = []; snd.noise(false); };
  const begin = () => { stop(); scene.reset(); st.classList.remove('over', 'paused'); paused = false; n = -1;
    if (still()) { n = B.length - 1; prog(); B.forEach(b => b.still && b.still()); st.classList.add('over'); return; } step(); };
  $('ijGo').onclick = ev => { ev.stopPropagation(); try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {} $('ijStart').remove(); begin(); };
  $('ijAgain').onclick = ev => { ev.stopPropagation(); begin(); };
  const toggle = () => { if ($('ijStart') || st.classList.contains('over')) return; paused = !paused; st.classList.toggle('paused', paused);
    const cb = bars.children[n] && bars.children[n].firstChild;
    if (paused) { clearTimeout(timer); left -= Date.now() - t0; if (cb) { cb.style.width = getComputedStyle(cb).width; cb.style.transition = 'none'; } if (ac) ac.suspend(); }
    else { t0 = Date.now(); timer = setTimeout(step, Math.max(300, left)); if (cb) { cb.style.transition = `width ${left}ms linear`; cb.style.width = '100%'; } if (ac) ac.resume(); } };
  // Tap left / swipe left = next beat, right = the one before: reset and replay the earlier beats at once, then play.
  const jump = i => { if ($('ijStart') || i < 0 || i > B.length) return;
    stop(); paused = false; st.classList.remove('paused', 'over'); if (ac && ac.state === 'suspended') ac.resume();
    const m = muted; scene.reset(); said = null; cap.classList.remove('on');
    K.replayBeats(st, api, B, i, on => { hush = on; muted = on ? true : m; if (!on) { snd.noise(false); } });
    if (i >= B.length) { n = B.length - 1; prog(); n = B.length; [...bars.children].forEach(x => x.classList.add('done')); st.classList.add('over'); cap.classList.remove('on'); return; }
    if (said) say(...said);
    n = i - 1; step(); if (still()) clearTimeout(timer); };
  const play = () => { if (!$('ijStart')) return false; $('ijGo').click(); return true; };
  K.stageNav(st, { next: () => play() || jump(st.classList.contains('over') ? B.length + 1 : n + 1),
    prev: () => play() || jump(st.classList.contains('over') ? B.length - 1 : n - 1),
    toggle: () => play() || (still() ? jump(st.classList.contains('over') ? 0 : n + 1) : toggle()) });
  const share = () => { K.stageShare({ k: 'note', label: K.SEC[S_ID] ? K.SEC[S_ID].t : '', title: e.t, text: `${f.end[0]}\n${f.end[1]}`, at: e.v && e.v[0] ? { s: e.v[0].s, a: e.v[0].a, q: e.v[0].q } : null, num: e.v && e.v[0] ? e.v[0].s : null, link: `${S_ID}/e/${e.id}`, src: [...new Set((e.src || []).map(x => x.n))].join('، '), id: 'ijf' + e.id }); };
  $('ijShr').onclick = ev => { ev.stopPropagation(); share(); };
  $('ijShare').onclick = ev => { ev.stopPropagation(); share(); };
  $('ijMute').onclick = ev => { ev.stopPropagation(); muted = !muted; $('ijMute').setAttribute('aria-pressed', String(muted)); if (muted) snd.noise(false); };
  // Leaving the entry stops the scene and its sound.
  const off = () => { stop(); if (ac) ac.close().catch(() => {}); window.removeEventListener('hashchange', off); };
  window.addEventListener('hashchange', off);
  scene.reset();
}

// التحدي (tahaddi-daraj): the Quran is called «his own words»; the challenge asks for a discourse like it, then ten
// surahs, then one surah; then «ولن تفعلوا». Each step leaves a stair behind, and the last stair is an empty square.
FILMS['tahaddi-daraj'] = {
  label: 'مشهد التحدي',
  end: ['﴿وَإِنْ كُنْتُمْ فِي رَيْبٍ مِمَّا نَزَّلْنَا عَلَىٰ عَبْدِنَا فَأْتُوا بِسُورَةٍ مِنْ مِثْلِهِ وَادْعُوا شُهَدَاءَكُمْ مِنْ دُونِ اللَّهِ إِنْ كُنْتُمْ صَادِقِينَ﴾', 'البقرة ٢٣'],
  build({ svg, el, snd, say, st }) {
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
    return { reset, beats: B };
  },
};

// معجزة باقية (wahy-awhah): the signs of the prophets before (a staff, a she-camel, water from a rock) were seen by those
// who were there and fade into report with time; the Book stays, passes from age to age, and reaches the phone in your
// hand: «يقف عليها قرن بعد قرن عيانا لا خبرا».
FILMS['wahy-awhah'] = {
  label: 'مشهد المعجزة الباقية',
  end: ['﴿أَوَلَمْ يَكْفِهِمْ أَنَّا أَنْزَلْنَا عَلَيْكَ الْكِتَابَ يُتْلَىٰ عَلَيْهِمْ إِنَّ فِي ذَٰلِكَ لَرَحْمَةً وَذِكْرَىٰ لِقَوْمٍ يُؤْمِنُونَ﴾', 'العنكبوت ٥١'],
  build({ svg, el, snd, say, st }) {
    svg.innerHTML = `<defs><radialGradient id="ijWaG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient></defs>
      <g class="ij-wa-stars"></g><g class="ij-wa-signs"></g><g class="ij-wa-road"></g><g class="ij-wa-phone"></g><g class="ij-wa-book"></g>`;
    const q = c => svg.querySelector(c);
    const stars = q('.ij-wa-stars'), signs = q('.ij-wa-signs'), road = q('.ij-wa-road'), phone = q('.ij-wa-phone'), book = q('.ij-wa-book');
    for (let k = 0; k < 40; k++) el('circle', { cx: (k * 89) % 400, cy: (k * 47) % 300, r: k % 6 ? .8 : 1.4, fill: '#fff', opacity: .2 + (k % 4) * .12 }, stars);
    // Three frames, each holding one sign, drawn as a silhouette.
    const frame = (x, draw, label) => { const g = el('g', { class: 'ij-wa-f', transform: `translate(${x},150)` }, signs);
      el('rect', { x: -52, y: -70, width: 104, height: 140, rx: 14, class: 'ij-wa-fr' }, g); el('circle', { cx: 0, cy: -6, r: 46, fill: 'url(#ijWaG)', class: 'ij-wa-glow' }, g);
      draw(g); const t = el('text', { x: 0, y: 92, 'text-anchor': 'middle', class: 'ij-wa-lab' }, g); t.textContent = label; return g; };
    const staff = frame(330, g => { el('path', { d: 'M-4 50 L6 -50 Q10 -62 0 -60', class: 'ij-wa-ink', 'stroke-width': 5, fill: 'none' }, g); }, 'العصا');
    const camel = frame(200, g => { el('path', { d: 'M-38 28 L-36 4 Q-40 -12 -28 -16 Q-18 -34 -6 -18 Q2 -30 14 -18 Q22 -12 22 -2 L30 -14 Q32 -34 42 -36 L46 -30 L40 -26 Q38 -8 30 4 L28 28 M-30 4 L-30 28 M18 4 L20 28', class: 'ij-wa-ink', 'stroke-width': 4.5, fill: 'none' }, g); }, 'الناقة');
    const rock = frame(70, g => { el('path', { d: 'M-36 36 L-30 6 L-12 -10 L14 -6 L32 10 L36 36 Z', class: 'ij-wa-rock' }, g);
      for (let k = 0; k < 5; k++) el('path', { d: `M${-18 + k * 9} -2 Q${-22 + k * 11} -34 ${-26 + k * 13} -50`, class: 'ij-wa-water', style: `--k:${k}` }, g); }, 'الماء من الحجر');
    // The road of the ages: small lights from the old days to now; the page travels along it.
    const ERA = 7; for (let k = 0; k < ERA; k++) el('circle', { cx: 360 - k * 53, cy: 292 - Math.sin(k / 2) * 6, r: 4, class: 'ij-wa-dot', style: `--k:${k}` }, road);
    el('path', { d: 'M370 292 C 300 286, 120 300, 30 290', class: 'ij-wa-line' }, road);
    // The phone of today.
    el('rect', { x: -38, y: -66, width: 76, height: 132, rx: 12, class: 'ij-wa-ph' }, phone); el('rect', { x: -31, y: -54, width: 62, height: 104, rx: 4, class: 'ij-wa-scr' }, phone);
    // The page (the Book): it stays.
    el('circle', { cx: 0, cy: 0, r: 70, fill: 'url(#ijWaG)', class: 'ij-wa-halo' }, book);
    el('rect', { x: -30, y: -40, width: 60, height: 80, rx: 6, class: 'ij-wa-pg' }, book);
    for (let k = 0; k < 7; k++) el('rect', { x: -21, y: -28 + k * 9, width: k % 3 === 2 ? 26 : 42, height: 2.2, rx: 1, class: 'ij-wa-ln' }, book);
    const at = (g, x, y, k = 1) => { g.style.transform = `translate(${x}px,${y}px) scale(${k})`; };
    const reset = () => { [staff, camel, rock].forEach(f => f.classList.remove('on', 'hi', 'gone')); road.classList.remove('on'); phone.classList.remove('on'); book.classList.remove('on', 'glow');
      at(book, 200, 160, .2); at(phone, 72, 170, 1); };
    const B = [
      { ms: 4600, go() { snd.hum([196, 247, 294]); [staff, camel, rock].forEach(f => f.classList.add('on')); say('كل نبي قبل، أعطاه الله آية يشوفها الناس بعيونهم.'); } },
      { ms: 4400, go() { staff.classList.add('hi'); snd.pluck(523); say('عصا موسى عليه السلام، قدام فرعون وسحرته.'); } },
      { ms: 5000, go() { staff.classList.remove('hi'); camel.classList.add('hi'); snd.pluck(587); say('﴿هَٰذِهِ نَاقَةُ اللَّهِ لَكُمْ آيَةً﴾', 'قالها صالح عليه السلام لقومه · الأعراف ٧٣'); } },
      { ms: 4600, go() { camel.classList.remove('hi'); rock.classList.add('hi'); snd.pluck(659); say('وماء ينفجر من الحجر. آيات قوية، تشوفها بعين الراس.'); } },
      { ms: 5400, go() { rock.classList.remove('hi'); [staff, camel, rock].forEach(f => f.classList.add('gone')); snd.low(); say('بس اللي شافها هو اللي كان حاضر وقتها. ومع الزمن صارت خبر.', '«ولم يشاهدها إلا الحاضر لها» · القاضي عياض'); } },
      { ms: 5600, go() { book.classList.add('on', 'glow'); at(book, 200, 150, 1.4); snd.hum([262, 330, 392]); say('وأما نبينا ﷺ فقال: «وإنما كان الذي أوتيت وحيا أوحاه الله إلي».', 'صحيح البخاري'); } },
      { ms: 5200, go() { road.classList.add('on'); at(book, 360, 278, .6); say('كلام يُتلى. ما ينتهي بموت اللي شافوه أول مرة.'); } },
      { ms: 5200, go() { at(book, 110, 282, .6); snd.pluck(392, .03); say('ينتقل من جيل لجيل، قرن بعد قرن.'); } },
      { ms: 5200, go() { phone.classList.add('on'); at(book, 72, 170, .62); snd.pluck(784, .04); say('لين وصل لجوالك الحين. نفس الكلام اللي تحدى الله به قريش.'); } },
      { ms: 5600, go() { book.classList.add('glow'); say('«ومعجزة القرآن يقف عليها قرن بعد قرن عيانا لا خبرا»', 'القاضي عياض، الشفا'); },
        still() { [staff, camel, rock].forEach(f => f.classList.add('on', 'gone')); road.classList.add('on'); phone.classList.add('on'); book.classList.add('on', 'glow'); at(book, 72, 170, .62); } },
    ];
    return { reset, beats: B };
  },
};

// يهز القلب (jubayr): after Badr a man of Quraysh comes to Madinah about the captives; at Maghrib the recitation of
// al-Tur reaches him; three short questions close the doors one by one, and a heart beats faster: «كاد قلبي أن يطير».
// A seed is planted that grows later: «وذلك أول ما وقر الإيمان في قلبي».
FILMS['jubayr'] = {
  label: 'مشهد صلاة المغرب',
  end: ['﴿أَمْ خُلِقُوا مِنْ غَيْرِ شَيْءٍ أَمْ هُمُ الْخَالِقُونَ﴾', 'الطور ٣٥'],
  build({ svg, el, snd, say, st }) {
    svg.innerHTML = `<defs><linearGradient id="ijJbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2d52"/><stop offset=".55" stop-color="#8d4f62"/><stop offset="1" stop-color="#e9a067"/></linearGradient>
      <radialGradient id="ijJbG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd2a0" stop-opacity=".8"/><stop offset="1" stop-color="#ffd2a0" stop-opacity="0"/></radialGradient></defs>
      <rect class="ij-jb-sky" x="0" y="0" width="400" height="500" fill="url(#ijJbSky)"/>
      <circle class="ij-jb-sun" cx="300" cy="300" r="26"/>
      <g class="ij-jb-masjid"></g><g class="ij-jb-waves"></g><g class="ij-jb-q"></g><g class="ij-jb-heart"></g><g class="ij-jb-seed"></g><circle class="ij-jb-lamp" r="5"/>`;
    const q = c => svg.querySelector(c);
    const sky = q('.ij-jb-sky'), sun = q('.ij-jb-sun'), masjid = q('.ij-jb-masjid'), waves = q('.ij-jb-waves'), qs = q('.ij-jb-q'), heart = q('.ij-jb-heart'), seed = q('.ij-jb-seed'), lamp = q('.ij-jb-lamp');
    // A low mud-brick mosque with palm-trunk pillars and a roof of fronds; a low town around it.
    [[0, 300, 70, 30], [300, 296, 100, 34], [60, 306, 40, 24]].forEach(([x, y, w, h]) => el('rect', { x, y, width: w, height: h, class: 'ij-jb-town' }, masjid));
    el('rect', { x: 92, y: 262, width: 190, height: 68, class: 'ij-jb-wall' }, masjid);
    el('rect', { x: 86, y: 254, width: 202, height: 10, rx: 2, class: 'ij-jb-roof' }, masjid);
    for (let k = 0; k < 6; k++) el('rect', { x: 104 + k * 33, y: 266, width: 7, height: 64, class: 'ij-jb-pillar' }, masjid);
    el('rect', { x: 0, y: 328, width: 400, height: 172, class: 'ij-jb-ground' }, masjid);
    // The recitation: rings that travel out from the mosque.
    for (let k = 0; k < 4; k++) el('circle', { cx: 187, cy: 286, r: 30, class: 'ij-jb-wave', style: `--k:${k}` }, waves);
    // The three doors the questions close: «من غير شي؟» «خلقوا أنفسهم؟», and the one left.
    const door = (x, label) => { const g = el('g', { class: 'ij-jb-d', transform: `translate(${x},92)` }, qs); el('rect', { x: -52, y: -26, width: 104, height: 52, rx: 12, class: 'ij-jb-dr' }, g);
      const t = el('text', { x: 0, y: 6, 'text-anchor': 'middle', class: 'ij-jb-dt' }, g); t.textContent = label; el('path', { d: 'M-40 0 L40 0', class: 'ij-jb-x' }, g); return g; };
    const d1 = door(320, 'من غير شي؟'), d2 = door(200, 'خلقوا أنفسهم؟'), d3 = door(80, 'خالق خلقهم');
    // The heart that listens, and the seed it becomes.
    const hp = 'M0 18 C -26 0, -30 -20, -15 -26 C -6 -30, 0 -22, 0 -16 C 0 -22, 6 -30, 15 -26 C 30 -20, 26 0, 0 18 Z';
    el('circle', { cx: 0, cy: -4, r: 46, fill: 'url(#ijJbG)', class: 'ij-jb-hg' }, heart); el('path', { d: hp, class: 'ij-jb-hp' }, heart);
    el('path', { d: 'M0 0 L0 -26', class: 'ij-jb-stem' }, seed); el('path', { d: 'M0 -14 C -14 -16, -18 -28, -18 -32 C -6 -30, 0 -22, 0 -14 Z', class: 'ij-jb-leaf l1' }, seed); el('path', { d: 'M0 -20 C 12 -24, 18 -36, 18 -40 C 6 -38, 0 -30, 0 -20 Z', class: 'ij-jb-leaf l2' }, seed);
    el('ellipse', { cx: 0, cy: 2, rx: 12, ry: 4, class: 'ij-jb-soil' }, seed);
    let pulse = 0;
    const beatAt = ms => { clearInterval(pulse); heart.style.setProperty('--b', ms + 'ms'); if (ms) { snd.beat(1); pulse = setInterval(() => snd.beat(1), ms); } };
    const reset = () => { clearInterval(pulse); st.classList.remove('ij-jb-dusk', 'ij-jb-night'); sun.style.transform = ''; lamp.style.transform = 'translate(400px,330px)'; lamp.classList.remove('on', 'in');
      waves.classList.remove('on'); [d1, d2, d3].forEach(d => d.classList.remove('on', 'shut', 'yes')); heart.classList.remove('on', 'fly', 'dim'); heart.style.setProperty('--b', '0ms'); seed.classList.remove('on', 'grow'); };
    // Stop the heartbeat with the scene.
    window.addEventListener('hashchange', () => clearInterval(pulse), { once: true });
    const B = [
      { ms: 4800, go() { lamp.classList.add('on'); lamp.style.transform = 'translate(300px,338px)'; snd.hum([174, 220, 262]); say('بعد بدر. رجل من قريش جاي المدينة يتفاوض على الأسرى.', 'جبير بن مطعم، وكان يومها مشرك'); } },
      { ms: 4400, go() { st.classList.add('ij-jb-dusk'); sun.style.transform = 'translateY(70px)'; lamp.style.transform = 'translate(250px,342px)'; say('حان وقت المغرب، والمغرب صلاة يُجهر فيها بالقراءة.'); } },
      { ms: 4600, go() { waves.classList.add('on'); lamp.classList.add('in'); say('والنبي ﷺ يصلي بالناس، ويقرأ سورة الطور.'); } },
      { ms: 5400, go() { heart.classList.add('on'); beatAt(1100); say('﴿أَمْ خُلِقُوا مِنْ غَيْرِ شَيْءٍ أَمْ هُمُ الْخَالِقُونَ﴾', 'الطور ٣٥'); } },
      { ms: 5600, go() { [d1, d2, d3].forEach(d => d.classList.add('on')); setTimeout(() => d1.classList.add('shut'), 900); setTimeout(() => d2.classList.add('shut'), 2200); setTimeout(() => d3.classList.add('yes'), 3500); beatAt(900);
        say('من غير شي؟ مستحيل. خلقوا أنفسهم؟ مستحيل.', 'وما بقي إلا جواب واحد، والآية خلّتك توصل له بنفسك'); } },
      { ms: 5200, go() { st.classList.add('ij-jb-night'); beatAt(700); say('﴿أَمْ خَلَقُوا السَّمَاوَاتِ وَالْأَرْضَ بَلْ لَا يُوقِنُونَ﴾', 'الطور ٣٦'); } },
      { ms: 5200, go() { beatAt(520); say('﴿أَمْ عِنْدَهُمْ خَزَائِنُ رَبِّكَ أَمْ هُمُ الْمُصَيْطِرُونَ﴾', 'الطور ٣٧'); } },
      { ms: 4600, go() { heart.classList.add('fly'); beatAt(380); say('«كاد قلبي أن يطير»', 'جبير يحكي بنفسه · صحيح البخاري'); } },
      { ms: 5400, go() { beatAt(0); heart.classList.remove('fly'); heart.classList.add('dim'); seed.classList.add('on'); say('ما أسلم يومها. لكنه قال: «وذلك أول ما وقر الإيمان في قلبي».', 'صحيح البخاري'); } },
      { ms: 5000, go() { seed.classList.add('grow'); snd.hum([262, 330, 392]); say('ثلاث أسئلة قصيرة، دخلت قلب ما فتح لها الباب.'); },
        still() { st.classList.add('ij-jb-dusk', 'ij-jb-night'); sun.style.transform = 'translateY(70px)'; waves.classList.add('on'); [d1, d2].forEach(d => d.classList.add('on', 'shut')); d3.classList.add('on', 'yes'); heart.classList.add('on', 'dim'); seed.classList.add('on', 'grow'); } },
    ];
    return { reset, beats: B };
  },
};

// شهادة صاحبه (labithtu-umura): forty calm years pass on a line, marked only «صادق» and «أمين», with no poem and no
// speech on it; at forty a light opens and the words come down whole. They say «bring another or change it»; the answer
// is that he lived among them a lifetime before it. No people: the years are dots, the life is a small moving light.
FILMS['labithtu-umura'] = {
  label: 'مشهد أربعين سنة',
  end: ['﴿فَقَدْ لَبِثْتُ فِيكُمْ عُمُرًا مِنْ قَبْلِهِ أَفَلَا تَعْقِلُونَ﴾', 'يونس ١٦'],
  build({ svg, el, snd, say, st }) {
    svg.innerHTML = `<defs><radialGradient id="ijLbG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".9"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></radialGradient></defs>
      <g class="ij-lb-stars"></g><g class="ij-lb-hills"></g><path class="ij-lb-road" d="M370 236 C 300 236, 280 150, 200 150 S 100 236, 30 236"/>
      <g class="ij-lb-years"></g><g class="ij-lb-tags"></g><g class="ij-lb-none"></g>
      <circle class="ij-lb-glow" cx="370" cy="236" r="26" fill="url(#ijLbG)"/><circle class="ij-lb-dot" cx="370" cy="236" r="6"/>
      <g class="ij-lb-burst"></g><g class="ij-lb-page"></g><g class="ij-lb-count"><text class="ij-lb-n" x="200" y="74" text-anchor="middle"></text><text class="ij-lb-nl" x="200" y="98" text-anchor="middle">سنة</text></g>`;
    const q = c => svg.querySelector(c);
    const stars = q('.ij-lb-stars'), hills = q('.ij-lb-hills'), road = q('.ij-lb-road'), years = q('.ij-lb-years'), tags = q('.ij-lb-tags'), none = q('.ij-lb-none');
    const glow = q('.ij-lb-glow'), dot = q('.ij-lb-dot'), burst = q('.ij-lb-burst'), page = q('.ij-lb-page'), count = q('.ij-lb-count'), num = q('.ij-lb-n');
    for (let k = 0; k < 40; k++) el('circle', { cx: (k * 89) % 400, cy: (k * 37) % 200, r: k % 6 ? .8 : 1.4, fill: '#fff', opacity: .2 + (k % 4) * .12 }, stars);
    el('path', { d: 'M0 330 C 80 300, 140 320, 200 305 S 330 296, 400 318 V 500 H 0 Z', fill: '#1a1d30' }, hills);
    el('path', { d: 'M0 360 C 90 340, 170 352, 250 340 S 360 344, 400 356 V 500 H 0 Z', fill: '#14172a' }, hills);
    // Forty dots along the road, one for each year.
    const L = road.getTotalLength ? road.getTotalLength() : 420;
    const P = t => { try { const p = road.getPointAtLength(L * t); return [p.x, p.y]; } catch (x) { return [370 - 340 * t, 236]; } };
    const dots = [];
    for (let k = 0; k < 40; k++) { const [x, y] = P(k / 39); dots.push(el('circle', { cx: x, cy: y, r: k % 10 === 9 ? 3.2 : 2, class: 'ij-lb-y', style: `--k:${k}` }, years)); }
    // What they knew of him: two words that stay; what they never saw: a poem, a speech, a contest of words.
    const tag = (x, y, t, cls) => { const g = el('g', { class: 'ij-lb-tag ' + cls, transform: `translate(${x} ${y})` }, tags); el('rect', { x: -38, y: -17, width: 76, height: 30, rx: 15 }, g); const tx = el('text', { x: 0, y: 4, 'text-anchor': 'middle' }, g); tx.textContent = t; return g; };
    const t1 = tag(318, 118, 'صادق', 't1'), t2 = tag(82, 118, 'أمين', 't2');
    const nn = ['لا شعر', 'لا خطب', 'لا مجالس بلاغة'].map((t, k) => { const g = el('g', { class: 'ij-lb-no', style: `--k:${k}`, transform: `translate(${310 - k * 110} 278)` }, none); el('rect', { x: -48, y: -16, width: 96, height: 28, rx: 6 }, g); const tx = el('text', { x: 0, y: 4, 'text-anchor': 'middle' }, g); tx.textContent = t; el('line', { x1: -40, y1: -10, x2: 40, y2: 6 }, g); return g; });
    // The light at forty, and the words that come down whole.
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; el('line', { x1: 30 + Math.cos(a) * 12, y1: 236 + Math.sin(a) * 12, x2: 30 + Math.cos(a) * 44, y2: 236 + Math.sin(a) * 44, class: 'ij-lb-ray' }, burst); }
    el('rect', { x: 120, y: 120, width: 160, height: 160, rx: 12, class: 'ij-lb-pg' }, page);
    for (let k = 0; k < 9; k++) el('rect', { x: 136, y: 140 + k * 15, width: k % 3 === 2 ? 84 : 128, height: 3, rx: 1.5, class: 'ij-lb-ln', style: `--k:${k}` }, page);
    let tick = 0, ticker = 0;
    const run = (from, to, ms) => { clearInterval(ticker); let k = from; const dt = ms / Math.max(1, to - from);
      ticker = setInterval(() => { if (st.classList.contains('paused')) return; k++; if (k > to) { clearInterval(ticker); return; } go(k); }, dt); };
    const go = k => { tick = k; num.textContent = String(k).replace(/\d/g, c => '٠١٢٣٤٥٦٧٨٩'[c]); dots.forEach((d, i) => d.classList.toggle('on', i < k));
      const [x, y] = P(Math.min(1, k / 40)); dot.setAttribute('cx', x); dot.setAttribute('cy', y); glow.setAttribute('cx', x); glow.setAttribute('cy', y); };
    const reset = () => { clearInterval(ticker); go(0); st.classList.remove('ij-lb-dawn'); [t1, t2, ...nn].forEach(g => g.classList.remove('on')); none.classList.remove('on');
      burst.classList.remove('on'); page.classList.remove('on', 'down'); count.classList.remove('on', 'off'); svg.classList.remove('ij-lb-ask'); };
    const B = [
      { ms: 4600, go() { count.classList.add('on'); snd.hum([175, 220, 262]); say('رجل من قريش. عاش بينهم من صغره، والكل يعرفه.'); run(0, 8, 4200); } },
      { ms: 5000, go() { t1.classList.add('on'); snd.pluck(523, .03); say('ما جرّبوا عليه كذبة وحدة.', 'حتى أشد خصومه شهد بهذا'); run(8, 18, 4600); } },
      { ms: 4800, go() { t2.classList.add('on'); snd.pluck(587, .03); say('ويسمّونه الأمين. يحطون عنده أماناتهم.'); run(18, 28, 4400); } },
      { ms: 5400, go() { none.classList.add('on'); nn.forEach(g => g.classList.add('on')); say('بس ما سمعوا منه شعر، ولا خطبة مشهورة، ولا تبارى مع البلغاء.', 'والموهبة عادة يبان أثرها من بدري'); run(28, 39, 5000); } },
      { ms: 4400, go() { run(39, 40, 600); none.classList.remove('on'); burst.classList.add('on'); st.classList.add('ij-lb-dawn'); snd.hum([262, 330, 392]); say('وفي الأربعين، جاه الوحي.'); } },
      { ms: 5600, go() { count.classList.add('off'); page.classList.add('on'); snd.pluck(659); say('وجا بكلام عجز أفصح الناس حوله إنهم يجيبون مثله.'); } },
      { ms: 5800, go() { svg.classList.add('ij-lb-ask'); say('﴿ائْتِ بِقُرْآنٍ غَيْرِ هَٰذَا أَوْ بَدِّلْهُ﴾', 'قالوا: هو كلامك، فغيّره · يونس ١٥'); } },
      { ms: 5600, go() { page.classList.add('down'); snd.low(); say('﴿قُلْ مَا يَكُونُ لِي أَنْ أُبَدِّلَهُ مِنْ تِلْقَاءِ نَفْسِي﴾', 'يونس ١٥'); } },
      { ms: 6400, go() { svg.classList.remove('ij-lb-ask'); page.classList.remove('down'); say('أربعين سنة ما كذب على الناس. معقول أول كذبة تكون على الله؟'); },
        still() { go(40); count.classList.add('on', 'off'); [t1, t2].forEach(g => g.classList.add('on')); burst.classList.add('on'); page.classList.add('on'); st.classList.add('ij-lb-dawn'); } },
    ];
    return { reset, beats: B };
  },
};

// يعرف الغيب (mustaqbal): three windows, three kinds of the unseen. The past: pens thrown to settle who keeps Maryam,
// and «وما كنت لديهم». The present: words said inside the heart, and a verse that brings them out. The future: in the
// depth of the Romans' defeat, «سيغلبون في بضع سنين», and they did. No people: pens, a heart, two bars.
FILMS['mustaqbal'] = {
  label: 'مشهد أخبار الغيب',
  end: ['﴿ذَٰلِكَ مِنْ أَنْبَاءِ الْغَيْبِ نُوحِيهِ إِلَيْكَ﴾', 'آل عمران ٤٤'],
  build({ svg, el, snd, say, st }) {
    svg.innerHTML = `<g class="ij-gb-stars"></g><g class="ij-gb-wins"></g>`;
    const stars = svg.querySelector('.ij-gb-stars'), wins = svg.querySelector('.ij-gb-wins');
    for (let k = 0; k < 44; k++) el('circle', { cx: (k * 83) % 400, cy: (k * 41) % 300, r: k % 5 ? .8 : 1.4, fill: '#fff', opacity: .2 + (k % 4) * .12 }, stars);
    // A window: an arch frame, what is inside it, two shutters that slide open, and its name under it.
    const W = 104, H = 150, Y = 76;
    const win = (cx, name, cls) => {
      const g = el('g', { class: 'ij-gb-win ' + cls, style: `transform-origin:${cx}px ${Y + H / 2}px` }, wins);
      const arch = `M${cx - W / 2} ${Y + H} V${Y + 40} A${W / 2} 40 0 0 1 ${cx + W / 2} ${Y + 40} V${Y + H} Z`;
      el('path', { d: arch }, el('clipPath', { id: 'ijGb' + cls }, g));
      el('path', { d: arch, class: 'ij-gb-bg' }, g);
      const inner = el('g', { class: 'ij-gb-in', 'clip-path': `url(#ijGb${cls})` }, g);
      const sh = el('g', { 'clip-path': `url(#ijGb${cls})` }, g);
      el('rect', { x: cx - W / 2, y: Y, width: W / 2, height: H, class: 'ij-gb-sh a', style: `transform-origin:${cx - W / 2}px 0` }, sh);
      el('rect', { x: cx, y: Y, width: W / 2, height: H, class: 'ij-gb-sh b', style: `transform-origin:${cx + W / 2}px 0` }, sh);
      el('path', { d: arch, class: 'ij-gb-frame' }, g);
      const t = el('text', { x: cx, y: Y + H + 26, 'text-anchor': 'middle', class: 'ij-gb-name' }, g); t.textContent = name;
      return { g, inner, cx };
    };
    const past = win(322, 'ماضي', 'p'), now = win(200, 'حاضر', 'n'), fut = win(78, 'مستقبل', 'f');
    // The past: pens fall in, one by one.
    const pens = [];
    el('path', { d: `M${past.cx - 38} 186 Q ${past.cx} 214 ${past.cx + 38} 186`, class: 'ij-gb-bowl' }, past.inner);
    for (let k = 0; k < 6; k++) { const x = past.cx - 25 + k * 10, pg = el('g', { class: 'ij-gb-pen', style: `--k:${k};--r:${(k % 2 ? 1 : -1) * (6 + k * 2)}deg` }, past.inner);
      el('rect', { x: x - 1.6, y: 150, width: 3.2, height: 34, rx: 1.2 }, pg); el('path', { d: `M${x - 1.6} 184 L${x} 190 L${x + 1.6} 184 Z` }, pg); pens.push(pg); }
    // The present: a heart, and words moving inside it that do not get out.
    el('path', { d: `M${now.cx} 196 C ${now.cx - 44} 168, ${now.cx - 40} 128, ${now.cx - 18} 128 C ${now.cx - 6} 128, ${now.cx} 138, ${now.cx} 146 C ${now.cx} 138, ${now.cx + 6} 128, ${now.cx + 18} 128 C ${now.cx + 40} 128, ${now.cx + 44} 168, ${now.cx} 196 Z`, class: 'ij-gb-heart' }, now.inner);
    for (let k = 0; k < 3; k++) el('path', { d: `M${now.cx - 22} ${152 + k * 11} q 6 -5 11 0 t 11 0 t 11 0 t 11 0`, class: 'ij-gb-wh', style: `--k:${k}` }, now.inner);
    // The future: two bars, the Romans and the Persians, and the years of «بضع» under them.
    const bar = (x, name) => { const b = el('rect', { x: x - 13, y: 120, width: 26, height: 76, rx: 4, class: 'ij-gb-bar', style: `transform-origin:${x}px 196px` }, fut.inner); const t = el('text', { x, y: 214, 'text-anchor': 'middle', class: 'ij-gb-bn' }, fut.inner); t.textContent = name; return b; };
    const rum = bar(fut.cx + 18, 'الروم'), furs = bar(fut.cx - 18, 'فارس');
    rum.classList.add('rum'); furs.classList.add('furs');
    const yrs = []; for (let k = 0; k < 9; k++) yrs.push(el('circle', { cx: fut.cx - 32 + k * 8, cy: 104, r: 2.4, class: 'ij-gb-yr' }, fut.inner));
    const all = [past, now, fut];
    const open = (w, on = true) => w.g.classList.toggle('open', on);
    const focus = w => all.forEach(x => { x.g.classList.toggle('focus', x === w); x.g.classList.toggle('dim', !!w && x !== w); });
    let tk = 0;
    const reset = () => { clearInterval(tk); all.forEach(w => { open(w, false); w.g.classList.remove('lit'); }); focus(null); pens.forEach(p => p.classList.remove('in')); now.g.classList.remove('talk');
      rum.classList.remove('low', 'up'); furs.classList.remove('low', 'up'); yrs.forEach(y => y.classList.remove('on')); };
    const B = [
      { ms: 5000, go() { snd.hum([196, 247, 294]); say('ثلاث شبابيك على أشياء ما يشوفها أحد: ماضي ما حضرته، وسر في صدر غيرك، وبكرة.'); } },
      { ms: 5400, go() { open(past); focus(past); pens.forEach(p => p.classList.add('in')); snd.pluck(587, .03); say('﴿وَمَا كُنْتَ لَدَيْهِمْ إِذْ يُلْقُونَ أَقْلَامَهُمْ﴾', 'قرعة على مين يكفل مريم، صارت قبله بقرون · آل عمران ٤٤'); } },
      { ms: 4600, go() { say('ما كان هناك، ولا قرأ كتبهم. فمين حكى له؟', 'الإنسان يعرف هالشي بمشاهدة أو خبر · ابن تيمية'); } },
      { ms: 5600, go() { open(now); focus(now); now.g.classList.add('talk'); snd.noise(true, 900, .05); say('﴿وَيَقُولُونَ فِي أَنْفُسِهِمْ﴾', 'كلام ما طلع من صدورهم، وطلع آية تنقرأ · المجادلة ٨'); } },
      { ms: 5200, go() { snd.noise(false); open(fut); focus(fut); rum.classList.add('low'); snd.low(); say('﴿غُلِبَتِ الرُّومُ﴾', 'الفرس هزموهم هزيمة كبيرة · الروم ٢'); } },
      { ms: 5400, go() { snd.pluck(523); say('﴿وَهُمْ مِنْ بَعْدِ غَلَبِهِمْ سَيَغْلِبُونَ﴾', 'قالها في عز الهزيمة · الروم ٣'); } },
      { ms: 5200, go() { let k = 0; clearInterval(tk); tk = setInterval(() => { if (st.classList.contains('paused')) return; if (k >= yrs.length) return clearInterval(tk); yrs[k++].classList.add('on'); snd.pluck(880, .02); }, 450); say('﴿فِي بِضْعِ سِنِينَ﴾', 'و«البضع» عدد قليل ما يتجاوز العشر · الروم ٤'); } },
      { ms: 4800, go() { rum.classList.remove('low'); rum.classList.add('up'); furs.classList.add('low'); snd.hum([262, 330, 392]); say('وغلبت الروم فارس في بضع سنين.', 'القاضي عياض في «الشفا»'); },
        still() { all.forEach(w => open(w)); pens.forEach(p => p.classList.add('in')); yrs.forEach(y => y.classList.add('on')); rum.classList.add('up'); furs.classList.add('low'); } },
      { ms: 6000, go() { focus(null); all.forEach(w => w.g.classList.add('lit')); say('خبر واحد ممكن يصيب صدفة. أما أخبار فيها مين ومتى، وتتحقق وحدة ورا الثانية؟'); },
        still() { all.forEach(w => w.g.classList.add('lit')); } },
    ];
    return { reset, beats: B };
  },
};

// النظم (nazm): the same words in another order say another thing. «خالد جا» / «جا خالد» / «اللي جا خالد»; then
// «اشتعل شيب الرأس» whitens one corner of a field of black hair, and «وَاشْتَعَلَ الرَّأْسُ شَيْبًا» lights all of it;
// «رأسي» takes some of the beauty away; and «وَفَجَّرْنَا الْأَرْضَ عُيُونًا» opens springs over the whole ground
// (al-Jurjani, دلائل الإعجاز, as told in the entry).
FILMS.nazm = {
  label: 'مشهد النظم',
  end: ['﴿قَالَ رَبِّ إِنِّي وَهَنَ الْعَظْمُ مِنِّي وَاشْتَعَلَ الرَّأْسُ شَيْبًا وَلَمْ أَكُنْ بِدُعَائِكَ رَبِّ شَقِيًّا﴾', 'مريم ٤'],
  build({ svg, el, snd, say, st, later }) {
    svg.innerHTML = `<defs><radialGradient id="ijNzG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".7"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient></defs>
      <g class="ij-nz-dots"></g><g class="ij-nz-hair"></g><g class="ij-nz-earth"></g><g class="ij-nz-tiles"></g>`;
    const q = c => svg.querySelector(c);
    const dots = q('.ij-nz-dots'), hair = q('.ij-nz-hair'), earth = q('.ij-nz-earth'), tiles = q('.ij-nz-tiles');
    for (let k = 0; k < 34; k++) el('circle', { cx: (k * 113) % 400, cy: 30 + (k * 47) % 260, r: k % 4 ? 1 : 1.6, fill: '#e9dcc0', opacity: .18 + (k % 3) * .1 }, dots);
    // A field of black hair (no head, no face): short strands on a warm panel.
    el('rect', { x: 70, y: 62, width: 260, height: 136, rx: 26, fill: '#c9b393', stroke: 'none', class: 'ij-nz-panel' }, hair);
    const glow = el('ellipse', { cx: 200, cy: 130, rx: 150, ry: 90, fill: 'url(#ijNzG)', stroke: 'none', class: 'ij-nz-glow' }, hair);
    const strands = [];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 15; c++) {
      const x = 88 + c * 16 + (r % 2) * 8, y = 76 + r * 17, a = ((c * 7 + r * 3) % 9 - 4) * 3;
      const s = el('path', { d: `M${x} ${y + 12} q ${a / 4} -7 ${a / 2 + 2} -13`, class: 'ij-nz-s', fill: 'none' }, hair);
      s.dataset.d = Math.hypot(x - 300, y - 90).toFixed(0); s.dataset.c = c >= 11 && r <= 2 ? 1 : 0; strands.push(s);
    }
    // The ground: springs open in a few places, then everywhere.
    el('rect', { x: 50, y: 120, width: 300, height: 90, rx: 18, fill: '#5b4632', stroke: 'none' }, earth);
    const springs = [];
    for (let k = 0; k < 28; k++) {
      const x = 68 + (k % 7) * 44 + (Math.floor(k / 7) % 2) * 20, y = 136 + Math.floor(k / 7) * 20;
      const g = el('g', { class: 'ij-nz-sp', transform: `translate(${x} ${y})` }, earth);
      el('ellipse', { cx: 0, cy: 6, rx: 9, ry: 3.5, fill: '#7fc4e8', stroke: 'none' }, g);
      el('path', { d: 'M0 6 C -3 -4, -1 -10, 0 -14 C 1 -10, 3 -4, 0 6', fill: '#a9dcf5', stroke: 'none', class: 'ij-nz-jet' }, g);
      g.dataset.few = [3, 12, 22].includes(k) ? 1 : 0; springs.push(g);
    }
    // Word tiles: each word a card that slides to its place; the sentence reads right to left.
    const T = {};
    const tile = (k, t) => { const g = el('g', { class: 'ij-nz-t' }, tiles); el('rect', { x: -40, y: -22, width: 80, height: 44, rx: 12, class: 'ij-nz-tr' }, g); const x = el('text', { x: 0, y: 8, 'text-anchor': 'middle', class: 'ij-nz-tt' }, g); x.textContent = t; T[k] = { g, x, w: 80 }; return g; };
    const set = (k, t) => { const o = T[k]; o.x.textContent = t; const w = Math.max(64, 26 + [...t.replace(/[ً-ْٰ]/g, '')].length * 15); o.w = w; o.g.firstChild.setAttribute('x', -w / 2); o.g.firstChild.setAttribute('width', w); };
    ['a', 'b', 'c', 'd'].forEach(k => tile(k, ''));
    const lay = (order, y = 262) => {
      const gap = 10, total = order.reduce((n, k) => n + T[k].w, 0) + gap * (order.length - 1);
      let x = 200 + total / 2;
      Object.keys(T).forEach(k => { if (!order.includes(k)) { T[k].g.classList.remove('on'); } });
      order.forEach(k => { const o = T[k]; x -= o.w / 2; o.g.style.transform = `translate(${x}px,${y}px)`; o.g.classList.add('on'); x -= o.w / 2 + gap; });
    };
    const hl = (k, on = true) => T[k].g.classList.toggle('hl', on);
    const reset = () => {
      st.classList.add('ij-nz-bg'); hair.classList.remove('on'); earth.classList.remove('on', 'all', 'few'); glow.classList.remove('on');
      strands.forEach(s => { s.classList.remove('w'); s.style.transitionDelay = '0s'; });
      Object.values(T).forEach(o => { o.g.classList.remove('on', 'hl', 'dim'); o.g.style.transform = 'translate(200px,330px)'; });
    };
    const allWhite = () => strands.forEach(s => { s.style.transitionDelay = (s.dataset.d * 7) + 'ms'; s.classList.add('w'); });
    const B = [
      { ms: 4400, go() { snd.hum([220, 277, 330]); set('a', 'خالد'); set('b', 'جا'); lay(['a', 'b'], 150); say('الكلمات كانت عند العرب كلهم. السر مو فيها.', 'السر وين تحطها'); } },
      { ms: 5600, go() { snd.pluck(587); lay(['b', 'a'], 150); later(() => { set('c', 'اللي'); lay(['c', 'b', 'a'], 150); snd.pluck(659); }, 2400);
        say('«خالد جا»، «جا خالد»، «اللي جا خالد».', 'نفس الكلمات، وكل ترتيب يقول شي ثاني. الجرجاني سمّى هذا «النظم»'); } },
      { ms: 5400, go() { T.c.g.classList.remove('on'); hair.classList.add('on'); set('a', 'اشتعل'); set('b', 'شيب'); set('c', 'الرأس'); lay(['a', 'b', 'c']); snd.pluck(494);
        later(() => strands.forEach(s => { if (+s.dataset.c) s.classList.add('w'); }), 1200);
        say('«اشتعل شيب الرأس».', 'كلام صحيح. بس الشيب ممكن يكون في جزء من الرأس'); } },
      { ms: 6200, go() { set('a', 'وَاشْتَعَلَ'); set('c', 'الرَّأْسُ'); set('b', 'شَيْبًا'); lay(['a', 'c', 'b']); hl('c'); glow.classList.add('on'); allWhite(); snd.noise(true, 900, .05); snd.pluck(784, .06);
        say('﴿وَاشْتَعَلَ الرَّأْسُ شَيْبًا﴾', 'الفعل صار للرأس، و«شيبًا» تبيّن وش اللي اشتعل · مريم ٤'); },
        still() { hair.classList.add('on'); strands.forEach(s => s.classList.add('w')); glow.classList.add('on'); set('a', 'وَاشْتَعَلَ'); set('c', 'الرَّأْسُ'); set('b', 'شَيْبًا'); lay(['a', 'c', 'b']); } },
      { ms: 4800, go() { snd.noise(false); hl('c', false); glow.classList.remove('on'); say('يعني الشيب أخذ الرأس كله، «حتى لم يبق من السواد شيء».', 'الجرجاني، دلائل الإعجاز'); } },
      { ms: 5200, go() { set('c', 'رأسي'); lay(['a', 'c', 'b']); hl('c'); T.a.g.classList.add('dim'); T.b.g.classList.add('dim'); snd.pluck(392);
        later(() => { set('c', 'الرَّأْسُ'); lay(['a', 'c', 'b']); hl('c', false); T.a.g.classList.remove('dim'); T.b.g.classList.remove('dim'); }, 3600);
        say('ولو قال «واشتعل رأسي»؟', 'يقول الجرجاني: «لذهب بعض الحسن»'); } },
      { ms: 5200, go() { hair.classList.remove('on'); earth.classList.add('on', 'few'); set('a', 'فجرنا'); set('b', 'عيون'); set('c', 'الأرض'); lay(['a', 'b', 'c']); snd.pluck(523);
        say('ولو قيل «فجرنا عيون الأرض»؟', 'يفهم منه إن الماء فار من عيون متفرقة'); } },
      { ms: 6000, go() { earth.classList.remove('few'); earth.classList.add('all'); set('a', 'وَفَجَّرْنَا'); set('c', 'الْأَرْضَ'); set('b', 'عُيُونًا'); lay(['a', 'c', 'b']); hl('c'); snd.noise(true, 1400, .06); snd.pluck(698, .06);
        say('﴿وَفَجَّرْنَا الْأَرْضَ عُيُونًا﴾', 'الأرض كلها صارت عيون · القمر ١٢'); } },
      { ms: 5600, go() { snd.noise(false); hl('c', false); earth.classList.remove('on'); hair.classList.add('on'); set('a', 'وَاشْتَعَلَ'); set('c', 'الرَّأْسُ'); set('b', 'شَيْبًا'); lay(['a', 'c', 'b']); glow.classList.add('on'); snd.hum([262, 330, 392]);
        say('الكلمات كانت بيدهم كلها. اللي ما قدروا عليه: هالاختيار في كل جملة.'); },
        still() { earth.classList.remove('on', 'all', 'few'); } },
    ];
    return { reset, beats: B };
  },
};

// محكم من أوله لآخره (mufarraq): pieces come down one at a time, in no order, months apart (the moons along the
// bottom pass), and each lands at once in its own place. Only when the last one lands does the picture show: one
// building. «على حسب الوقائع تنزيلا وعلى حسب الحكمة ترتيبا» (al-Zarkashi from his teacher, البرهان).
FILMS.mufarraq = {
  label: 'مشهد القرآن المفرّق',
  end: ['﴿وَقُرْآنًا فَرَقْنَاهُ لِتَقْرَأَهُ عَلَى النَّاسِ عَلَىٰ مُكْثٍ وَنَزَّلْنَاهُ تَنْزِيلًا﴾', 'الإسراء ١٠٦'],
  build({ svg, el, snd, say, st, later }) {
    svg.innerHTML = `<g class="ij-mf-stars"></g><g class="ij-mf-frame"></g><g class="ij-mf-tiles"></g><g class="ij-mf-moons"></g>`;
    const q = c => svg.querySelector(c);
    const stars = q('.ij-mf-stars'), frame = q('.ij-mf-frame'), tiles = q('.ij-mf-tiles'), moons = q('.ij-mf-moons');
    for (let k = 0; k < 40; k++) el('circle', { cx: (k * 89) % 400, cy: 20 + (k * 61) % 280, r: k % 5 ? .8 : 1.4, fill: '#fff', opacity: .2 + (k % 3) * .12 }, stars);
    // The building: 7 columns × 6 rows of slots under an arch. A tile's colour comes from where it belongs, so the
    // picture (a warm light rising behind the building) only reads when every tile is in.
    const C = 7, R = 6, W = 34, H = 30, X0 = 200 - C * W / 2, Y0 = 70;
    el('path', { d: `M${X0 - 8} ${Y0 + R * H + 8} V${Y0 - 2} Q 200 ${Y0 - 52} ${X0 + C * W + 8} ${Y0 - 2} V${Y0 + R * H + 8} Z`, fill: 'none', stroke: '#e9dcc0', 'stroke-width': 1.5, 'stroke-dasharray': '5 6', opacity: .55 }, frame);
    const T = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
      const cx = X0 + c * W + W / 2, cy = Y0 + r * H + H / 2, d = Math.hypot((cx - 200) / 1.3, cy - (Y0 + R * H)) / 150;
      const m = Math.min(1, d), mix = (a, b) => Math.round(a + (b - a) * m);
      const t = el('rect', { x: X0 + c * W + 1.5, y: Y0 + r * H + 1.5, width: W - 3, height: H - 3, rx: 4, fill: `rgb(${mix(246, 44)},${mix(206, 56)},${mix(130, 104)})`, stroke: 'none', class: 'ij-mf-t' }, tiles);
      T.push(t);
    }
    // a fixed shuffle: the order the pieces come down (no order a reader could guess)
    const rnd = i => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); };
    const order = T.map((t, i) => i).sort((a, b) => rnd(a) - rnd(b));
    // the pair of beat 5: two neighbours on one row that would come down far apart
    const pos = i => order.indexOf(i);
    let pair = [15, 16];
    for (let i = 0; i < T.length - 1; i++) if ((i + 1) % C && pos(i) > 20 && pos(i) < 30 && pos(i + 1) > 30) { pair = [i, i + 1]; break; }
    const MOONS = 12;
    for (let k = 0; k < MOONS; k++) { const g = el('g', { class: 'ij-mf-m', transform: `translate(${370 - k * 31} 272)` }, moons); el('circle', { r: 7, fill: '#f6ecd2', stroke: 'none' }, g); el('circle', { cx: 4 - (k % 4) * 3, r: 7, fill: '#1b2133', stroke: 'none' }, g); }
    let landed = 0, moon = 0; const done = new Set();
    const put = i => { if (done.has(i)) return; done.add(i); landed = done.size; T[i].classList.add('in'); };
    const land = n => { let k = 0; for (const i of order) { if (k >= n) break; if (!done.has(i)) { put(i); k++; } } snd.pluck(440 + landed * 9, .03); };
    const tick = () => { if (moon < MOONS) moons.children[moon++].classList.add('on'); };
    const drip = (n, every) => { for (let k = 0; k < n; k++) later(() => { land(1); if (k % 2 === 0) tick(); }, k * every); };
    const reset = () => {
      st.classList.add('ij-mf-bg'); st.classList.remove('ij-mf-done'); landed = 0; moon = 0; done.clear();
      T.forEach((t, i) => { t.classList.remove('in', 'pair'); const dx = ((i * 53) % 160) - 80; t.style.setProperty('--dx', dx + 'px'); });
      [...moons.children].forEach(m => m.classList.remove('on'));
    };
    const B = [
      { ms: 5200, go() { snd.hum([196, 247, 294]); say('تخيّل كتاب ينكتب قطعة قطعة: فقرة اليوم، وفقرة بعد شهور، على حسب اللي يصير.'); } },
      { ms: 5600, go() { drip(6, 800); say('وكل قطعة تنحط في مكانها من أول مرة.', 'ومكانها يحدده الوحي، مو وقت نزولها'); } },
      { ms: 5600, go() { drip(4, 1100); say('﴿لَوْلَا نُزِّلَ عَلَيْهِ الْقُرْآنُ جُمْلَةً وَاحِدَةً﴾', 'قالوا: ليش ما نزل كامل مرة وحدة؟ · الفرقان ٣٢'); } },
      { ms: 5400, go() { drip(5, 900); say('﴿كَذَٰلِكَ لِنُثَبِّتَ بِهِ فُؤَادَكَ﴾', 'تنزل الآية وقت ما يصير الشي، فتثبّت القلب · الفرقان ٣٢'); } },
      { ms: 5600, go() { put(pair[0]); T[pair[0]].classList.add('pair'); snd.pluck(523); later(() => { tick(); tick(); tick(); put(pair[1]); T[pair[1]].classList.add('pair'); snd.pluck(587); }, 2600);
        say('آية تنزل بعد سنين، وتنحط جنب آية نزلت قبلها.', 'ترتيب المصحف مو ترتيب النزول'); } },
      { ms: 5600, go() { T.forEach(t => t.classList.remove('pair')); drip(6, 800); say('وعثمان رضي الله عنه يقول: «يا ابن أخي، لا أغير شيئا منه من مكانه».', 'مكان الآية جزء من القرآن، مثل كلماتها'); } },
      { ms: 5400, go() { drip(T.length - landed, 120); later(() => { while (moon < MOONS) tick(); }, 1200); say('النزول مشى مع الأحداث...'); } },
      { ms: 6200, go() { land(T.length); st.classList.add('ij-mf-done'); snd.hum([262, 330, 392]);
        say('«على حسب الوقائع تنزيلا وعلى حسب الحكمة ترتيبا».', 'الزركشي ينقلها عن شيخه، في البرهان'); },
        still() { T.forEach(t => t.classList.add('in')); [...moons.children].forEach(m => m.classList.add('on')); st.classList.add('ij-mf-done'); } },
      { ms: 5200, go() { say('بناء واحد، من قطع نزلت في ظروف ما لها علاقة ببعض.', 'وهذا شي ما يقدر عليه كاتب يعيش يومه بيومه'); } },
    ];
    return { reset, beats: B };
  },
};

// يصلح الحياة (khamr): a city at night and three jars. Faith first (Aisha's words), then the ruling in three steps:
// a scale that tips toward the harm (البقرة ٢١٩), the times of the five prayers closing in (النساء ٤٣), then «فاجتنبوه»
// (المائدة ٩٠) and «فهل أنتم منتهون». The jars are poured out and it runs in the streets of Madinah (Anas, البخاري).
// No people, no one drinking.
FILMS.khamr = {
  label: 'مشهد تحريم الخمر',
  end: ['﴿يَا أَيُّهَا الَّذِينَ آمَنُوا إِنَّمَا الْخَمْرُ وَالْمَيْسِرُ وَالْأَنْصَابُ وَالْأَزْلَامُ رِجْسٌ مِنْ عَمَلِ الشَّيْطَانِ فَاجْتَنِبُوهُ لَعَلَّكُمْ تُفْلِحُونَ﴾', 'المائدة ٩٠'],
  build({ svg, el, snd, say, st, later }) {
    svg.innerHTML = `<defs><radialGradient id="ijKmG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#ffd58f" stop-opacity=".8"/><stop offset="1" stop-color="#ffd58f" stop-opacity="0"/></radialGradient></defs>
      <g class="ij-km-stars"></g><g class="ij-km-city"></g><g class="ij-km-flow"></g><g class="ij-km-jars"></g><g class="ij-km-scale"></g><g class="ij-km-pray"></g><g class="ij-km-steps"></g>`;
    const q = c => svg.querySelector(c);
    const stars = q('.ij-km-stars'), city = q('.ij-km-city'), flow = q('.ij-km-flow'), jars = q('.ij-km-jars'), scale = q('.ij-km-scale'), pray = q('.ij-km-pray'), steps = q('.ij-km-steps');
    for (let k = 0; k < 40; k++) el('circle', { cx: (k * 101) % 400, cy: 20 + (k * 43) % 170, r: k % 5 ? .9 : 1.5, fill: '#fff', opacity: .2 + (k % 3) * .14 }, stars);
    // the city: low houses with lit windows, two palms, and the streets between them
    el('rect', { x: 0, y: 236, width: 400, height: 90, fill: '#2a2230', stroke: 'none' }, city);
    [[0, 196, 70, 44], [62, 206, 56, 34], [150, 200, 62, 40], [238, 192, 58, 48], [322, 204, 78, 36]].forEach(([x, y, w, h], k) => {
      el('rect', { x, y, width: w, height: h, fill: k % 2 ? '#211b29' : '#1b1724', stroke: 'none' }, city);
      el('rect', { x: x + w / 2 - 5, y: y + 10, width: 10, height: 12, rx: 2, fill: '#ffcf86', stroke: 'none', class: 'ij-km-win' }, city);
    });
    [[128, 236], [300, 236]].forEach(([x, y]) => { el('path', { d: `M${x} ${y} q 3 -26 0 -46`, fill: 'none', stroke: '#18131f', 'stroke-width': 5, 'stroke-linecap': 'round' }, city);
      for (let k = 0; k < 6; k++) { const a = -150 + k * 60; el('path', { d: `M${x} ${y - 46} q ${Math.cos(a * Math.PI / 180) * 10} -14 ${Math.cos(a * Math.PI / 180) * 22} ${-4 + Math.abs(Math.sin(a * Math.PI / 180)) * 6}`, fill: 'none', stroke: '#18131f', 'stroke-width': 4, 'stroke-linecap': 'round' }, city); } });
    const lanes = ['M200 238 C 170 252, 110 262, 30 268', 'M200 238 C 230 254, 290 262, 380 270', 'M200 238 C 196 260, 204 290, 196 330'];
    lanes.forEach(d => el('path', { d, fill: 'none', stroke: '#3a3040', 'stroke-width': 12, 'stroke-linecap': 'round' }, city));
    const drips = ['M150 222 Q 168 232 200 240', 'M200 222 V 240', 'M250 222 Q 232 232 200 240'];
    const streams = [...drips, ...lanes].map((d, k) => { const p = el('path', { d, fill: 'none', class: 'ij-km-st' + (k < 3 ? ' d' : ''), pathLength: 100 }, flow); return p; });
    // three jars on a ledge, with a warm light behind them
    el('ellipse', { cx: 200, cy: 168, rx: 110, ry: 60, fill: 'url(#ijKmG)', stroke: 'none', class: 'ij-km-lt' }, jars);
    el('rect', { x: 120, y: 214, width: 160, height: 8, rx: 3, fill: '#4a3a2c', stroke: 'none' }, jars);
    const J = [150, 200, 250].map((x, k) => {
      const o = el('g', { class: 'ij-km-j' }, jars); o.style.transform = `translate(${x}px,214px)`;
      const g = el('g', { class: 'ij-km-jb' }, o); g.style.setProperty('--r', (k - 1) * 14 - 70 + 'deg');
      el('path', { d: 'M-9 -62 h18 v6 c0 4 12 8 14 22 c3 18 -4 28 -12 34 h-22 c-8 -6 -15 -16 -12 -34 c2 -14 14 -18 14 -22 z', fill: '#a8643f', stroke: '#6e3d25', 'stroke-width': 1.5 }, g);
      el('path', { d: 'M-15 -30 h30', stroke: '#e2b07a', 'stroke-width': 2, fill: 'none', opacity: .7 }, g);
      return o;
    });
    // step 1: a scale, harm heavier than benefit
    const beam = el('g', { class: 'ij-km-beam' }, scale);
    el('path', { d: 'M200 52 V 118 M184 118 h32', stroke: '#e9dcc0', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, scale);
    el('path', { d: 'M120 60 H280', stroke: '#e9dcc0', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, beam);
    [[130, 'منافع', 'ij-km-pl'], [270, 'إثم', 'ij-km-pr']].forEach(([x, t, c]) => { const g = el('g', { class: c }, beam);
      el('path', { d: `M${x} 60 L ${x - 20} 92 M${x} 60 L ${x + 20} 92`, stroke: '#e9dcc0', 'stroke-width': 1.5, fill: 'none' }, g);
      el('path', { d: `M${x - 26} 92 h52 a26 10 0 0 1 -52 0z`, fill: '#e9dcc0', stroke: 'none' }, g);
      const tx = el('text', { x, y: 122, 'text-anchor': 'middle', class: 'ij-km-lab' }, g); tx.textContent = t; });
    // step 2: the five prayers as five lights on an arc over the city; the free time between them closes in
    for (let k = 0; k < 5; k++) { const a = Math.PI * (0.12 + k * 0.19), x = 200 - Math.cos(a) * 150, y = 150 - Math.sin(a) * 100;
      el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 6.5, class: 'ij-km-p', style: `--k:${k}` }, pray); }
    el('path', { d: 'M50 150 A 150 100 0 0 1 350 150', fill: 'none', class: 'ij-km-arc', pathLength: 100 }, pray);
    // the three steps
    ['١', '٢', '٣'].forEach((t, k) => { const g = el('g', { class: 'ij-km-s', transform: `translate(${352 - k * 34} 46)` }, steps); el('circle', { r: 13 }, g); const x = el('text', { y: 6, 'text-anchor': 'middle' }, g); x.textContent = t; });
    const step = n => [...steps.children].forEach((g, k) => { g.classList.toggle('on', k < n); g.classList.toggle('now', k === n - 1); });
    const reset = () => {
      st.classList.add('ij-km-bg'); st.classList.remove('ij-dawn'); steps.classList.remove('on'); scale.classList.remove('on', 'tip'); pray.classList.remove('on', 'close');
      jars.classList.remove('out'); J.forEach(g => g.classList.remove('pour')); streams.forEach(s => s.classList.remove('on')); step(0);
    };
    const B = [
      { ms: 4800, go() { snd.hum([196, 233, 294]); say('عند العرب، الخمر كانت في مجالسهم وشعرهم وفخرهم.', 'ما كان فيه عادة أصعب منها تنقلع'); } },
      { ms: 6000, go() { say('عائشة رضي الله عنها تقول: لو أول شي نزل «لا تشربوا الخمر» لقالوا «لا ندع الخمر أبدا».', 'صحيح البخاري'); } },
      { ms: 4600, go() { steps.classList.add('on'); snd.pluck(523); say('فنزل الإيمان أول. وبعدين جا الحكم على خطوات.'); } },
      { ms: 6400, go() { step(1); scale.classList.add('on'); later(() => scale.classList.add('tip'), 1200); snd.pluck(587);
        say('﴿قُلْ فِيهِمَا إِثْمٌ كَبِيرٌ وَمَنَافِعُ لِلنَّاسِ وَإِثْمُهُمَا أَكْبَرُ مِنْ نَفْعِهِمَا﴾', 'الخطوة الأولى: الميزان قدامك · البقرة ٢١٩'); } },
      { ms: 6000, go() { step(2); scale.classList.remove('on'); pray.classList.add('on'); later(() => pray.classList.add('close'), 1400); snd.pluck(659);
        say('﴿لَا تَقْرَبُوا الصَّلَاةَ وَأَنْتُمْ سُكَارَىٰ﴾', 'الخطوة الثانية: صار فيه وقت ممنوع · النساء ٤٣'); } },
      { ms: 6400, go() { step(3); pray.classList.remove('on'); snd.low();
        say('﴿إِنَّمَا الْخَمْرُ وَالْمَيْسِرُ وَالْأَنْصَابُ وَالْأَزْلَامُ رِجْسٌ مِنْ عَمَلِ الشَّيْطَانِ فَاجْتَنِبُوهُ﴾', 'الخطوة الأخيرة: حاسمة · المائدة ٩٠'); } },
      { ms: 3800, go() { say('﴿فَهَلْ أَنْتُمْ مُنْتَهُونَ﴾', 'المائدة ٩١'); } },
      { ms: 6600, go() { J.forEach((g, k) => later(() => g.classList.add('pour'), k * 300)); later(() => { streams.forEach(s => s.classList.add('on')); snd.noise(true, 500, .08); }, 900);
        say('وصبّوها. يقول أنس: «فجرت في سكك المدينة».', 'صحيح البخاري'); } },
      { ms: 5200, go() { snd.noise(false); jars.classList.add('out'); st.classList.add('ij-dawn'); snd.hum([262, 330, 392]);
        say('ما فيه نقاش ولا مهلة. القلوب كانت جاهزة.', 'لأن الطريق انمهد قبلها بسنين'); },
        still() { step(3); steps.classList.add('on'); J.forEach(g => g.classList.add('pour')); streams.forEach(s => s.classList.add('on')); jars.classList.add('out'); st.classList.add('ij-dawn'); } },
      { ms: 4800, go() { say('وانتبه: مو كل حكم نزل بالتدرج.', 'التوحيد وترك الأصنام جا حاسم من أول يوم'); } },
    ];
    return { reset, beats: B };
  },
};

return {};
})();
