// The ninth wave (scripts/wave9.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI:
// ذو الفضل العظيم. A home with «مقاييس الفضل» (short films that play by themselves: a small deed, then the reward
// the hadith names, then the worldly thing it is likened to, measured in today's numbers), the count (every passage
// of the mushaf on His bounty, and every word of its five roots), and the groups as shelves. Each entry may end with
// the deed and the bounty side by side (a share card), «تخيّل» (a scene to picture), the numbers of its measure and
// its film. #fadl/f/<film> plays a film, #fadl/j[/<side>] is the whole inventory, #fadl/x/<id> the passages one entry
// explains, #fadl/m how we counted. Only the worldly side is ever measured; the reward itself is never given a size.
// Motion is gentle and stops under prefers-reduced-motion: a film then shows each scene still, one tap at a time.
const WAVE9 = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, fold, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead, st, save } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.5L16.5 4 20 7.5 7.5 20z"/><path d="M8 12.5l1.5 1.5M10.5 10l1.5 1.5M13 7.5l1.5 1.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
};
const passage = v => { const [f] = v.a.split('-').map(Number); return v.t.map((t, i) => `${esc(t)} <span class="anum" aria-label="آية ${AR(f + i)}">${AR(f + i)}</span>`).join(' '); };
const DAR = { d: 'في الدنيا', a: 'في الآخرة', da: 'في الدنيا والآخرة' };

// ---------- the pictures of the films ----------
// Each builder returns SVG (viewBox 1000 x 625) whose layers are <g data-l="name" class="fl a-…">: a scene turns on the
// layers it names. a-fade fades in, a-rise comes up from below, a-grow grows from its foot, a-draw draws its line, and
// a-cells shows its children one after another (each child carries --d, its delay). All motion is CSS.
const W = 1000, H = 625, GND = 500;
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const stars = (n = 60, top = 300) => { seed = 7; return `<g class="fl-stars">${Array.from({ length: n }, () => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * top).toFixed(0)}" r="${(rnd() * 1.4 + .3).toFixed(1)}" opacity="${(rnd() * .6 + .2).toFixed(2)}"/>`).join('')}</g>`; };
const L = (name, a, inner, x = '') => `<g data-l="${name}" class="fl a-${a}"${x}>${inner}</g>`;
const cells = (list, total = 2.2) => list.map((c, i) => c.replace(/^<(\w+)/, `<$1 style="--d:${(i * total / list.length).toFixed(3)}s"`)).join('');
const txt = (x, y, t, cls = '', extra = '') => `<text x="${x}" y="${y}" class="${cls}"${extra}>${t}</text>`;
const ground = () => `<rect x="0" y="${GND}" width="${W}" height="${H - GND}" class="fl-ground"/>`;
// Uhud along its main axis (SRTM 1", relief above a 630 m base, 90 samples over 7.26 km); the height is drawn ×3.
const UHUD = { L: 7.26, p: [17, 37, 91, 103, 117, 157, 198, 215, 229, 233, 242, 257, 264, 290, 290, 296, 306, 324, 328, 339, 356, 373, 376, 381, 379, 380, 370, 356, 364, 372, 383, 386, 402, 403, 392, 392, 382, 404, 420, 416, 401, 417, 421, 419, 404, 398, 384, 366, 366, 355, 363, 364, 354, 336, 341, 353, 363, 374, 373, 354, 365, 377, 375, 398, 411, 409, 364, 317, 292, 297, 290, 262, 243, 238, 230, 207, 186, 171, 179, 183, 177, 160, 119, 94, 105, 129, 143, 137, 107, 40] };
const X0 = 110, X1 = 890, EX = 3, PXM = (X1 - X0) / (UHUD.L * 1000), yOf = h => GND - h * EX * PXM;
const uhudPath = (dx = 0, dy = 0, k = 1) => { const n = UHUD.p.length; let d = `M${X0 + dx} ${GND + dy}`; UHUD.p.forEach((h, i) => { d += ` L${(X0 + dx + (i + .5) * (X1 - X0) / n).toFixed(1)} ${(GND - (GND - yOf(h)) * k + dy).toFixed(1)}`; }); return d + ` L${X1 + dx} ${GND + dy} Z`; };
const grid = (n, cols, x0, y0, step, r, cls) => Array.from({ length: n }, (_, i) => `<circle cx="${x0 + (cols - 1 - i % cols) * step}" cy="${y0 + Math.floor(i / cols) * step}" r="${r}" class="${cls}"/>`);
const squares = (n, cols, x0, y0, step, size, cls) => Array.from({ length: n }, (_, i) => `<rect x="${x0 + (cols - 1 - i % cols) * step}" y="${y0 + Math.floor(i / cols) * step}" width="${size}" height="${size}" rx="${size / 5}" class="${cls}"/>`);
const peak = Math.max(...UHUD.p), pkx = X0 + (UHUD.p.indexOf(peak) + .5) * (X1 - X0) / UHUD.p.length;

const ART = {
  qirat: () => {
    const pb = 230 * PXM, ph = 146 * EX * PXM, px = X0 + 80;
    return `${stars()}${ground()}
    ${L('clock', 'fade', `<circle cx="500" cy="250" r="70" class="fl-ring-bg"/><circle cx="500" cy="250" r="70" class="fl-ring" pathLength="1" transform="rotate(-90 500 250)"/>${txt(500, 262, '٥ د', 'fl-num')}`)}
    ${L('uhud2', 'rise', `<path d="${uhudPath(50, -20)}" class="fl-mount2"/>`)}
    ${L('uhud', 'rise', `<path d="${uhudPath()}" class="fl-mount"/>`)}
    ${L('len', 'fade', `<line x1="${X0}" y1="${GND + 30}" x2="${X1}" y2="${GND + 30}" class="fl-dim"/>${txt(500, GND + 62, 'قرابة ٧ كم', 'fl-lab')}`)}
    ${L('hgt', 'fade', `<line x1="${pkx}" y1="${GND}" x2="${pkx}" y2="${yOf(peak)}" class="fl-dim"/>${txt(pkx, yOf(peak) - 18, 'قرابة ٤٥٠ م', 'fl-lab')}`)}
    ${L('pyr', 'grow', `<path d="M${px - pb / 2} ${GND} L${px} ${GND - ph} L${px + pb / 2} ${GND} Z" class="fl-pyr"/>${txt(px, GND - ph - 14, 'هرم خوفو', 'fl-lab small')}`)}
    ${L('scale', 'fade', txt(500, 605, 'الارتفاع مكبّر ٣ مرات عشان يبان', 'fl-note', ' text-anchor="middle"'))}`;
  },
  tamra: () => `${stars()}${ground()}
    ${L('glow', 'fade', '<circle cx="500" cy="420" r="120" class="fl-glow"/>')}
    ${L('date', 'fade', '<ellipse cx="500" cy="470" rx="16" ry="26" class="fl-date"/>')}
    ${L('grow1', 'grow', '<ellipse cx="500" cy="430" rx="40" ry="66" class="fl-date"/>')}
    ${L('mount', 'grow', `<path d="${uhudPath(0, 0, 1.15)}" class="fl-mount"/>`)}
    ${L('date2', 'fade', `<ellipse cx="${X1 + 40}" cy="${GND - 8}" rx="5" ry="8" class="fl-date"/>${txt(X1 + 40, GND + 34, 'تمرة', 'fl-lab small')}`)}
    ${L('half', 'fade', '<path d="M500 400 a22 36 0 0 1 0 72 z" class="fl-date"/>')}`,
  hasana: () => `${stars(40, 80)}
    ${L('one', 'fade', '<circle cx="500" cy="300" r="22" class="fl-dot big"/>')}
    ${L('ten', 'cells', cells(grid(10, 5, 400, 255, 50, 14, 'fl-dot'), .8))}
    ${L('all', 'cells', cells(grid(700, 35, 125, 95, 22, 7, 'fl-dot'), 2.6))}
    ${L('more', 'cells', (seed = 3, cells(Array.from({ length: 160 }, () => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * H).toFixed(0)}" r="${(rnd() * 3 + 1).toFixed(1)}" class="fl-dot faint"/>`), 2.4)))}
    ${L('bad', 'fade', '<circle cx="500" cy="300" r="22" class="fl-dot bad"/>')}`,
  harf: () => `${stars(40, 100)}
    ${L('page', 'fade', `<rect x="350" y="110" width="300" height="400" rx="18" class="fl-page"/>${Array.from({ length: 9 }, (_, i) => `<line x1="385" x2="615" y1="${170 + i * 38}" y2="${170 + i * 38}" class="fl-pline"/>`).join('')}`)}
    ${[['l1', 'ا', 720], ['l2', 'ل', 500], ['l3', 'م', 280]].map(([k, c, x]) => L(k, 'rise', `${txt(x, 300, c, 'fl-letter')}${txt(x, 380, '+١٠', 'fl-lab')}`)).join('')}
    ${L('sum', 'fade', txt(500, 470, '= ٣٠', 'fl-num big'))}
    ${L('rain', 'cells', (seed = 5, cells(Array.from({ length: 220 }, () => txt((rnd() * 940 + 30).toFixed(0), (rnd() * 520 + 60).toFixed(0), '١٠', 'fl-tiny')), 2.6)))}`,
  jamaa: () => `${stars()}${ground()}
    ${L('one', 'fade', `<rect x="140" y="${GND - 14}" width="44" height="14" class="fl-step solo"/>${txt(162, GND + 34, 'وحدك', 'fl-lab small')}`)}
    ${L('stairs', 'cells', cells(Array.from({ length: 27 }, (_, i) => `<rect x="${240 + i * 24}" y="${GND - (i + 1) * 14}" width="24" height="${(i + 1) * 14}" class="fl-step"/>`), 1.8) + txt(560, GND + 34, 'مع الجماعة', 'fl-lab small'))}
    ${L('year', 'fade', txt(500, 120, '١٨٢٥ صلاة × ٢٧', 'fl-num'))}
    ${L('night', 'fade', '<rect x="0" y="0" width="1000" height="500" class="fl-night"/><circle cx="820" cy="110" r="38" class="fl-moon"/>')}
    ${L('dawn', 'fade', '<ellipse cx="500" cy="500" rx="560" ry="150" class="fl-dawn"/>')}`,
  haram: () => `${stars()}
    ${L('one', 'fade', '<circle cx="500" cy="300" r="16" class="fl-dot big"/>')}
    ${L('count', 'fade', '<circle cx="500" cy="300" r="120" class="fl-glow"/>')}
    ${L('years', 'cells', cells(Array.from({ length: 55 }, (_, i) => `<rect x="${870 - i * 14}" y="160" width="9" height="300" rx="3" class="fl-bar"/>`), 2.2) + txt(500, 510, '٥٥ سنة من الصلوات الخمس', 'fl-lab'))}
    ${L('nabawi', 'fade', `<rect x="870" y="${160 + 300 * (1 - .55)}" width="9" height="${300 * .55}" rx="3" class="fl-bar hot"/>${txt(700, 130, 'ألف صلاة ≈ ٢٠٠ يوم', 'fl-lab small')}`)}`,
  shawwal: () => `${stars(40, 80)}
    ${L('ram', 'cells', cells(squares(30, 10, 330, 200, 34, 28, 'fl-sq'), 1.2) + txt(500, 330, 'رمضان', 'fl-lab small'))}
    ${L('six', 'cells', cells(squares(6, 6, 395, 360, 34, 28, 'fl-sq hot'), .6) + txt(500, 430, 'ست من شوال', 'fl-lab small'))}
    ${L('year', 'cells', cells(squares(360, 30, 115, 120, 26, 21, 'fl-sq soft'), 2.6) + txt(500, 465, '٣٦٠ يوم', 'fl-lab'))}
    ${L('life', 'fade', txt(500, 540, 'وكل سنة كذا', 'fl-lab small'))}`,
  qadr: () => {
    const yr = 760 / 84, x1 = 880;
    return `${stars(90, 520)}
    ${L('moon', 'fade', '<circle cx="500" cy="170" r="46" class="fl-moon"/><circle cx="520" cy="158" r="42" class="fl-moon-cut"/>')}
    ${L('bar', 'grow', `<rect x="${x1 - 83.33 * yr}" y="300" width="${83.33 * yr}" height="34" rx="8" class="fl-bar hot"/>${txt(x1 - 83.33 * yr / 2, 285, 'ألف شهر = ٨٣ سنة و٤ أشهر', 'fl-lab small')}`, ' style="transform-origin:880px 317px"')}
    ${L('life', 'grow', `<rect x="${x1 - 73.3 * yr}" y="390" width="${73.3 * yr}" height="34" rx="8" class="fl-bar"/>${txt(x1 - 73.3 * yr / 2, 465, 'متوسط عمر الإنسان: ٧٣ سنة', 'fl-lab small')}`, ' style="transform-origin:880px 407px"')}`;
  },
  habba: () => {
    const base = 520, xs = [230, 320, 410, 500, 590, 680, 770];
    const ears = xs.map((x, k) => ({ x, y: 170 + (k % 2) * 30 }));
    seed = 11;
    const grains = ears.flatMap(e => Array.from({ length: 100 }, () => { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()); return `<circle cx="${(e.x + Math.cos(a) * r * 26).toFixed(1)}" cy="${(e.y + Math.sin(a) * r * 62).toFixed(1)}" r="2.6" class="fl-grain"/>`; }));
    return `${stars(40, 80)}
    ${L('soil', 'fade', `<rect x="0" y="${base}" width="${W}" height="${H - base}" class="fl-soil"/>`)}
    ${L('seed', 'fade', `<ellipse cx="500" cy="${base - 6}" rx="9" ry="5" class="fl-grain big"/>`)}
    ${L('stalks', 'draw', ears.map(e => `<path d="M500 ${base} Q${(500 + e.x) / 2} ${base - 120} ${e.x} ${e.y + 60}" class="fl-stalk" pathLength="1"/><ellipse cx="${e.x}" cy="${e.y}" rx="28" ry="64" class="fl-ear"/>`).join(''))}
    ${L('grains', 'cells', cells(grains, 2.6))}
    ${L('more', 'cells', (seed = 13, cells(Array.from({ length: 120 }, () => `<circle cx="${(rnd() * W).toFixed(0)}" cy="${(rnd() * 480).toFixed(0)}" r="2.2" class="fl-grain faint"/>`), 2.2)))}`;
  },
  akhir: () => `${stars(110, 625)}
    ${L('earth', 'grow', '<circle cx="500" cy="300" r="78" class="fl-earth"/><path d="M450 260c20-14 46-8 58 6s-4 30 10 40-6 30-30 26-34-20-40-40 2-32 2-32z" class="fl-land"/>', ' style="transform-origin:500px 300px"')}
    ${L('ten', 'cells', cells(Array.from({ length: 10 }, (_, i) => { const a = Math.PI * (i / 9) + Math.PI, x = 500 + Math.cos(a) * 330, y = 330 + Math.sin(a) * 210; return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="44" class="fl-earth"/>`; }), 1.6))}`,
  mikhyat: () => `${stars()}
    ${L('crowd', 'cells', (seed = 17, cells(Array.from({ length: 420 }, () => `<circle cx="${(rnd() * 960 + 20).toFixed(0)}" cy="${(rnd() * 170 + 330).toFixed(0)}" r="3" class="fl-person"/>`), 2.4)))}
    ${L('sea', 'fade', '<rect x="0" y="330" width="1000" height="295" class="fl-sea"/><path d="M0 330 q25 -10 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" class="fl-wave"/>')}
    ${L('needle', 'fade', '<line x1="500" y1="120" x2="500" y2="300" class="fl-needle"/><ellipse cx="500" cy="134" rx="3" ry="7" class="fl-eye"/>')}
    ${L('dip', 'rise', '<line x1="500" y1="190" x2="500" y2="370" class="fl-needle"/>', ' style="--rise:-70px"')}
    ${L('drop', 'fade', '<circle cx="500" cy="384" r="3.5" class="fl-drop"/>')}`,
  rahma: () => `${stars(40, 60)}
    ${L('grid', 'fade', squares(100, 10, 290, 95, 44, 36, 'fl-sq line').join(''))}
    ${L('one', 'fade', `<rect x="${290 + 9 * 44}" y="95" width="36" height="36" rx="7" class="fl-sq hot"/>`)}
    ${L('rest', 'cells', cells(squares(100, 10, 290, 95, 44, 36, 'fl-sq warm').slice(1), 2.4))}`,
};

// ---------- the film player ----------
const film = { timer: 0, at: 0, paused: false };
function stop() { clearTimeout(film.timer); film.timer = 0; }
function filmScreen(s, d, id) {
  const F = (d.films || []).find(f => f.id === id); if (!F) return K.notFound(s);
  const reduce = still(), N = F.s.length;
  K.root().innerHTML = `<div class="fd-film"><div class="x-top"><a class="round" href="#${s}" aria-label="سكّر">${ic.x}</a><span class="fd-film-t">${esc(F.t)}</span><button class="round" id="fdTopShare" type="button" aria-label="شارك المشهد">${I.share}</button></div>
    <div class="fd-stage" id="fdStage" role="button" tabindex="0" aria-label="المشهد: اضغط يسار للي بعده، ويمين للي قبله، والوسط للإيقاف">
      <svg class="fd-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART[F.id] ? ART[F.id]() : stars()}</svg>
      <p class="fd-big" id="fdBig" aria-hidden="true"></p>
      <div class="fd-cap" id="fdCap" aria-live="polite"></div>
      <div class="fd-end" id="fdEnd"></div>
      <span class="fd-pause" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></span>
    </div>
    <div class="fd-bar" aria-hidden="true">${F.s.map(() => '<i></i>').join('')}<i></i></div>
    ${reduce ? '<p class="fd-hint">الحركة متوقفة في جهازك: اضغط يسار الصورة للقطة اللي بعدها، ويمينها للي قبلها.</p>' : '<p class="fd-hint">اضغط يسار الصورة للقطة اللي بعدها، ويمينها للي قبلها، ووسطها للإيقاف.</p>'}
    <details class="x-src fd-src"><summary>${I.book}<span>الأحاديث في هالفيلم <b>${AR(F.hd.length)}</b></span></summary>
      ${F.hd.map(x => `<p class="x-src-q"><b>${esc(x.n)}، ${esc(x.k)}${x.g && !/^رواه/.test(x.g) ? `، ${esc(x.g)}` : ''}</b>«${esc(x.q)}»</p>`).join('')}
      <p class="x-src-note">قسنا الأشياء الدنيوية فقط (الجبل، والأيام، والبحر)، والأجر نفسه غيب ما نعطيه رقم.</p></details>
    ${F.e && d.byId[F.e] ? `<a class="md-all" href="#${s}/e/${F.e}">${ic.eye}اقرأ الشرح: ${esc(d.byId[F.e].t)}${I.chev}</a>` : ''}${draftNote}</div>`;
  window.scrollTo(0, 0);
  const st0 = $('fdStage'), layers = [...st0.querySelectorAll('[data-l]')], bars = [...document.querySelectorAll('.fd-bar i')];
  const gone = () => !st0.isConnected;
  function scene() {
    if (gone()) return stop();
    bars.forEach((b, i) => b.classList.toggle('on', i <= film.at));
    if (film.at >= N) return finish();
    const c = F.s[film.at], on = new Set(c.on || []);
    layers.forEach(l => l.classList.toggle('on', on.has(l.dataset.l)));
    const cap = $('fdCap'), big = $('fdBig');
    cap.classList.remove('in'); big.classList.remove('in'); st0.classList.remove('done');
    setTimeout(() => {
      if (gone()) return;
      cap.innerHTML = `<p>${esc(c.c)}</p>${c.sub ? `<small>${esc(c.sub)}</small>` : ''}`; cap.classList.add('in');
      big.textContent = c.big || ''; if (c.big) big.classList.add('in');
    }, reduce ? 0 : 380);
    next(c.d * 1000);
  }
  function finish() {
    stop(); layers.forEach(l => l.classList.remove('on')); $('fdCap').classList.remove('in'); $('fdBig').classList.remove('in');
    st0.classList.add('done');
    $('fdEnd').innerHTML = `<div>${F.end.v.map(v => `<p class="fd-v">﴿${esc(v.q)}﴾</p>`).join('')}<small>${esc(F.end.v.map(v => v.n).filter((x, i, a) => a.indexOf(x) === i).map(r => { const [a, b] = r.split(':'); return `${d.names[a - 1]} ${AR(b)}`; }).join(' · '))}</small>
      <p class="fd-say">${esc(F.end.say)}</p><div class="fd-acts"><button class="btn primary" id="fdAgain" type="button">شغّله مرة ثانية</button>${share ? '<button class="btn ghost" id="fdShare" type="button">شارك</button>' : ''}</div></div>`;
    $('fdAgain').onclick = ev => { ev.stopPropagation(); film.at = 0; film.paused = false; st0.classList.remove('paused'); scene(); };
    if ($('fdShare')) $('fdShare').onclick = ev => { ev.stopPropagation(); share(); };
  }
  const share = () => { const v = F.end.v[0], [vs, va] = v.n.split(':'); K.stageShare({ k: 'note', label: K.SEC[s].t, title: F.t, text: `${F.k}: ${F.s.map(x => x.c).slice(0, 3).join('، ')}`, at: { s: +vs, a: va, q: v.q }, num: +vs, link: `${s}/f/${F.id}`, src: [...new Set(F.hd.map(x => x.n))].join('، '), id: 'fdf' + F.id }); };
  function next(ms) { stop(); if (!film.paused && !reduce) film.timer = setTimeout(() => { film.at++; scene(); }, ms); }
  // Jump to a shot (N is the end screen): it shows at once, and its timer starts again unless the film is paused.
  const go = i => { if (gone() || i < 0 || i > N || i === film.at) return; stop(); film.at = i; $('fdEnd').innerHTML = ''; scene(); };
  const toggle = () => {
    if (film.at >= N) return;
    if (reduce) return go(film.at + 1);
    film.paused = !film.paused; st0.classList.toggle('paused', film.paused);
    if (film.paused) stop(); else next(1200);
  };
  K.stageNav(st0, { next: () => go(film.at + 1), prev: () => go(film.at - 1), toggle });
  $('fdTopShare').onclick = ev => { ev.stopPropagation(); share(); };
  film.at = 0; film.paused = false; scene();
}
addEventListener('hashchange', () => { if (!/^#fadl\/f\//.test(location.hash)) stop(); });

// ---------- home ----------
// A still of a film: its picture with the layers of its fullest scene on.
const thumb = F => { if (!ART[F.id]) return ''; const on = new Set(F.s.reduce((a, c) => (c.on || []).length > a.length ? c.on : a, [])); return ART[F.id]().replace(/data-l="(\w+)" class="fl /g, (m, l) => on.has(l) ? `data-l="${l}" class="fl on ` : m); };
const fcard = (s, F, i) => `<a class="fd-fcard" href="#${s}/f/${F.id}" style="--i:${i}"><span class="fd-fcard-art"><svg class="fd-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${thumb(F)}</svg><span class="fd-fcard-go">${ic.play}</span></span>
  <span class="fd-fcard-in"><small>${esc(F.k)}</small><b>${esc(F.t)}</b></span></a>`;
function shelf(s, d, k) {
  const list = d.items.filter(e => e.g === k); if (!list.length) return '';
  const g = d.group[k], S = d.stats || { side: {} };
  const n = k === 'khazain' ? (S.side.sifa || 0) : k === 'dunya' ? (S.side.dunya || 0) + (S.side.lawla || 0) : k === 'huda' ? (S.side.huda || 0) + (S.side.tafdil || 0) : (S.side[k] || 0);
  return `<h2 class="x-h2 fd-shelf" id="xg-${k}" style="${hue(g.h)}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small>${n ? `<a href="#${s}/j/${k}">${AR(n)} موضع${I.chev}</a>` : ''}</h2>
    <div class="fd-cards">${list.map((e, i) => `<a class="fd-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)};--i:${Math.min(i, 14)}">
      ${e.amal ? `<span class="fd-card-aj"><span>${esc(e.amal)}</span>${ic.arrow}<b>${esc(e.ajr)}</b></span>` : ''}<b>${esc(e.t)}</b><small>${esc(e.h)}</small>${e.film ? `<span class="fd-card-f">${ic.play}فيلم</span>` : ''}</a>`).join('')}</div>`;
}
UI.fadl = {
  home(s, d) {
    const S = d.stats, Wd = d.words || { root: {} }, R = d.roots || {};
    const films = d.films || [];
    const sides = Object.entries(d.sides || {}).filter(([k]) => S && S.side[k]);
    const H8 = { sifa: 262, mudaafa: 140, akhira: 160, dunya: 190, lawla: 20, huda: 215, tafdil: 300, mawqif: 330 };
    return `${hero(s, d)}
      <p class="x-sub fd-intro">«فضل» يعني عطاء فوق اللي تستحقه. الله يعطيك على العمل الصغير شي كبير، ويعطيك بدون ما تسأل، ويضاعف لك. هنا جمعنا كل موضع في القرآن تكلم عن فضله، وأحاديث صحيحة تقرّب لك حجمه بأشياء تعرفها: جبل، وتمرة، وسنين من عمرك.</p>
      ${films.length ? `<h2 class="x-h2 fd-films-h">${ic.play}مقاييس الفضل<small>أفلام قصيرة تشتغل لحالها، قرابة دقيقة لكل واحد</small></h2>
        <div class="fd-films" role="list">${films.map((F, i) => fcard(s, F, i)).join('')}</div>` : ''}
      ${S ? `<div class="kh-count fd-count"><div class="kh-count-top"><span class="kh-count-n" data-n="${S.n}">${AR(S.n)}</span><span class="kh-count-l">موضع في القرآن يكلمك عن فضل الله<small>في ${AR(S.v)} آية من ${AR(S.surahs)} سورة. وكلمات «الفضل» و«النعمة» و«المنّ» و«العطاء» و«المضاعفة» جت ${AR(Wd.all)} مرة</small></span></div>
        <div class="kh-bar" role="img" aria-label="توزيع المواضع">${sides.map(([k, t]) => `<a href="#${s}/j/${k}" style="--h:${H8[k]};flex:${S.side[k]}" title="${esc(t)}: ${AR(S.side[k])}"></a>`).join('')}</div>
        <div class="kh-legend">${sides.map(([k, t]) => `<a href="#${s}/j/${k}" style="--h:${H8[k]}"><i></i>${esc(t)} <small>${AR(S.side[k])}</small></a>`).join('')}</div>
        <div class="kh-count-go"><a class="btn primary" href="#${s}/j">${ic.list}تصفّح كل المواضع</a><a class="btn ghost" href="#${s}/m">${ic.ruler}كيف عددناها؟</a></div></div>` : ''}
      ${searchBox()}<div id="xMain">${d.groups.map(([k]) => shelf(s, d, k)).join('')}${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const n = K.root().querySelector('.kh-count-n');
    if (n && !still()) { const to = +n.dataset.n, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1200); n.textContent = AR(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  },
  route(s, d, kind, id) {
    if (kind === 'f') { filmScreen(s, d, id); return true; }
    if (kind === 'j') { jardScreen(s, d, { side: id || '' }); return true; }
    if (kind === 'x') { jardScreen(s, d, { e: id }); return true; }
    if (kind === 'm') { methodScreen(s, d); return true; }
    return false;
  },
  hdFirst: true,
  mid(s, d, e) {
    return e.amal ? `<div class="fd-aj" role="group" aria-label="العمل والعطاء"><span class="fd-aj-a"><small>العمل</small>${esc(e.amal)}</span><span class="fd-aj-x" aria-hidden="true">${ic.arrow}</span><span class="fd-aj-b"><small>العطاء</small>${esc(e.ajr)}</span></div>` : '';
  },
  after(s, d, e) {
    const n = d.je && d.je[e.id], F = e.film && (d.films || []).find(f => f.id === e.film);
    return `${e.takhayyal ? `<div class="fd-tk"><span class="fd-tk-k">${ic.eye}تخيّل</span><p>${prose(e.takhayyal)}</p></div>` : ''}
      ${e.miqyas ? `<div class="fd-mq"><span class="fd-mq-k">${ic.ruler}المقياس بأرقام الدنيا</span><div class="fd-mq-g">${e.miqyas.map(m => `<div><b>${esc(m.n)}</b><span>${esc(m.t)}</span></div>`).join('')}</div><p class="fd-mq-n">هذي أرقام الشي الدنيوي اللي جا في الحديث. أما الأجر نفسه فغيب، نؤمن به كما أخبر النبي صلى الله عليه وسلم، وما نعطيه رقم.</p></div>` : ''}
      ${F ? `<a class="fd-play" href="#${s}/f/${F.id}"><span class="fd-play-art"><svg class="fd-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${thumb(F)}</svg></span><span class="fd-play-in"><small>شوف الفيلم</small><b>${esc(F.t)}</b></span><span class="fd-play-go">${ic.play}</span></a>` : ''}
      ${n ? `<a class="md-all" href="#${s}/x/${e.id}">${ic.list}المواضع اللي يشرحها هالمدخل في القرآن (${AR(n)})${I.chev}</a>` : ''}
      ${e.g === 'fahm' && d.stats ? `<a class="md-all" href="#${s}/m">${ic.ruler}كيف عددنا المواضع؟${I.chev}</a>` : ''}`;
  },
};

// ---------- the inventory ----------
let J = null;
async function jard() { return J ||= await fetch(`extra/fadl-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { J = null; throw e; }); }
// A shelf of the home opens the sides it gathers.
const SHELF = { khazain: ['sifa'], dunya: ['dunya', 'lawla'], huda: ['huda', 'tafdil'] };
async function jardScreen(s, d, o) {
  const hash = decodeURIComponent(location.hash.slice(1));
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let all; try { all = await jard(); } catch (e) { K.root().innerHTML = '<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>'; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== hash) return;
  const ent = o.e ? d.byId[o.e] : null; if (o.e && !ent) return K.notFound(s);
  const SD = d.sides || {}, H8 = { sifa: 262, mudaafa: 140, akhira: 160, dunya: 190, lawla: 20, huda: 215, tafdil: 300, mawqif: 330 };
  const base = ent ? all.items.filter(v => v.e === ent.id) : all.items;
  const pick = SHELF[o.side] || (SD[o.side] ? [o.side] : []);
  const f = { sides: pick, tag: '', dar: '', q: '' };
  const sides = Object.keys(SD).filter(k => base.some(v => v.g === k));
  K.root().innerHTML = `<div class="kh-j fd-j"><div class="x-top"><a class="round" href="${ent ? `#${s}/e/${ent.id}` : '#' + s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.list}${ent ? 'مواضع هالمدخل' : 'كل مواضع الفضل في القرآن'}</span><h1 class="x-h1">${ent ? esc(ent.t) : 'كل موضع تكلم عن فضل الله، بترتيب المصحف'}</h1>
    <p class="x-sub">${ent ? 'المواضع اللي يشرحها هالمدخل، بترتيب المصحف.' : 'مع كل موضع: مين اللي يناله، ووش العمل، ووش العطاء، وسطر يشرحه. اختر باب، أو دوّر بكلمة.'}</p>
    ${sides.length > 1 ? `<div class="kh-tags" role="group" aria-label="الباب"><button type="button" data-side="" aria-pressed="${!f.sides.length}">الكل <small>${AR(base.length)}</small></button>${sides.map(k => `<button type="button" data-side="${k}" aria-pressed="${f.sides.includes(k)}" style="--h:${H8[k]}"><i></i>${esc(SD[k])} <small>${AR(base.filter(v => v.g === k).length)}</small></button>`).join('')}</div>` : ''}
    <div class="kh-tools" id="fdTools"></div>
    <div class="kh-chips fd-dar" role="group" aria-label="متى؟">${[['', 'الدنيا والآخرة'], ['d', 'في الدنيا'], ['a', 'في الآخرة']].map(([k, t]) => `<button type="button" data-dar="${k}" aria-pressed="${f.dar === k}">${t}</button>`).join('')}</div>
    <label class="x-search">${I.search}<input id="fdQ" type="search" placeholder="دوّر: رزق، صدقة، يضاعف، الصبر..." autocomplete="off" enterkeyhint="search"></label>
    <p class="kh-countline" id="fdCount" aria-live="polite"></p>
    <div class="kh-vs" id="fdVs"></div><button class="btn ghost kh-more" id="fdMore" type="button" hidden>اعرض أكثر</button>${draftNote}</div>`;
  window.scrollTo(0, 0);
  let list = [], shown = 0;
  const tools = () => {
    const box = $('fdTools'), pool = base.filter(v => !f.sides.length || f.sides.includes(v.g)), n = {};
    for (const v of pool) n[v.tg] = (n[v.tg] || 0) + 1;
    const tags = Object.entries(n).sort((a, b) => b[1] - a[1]);
    if (!f.sides.length || tags.length < 2) { box.innerHTML = ''; f.tag = ''; return; }
    if (f.tag && !n[f.tag]) f.tag = '';
    box.innerHTML = `<div class="kh-chips" role="group" aria-label="الموضوع">${tags.map(([t, c]) => `<button type="button" data-tag="${esc(t)}" aria-pressed="${f.tag === t}">${esc(t)} <small>${AR(c)}</small></button>`).join('')}</div>`;
    box.querySelectorAll('button').forEach(b => b.onclick = () => { f.tag = f.tag === b.dataset.tag ? '' : b.dataset.tag; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tag === f.tag))); apply(); });
  };
  const one = v => { const e = v.e && d.byId[v.e];
    return `<figure class="kh-v fd-v" style="--h:${H8[v.g]}" data-k="${v.s}:${v.a}"><span class="kh-v-tag"><i></i>${esc(SD[v.g])}<em>${esc(v.tg)}</em></span>
      <blockquote>${passage(v)}</blockquote><figcaption>سورة ${all.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption>
      <dl class="fd-v-dl"><div><dt>لمن؟</dt><dd>${esc(v.w)}</dd></div>${v.m ? `<div><dt>العمل</dt><dd>${esc(v.m)}</dd></div>` : ''}<div><dt>العطاء</dt><dd>${esc(v.f)} <small>${DAR[v.r]}</small></dd></div></dl>
      <p class="kh-v-d">${prose(v.d)}</p><div class="kh-v-act">${e && !ent ? `<a href="#${s}/e/${e.id}">اقرأ الشرح${I.chev}</a>` : '<span></span>'}</div></figure>`; };
  const more = () => {
    const box = $('fdVs'), nx = list.slice(shown, shown + 40); shown += nx.length;
    box.insertAdjacentHTML('beforeend', nx.map(one).join(''));
    if (typeof SHARE !== 'undefined') box.querySelectorAll('.kh-v-act:not(.sh)').forEach(a => { a.classList.add('sh'); const [vs, va] = a.closest('.kh-v').dataset.k.split(':');
      a.appendChild(SHARE.button(() => ({ k: 'verse', label: K.SEC[s].t, at: { s: +vs, a: va, q: '' }, num: +vs, link: `${s}/j`, id: 'fd' + vs + '-' + va }))); });
    $('fdMore').hidden = shown >= list.length;
  };
  const apply = () => {
    const w = fold(f.q.trim());
    list = base.filter(v => (!f.sides.length || f.sides.includes(v.g)) && (!f.tag || v.tg === f.tag) && (!f.dar || v.r.includes(f.dar)) &&
      (!w || fold(v.t.join(' ') + ' ' + v.tg + ' ' + v.d + ' ' + v.w + ' ' + v.m + ' ' + v.f + ' ' + all.names[v.s - 1]).includes(w)));
    shown = 0; $('fdVs').innerHTML = list.length ? '' : '<div class="x-empty"><p>ما فيه مواضع بهالاختيار. جرّب غيره.</p></div>';
    $('fdCount').textContent = `${AR(list.length)} موضع`;
    more();
    if (!still()) [...$('fdVs').children].slice(0, 10).forEach((c, k) => c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: k * 25, fill: 'backwards' }));
  };
  K.root().querySelectorAll('.kh-tags button').forEach(b => b.onclick = () => { f.sides = b.dataset.side ? [b.dataset.side] : []; f.tag = ''; K.root().querySelectorAll('.kh-tags button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); tools(); apply(); });
  K.root().querySelectorAll('.fd-dar button').forEach(b => b.onclick = () => { f.dar = b.dataset.dar; K.root().querySelectorAll('.fd-dar button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  let qt = 0; $('fdQ').oninput = ev => { clearTimeout(qt); qt = setTimeout(() => { f.q = ev.target.value; apply(); }, 180); };
  $('fdMore').onclick = more;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && shown < list.length) more(); }, { rootMargin: '600px' }).observe($('fdMore'));
  tools(); apply();
}

// ---------- how we counted ----------
async function methodScreen(s, d) {
  const S = d.stats, Wd = d.words || { root: {} }, R = d.roots || {}; if (!S) return K.notFound(s);
  let skip = []; try { skip = (await jard()).skip || []; } catch (e) {}
  if (decodeURIComponent(location.hash.slice(1)) !== `${s}/m`) return;
  const bar = (n, of) => `<span class="kh-mbar"><i style="width:${(100 * n / of).toFixed(1)}%"></i></span>`;
  const NAME = { 'فضل': '«الفضل» وما تصرّف منه', 'نعم': '«النعمة» و«أنعم»', 'ضعف': '«يضاعف» و«أضعاف»', 'منن': '«منّ» و«ممنون»', 'عطو': '«أعطى» و«عطاء»' };
  const roots = Object.entries(Wd.root).sort((a, b) => b[1] - a[1]), top = roots.length ? roots[0][1] : 1;
  const sides = Object.entries(d.sides || {}).filter(([k]) => S.side[k]).sort((a, b) => S.side[b[0]] - S.side[a[0]]);
  K.root().innerHTML = `<div class="kh-m"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.ruler}طريقتنا في العدّ</span><h1 class="x-h1">كيف جمعنا مواضع الفضل؟</h1>
    <p class="x-sub">بدأنا من كل كلمة في المصحف من خمسة جذور: ف ض ل، ون ع م، وض ع ف، وم ن ن، وع ط و. وبعدين قرينا المصحف كله آية آية، لأن الفضل كثير يجي بغير هالكلمات: «بغير حساب»، و«عشر أمثالها»، و«ولدينا مزيد»، و«وإن تعدوا نعمة الله لا تحصوها».</p>
    <div class="kh-mbig"><span><b>${AR(S.n)}</b>موضع</span><span><b>${AR(S.v)}</b>آية</span><span><b>${AR(S.surahs)}</b>سورة</span></div>
    <h2 class="x-h2">كلمات الجذور الخمسة</h2>
    <div class="kh-mlist">${roots.map(([r, n]) => `<div><b>${esc(NAME[r] || R[r] || r)}</b>${bar(n, top)}<span class="kh-mn">${AR(n)}</span></div>`).join('')}</div>
    <p class="kh-mp">${AR(Wd.all)} كلمة في ${AR(Wd.verses)} آية. ${AR(S.lafz)} موضع من المواضع فيه وحدة من هالكلمات، والباقي جا فيه الفضل بغير لفظه.</p>
    <h2 class="x-h2">وحدة العدّ: «الموضع»</h2>
    <p class="kh-mp">الموضع آية، أو آيات متصلة (خمس بالأكثر) فيها عطاء واحد من الله. والآية الوحدة ما تنحسب في موضعين. ومع كل موضع كتبنا: مين اللي يناله، ووش العمل المذكور معه (إذا فيه عمل)، ووش العطاء، وهل هو في الدنيا ولا الآخرة.</p>
    <div class="kh-mlist">${sides.map(([k, t]) => `<div><b>${esc(t)}</b>${bar(S.side[k], S.n)}<span class="kh-mn">${AR(S.side[k])}</span></div>`).join('')}</div>
    <div class="kh-mbig"><span><b>${AR(S.dar.d)}</b>في الدنيا</span><span><b>${AR(S.dar.a)}</b>في الآخرة</span><span><b>${AR(S.dar.da)}</b>في الاثنين</span></div>
    ${skip.length ? `<h2 class="x-h2">ووش ما حسبناه؟</h2><p class="kh-mp">بعض الكلمات من نفس الجذور معناها ثاني: «يضاعف لها العذاب»، و«خلقكم من ضعف»، والنعمة اللي بين الناس، و«يتفضل عليكم» بمعنى يترفع. هذي ما دخلت، وهنا كل وحدة وليش.</p>
    <details class="x-more kh-mskip"><summary>الآيات اللي ما دخلت (${AR(skip.length)})</summary>${skip.map(o => `<p><b>سورة ${d.names[o.s - 1]} · ${ayahLabel(String(o.a))}${o.w && o.w.length ? ` · «${esc(o.w.join('، '))}»` : ''}</b>${esc(o.d)}</p>`).join('')}</details>` : ''}
    <h2 class="x-h2">والأرقام اللي في الأفلام؟</h2>
    <p class="kh-mp">نقيس الشي الدنيوي اللي جا في الحديث فقط: الجبل، والتمرة، والأيام، والبحر. وزن جبل أحد حسبناه من خرائط الارتفاع الرقمية بافتراض إنه صخر جرانيت، فهو تقريب. أما الأجر نفسه فغيب، وما نعطيه وزن ولا رقم.</p>
    <p class="kh-mp">الحصر اجتهاد بمنهج واضح، وممكن غيرنا يقسم المواضع بطريقة ثانية. المهم إن كل موضع هنا تقدر تفتحه وتقرأ آياته وشرحه.</p>
    <a class="btn primary kh-mgo" href="#${s}/j">${ic.list}افتح كل المواضع</a>${draftNote}</div>`;
  window.scrollTo(0, 0);
}
return {};
})();
