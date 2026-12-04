// «خُلِقَ الإنسان» (scripts/insan.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI.
// A home with short films that play by themselves, the count of every verse on human nature, «خريطة طبعي» and the
// shelves. A trait entry opens with «موقف تعرفه» (a scene from today), then the verses and the story (why it is in
// us), and ends with the trait facing its virtue, «كيف تمسكها», «وإذا شفتها في غيرك», «سؤال لك» and «مرآتي»: three
// moments the reader can mark («متى تحسها فيك؟»), kept in this device only, never scored. #insan/f/<film> plays a film,
// #insan/j[/<trait>] is the inventory, #insan/m is «خريطة طبعي». A shared entry always carries its cure, so it never
// goes out as «شوف وش يقول القرآن عنك». Motion is gentle and stops under prefers-reduced-motion.
const INSAN_UI = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, fold, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  scene: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 15l5-4 4 3 3-2 5 4"/></svg>',
  hold: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V6.5a1.5 1.5 0 0 1 3 0V11M10 10V5a1.5 1.5 0 0 1 3 0v5M13 10V6a1.5 1.5 0 0 1 3 0v6M16 9.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4.5 14a1.5 1.5 0 0 1 2.4-1.8L8 13.5"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>',
  ask: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.8v.2"/></svg>',
  mirror: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="10" rx="6" ry="7"/><path d="M12 17v4M8.5 21h7M9.5 7.5a3 3 0 0 1 2.5-1.5"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5"/></svg>',
};
const passage = v => { const [f] = v.a.split('-').map(Number); return v.t.map((t, i) => `${esc(t)} <span class="anum" aria-label="آية ${AR(f + i)}">${AR(f + i)}</span>`).join(' '); };
const KH = { tab: 12, yakbur: 28, mukadhdhib: 350, ilaj: 160, wajh: 205 };

// ---------- «مرآتي»: kept in this device only ----------
const MKEY = 'qisas-insan-mir';
const mir = () => { try { return JSON.parse(localStorage.getItem(MKEY) || '{}'); } catch (e) { return {}; } };
const setMir = o => { try { localStorage.setItem(MKEY, JSON.stringify(o)); } catch (e) {} };

// ---------- the pictures of the films ----------
// Each builder returns SVG (viewBox 1000 x 625) whose layers are <g data-l="name" class="fl a-…">: a scene turns on the
// layers it names. a-fade fades in, a-cells shows its children one after another (each child carries --d), a-slide
// moves the layer by --dx. All motion is CSS. No faces and no people: cars are shapes, the honk is sound waves.
const W = 1000, H = 625, ROAD = 430;
const L = (name, a, inner, x = '') => `<g data-l="${name}" class="fl a-${a}"${x}>${inner}</g>`;
const cells = (list, total) => list.map((c, i) => c.replace(/^<(\w+)/, `<$1 style="--d:${(i * total / list.length).toFixed(3)}s"`)).join('');
const car = (x, c) => `<g transform="translate(${x} ${ROAD - 62})"><path d="M8 40 Q14 14 44 12 L104 12 Q132 14 142 40 L150 42 Q156 44 156 52 L156 60 L0 60 L0 50 Q0 42 8 40 Z" class="in-car ${c}"/><path d="M38 38 L50 20 L74 20 L74 38 Z M82 38 L82 20 L102 20 L118 38 Z" class="in-glass"/><circle cx="36" cy="62" r="13" class="in-wheel"/><circle cx="120" cy="62" r="13" class="in-wheel"/></g>`;
const queue = () => [car(230, 'c1'), car(400, 'c2'), car(570, 'c3'), car(740, 'c4')].join('');
const ART = {
  ajul: () => `<rect x="0" y="0" width="${W}" height="${ROAD - 20}" class="in-sky"/>
    <rect x="0" y="${ROAD}" width="${W}" height="${H - ROAD}" class="in-road"/>${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 140 + 20}" y="${ROAD + 88}" width="80" height="8" rx="4" class="in-lane"/>`).join('')}
    <rect x="0" y="${ROAD - 6}" width="${W}" height="8" class="in-curb"/>
    <rect x="120" y="150" width="12" height="${ROAD - 150}" class="in-pole"/>
    <rect x="94" y="56" width="64" height="150" rx="14" class="in-box"/>
    <circle cx="126" cy="92" r="20" class="in-lamp"/><circle cx="126" cy="168" r="20" class="in-lamp"/>
    ${L('red', 'fade', '<circle cx="126" cy="92" r="20" class="in-red"/><circle cx="126" cy="92" r="46" class="in-halo red"/>')}
    ${L('green', 'fade', '<circle cx="126" cy="168" r="20" class="in-green"/><circle cx="126" cy="168" r="46" class="in-halo green"/>')}
    ${L('cars', 'fade', queue())}
    ${L('carsgo', 'slide', queue(), ' style="--dx:-150px"')}
    ${L('honk', 'fade', `<g class="in-honk">${[0, 1, 2].map(i => `<path d="M${906 + i * 22} ${ROAD - 110 - i * 22} q${30 + i * 16} ${45 + i * 22} 0 ${90 + i * 44}" class="in-wave" style="--w:${i}"/>`).join('')}</g>`)}
    ${L('dim', 'fade', `<rect x="0" y="0" width="${W}" height="${H}" class="in-dim"/>`)}
    ${L('ayah', 'cells', cells([['خُلِقَ', 865], ['الْإِنْسَانُ', 630], ['مِنْ', 445], ['عَجَلٍ', 290, ' hot']].map(([w, x, c = '']) => `<text x="${x}" y="300" class="in-ayah${c}">${w}</text>`), 2.4))}
    ${L('hot', 'fade', '<path d="M215 330 Q290 354 365 330" class="in-under"/>')}
    ${L('breath', 'fade', '<circle cx="500" cy="250" r="120" class="in-breath"/><circle cx="500" cy="250" r="70" class="in-breath b2"/>')}
    ${L('count', 'cells', cells(['١', '٢', '٣'].map((n, i) => `<text x="${700 - i * 120}" y="140" class="in-count">${n}</text>`), 3))}`,
};

// ---------- the film player ----------
const film = { timer: 0, at: 0, paused: false };
function stop() { clearTimeout(film.timer); film.timer = 0; }
function filmScreen(s, d, id) {
  const F = (d.films || []).find(f => f.id === id); if (!F) return K.notFound(s);
  const reduce = still(), N = F.s.length;
  K.root().innerHTML = `<div class="in-film"><div class="x-top"><a class="round" href="#${s}" aria-label="سكّر">${ic.x}</a><span class="in-film-t">${esc(F.t)}</span><span></span></div>
    <div class="in-stage" id="inStage" role="button" tabindex="0" aria-label="إيقاف أو تشغيل">
      <svg class="in-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${ART[F.id] ? ART[F.id]() : ''}</svg>
      <p class="in-big" id="inBig" aria-hidden="true"></p>
      <div class="in-cap" id="inCap" aria-live="polite"></div>
      <div class="in-end" id="inEnd"></div>
      <span class="in-pause" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></span>
    </div>
    <div class="in-bar" aria-hidden="true">${F.s.map(() => '<i></i>').join('')}<i></i></div>
    ${reduce ? '<p class="in-hint">الحركة متوقفة في جهازك: اضغط على الصورة عشان تنتقل للمشهد اللي بعده.</p>' : '<p class="in-hint">اضغط على الصورة لو تبي توقفه شوي.</p>'}
    ${F.e && d.byId[F.e] ? `<a class="md-all" href="#${s}/e/${F.e}">${ic.list}اقرأ القصة كاملة: ${esc(d.byId[F.e].t)}${I.chev}</a>` : ''}${draftNote}</div>`;
  window.scrollTo(0, 0);
  const st0 = $('inStage'), layers = [...st0.querySelectorAll('[data-l]')], bars = [...document.querySelectorAll('.in-bar i')];
  const gone = () => !st0.isConnected;
  const cap = t => esc(t).replace(/﴿([^﴾]+)﴾/g, '<span class="in-q">﴿$1﴾</span>');
  function scene() {
    if (gone()) return stop();
    bars.forEach((b, i) => b.classList.toggle('on', i <= film.at));
    if (film.at >= N) return finish();
    const c = F.s[film.at], on = new Set(c.on || []);
    layers.forEach(l => l.classList.toggle('on', on.has(l.dataset.l)));
    const cp = $('inCap'), big = $('inBig');
    cp.classList.remove('in'); big.classList.remove('in'); st0.classList.remove('done');
    setTimeout(() => {
      if (gone()) return;
      cp.innerHTML = `<p>${cap(c.c)}</p>${c.sub ? `<small>${cap(c.sub)}</small>` : ''}`; cp.classList.add('in');
      big.textContent = c.big || ''; if (c.big) big.classList.add('in');
    }, reduce ? 0 : 380);
    next(c.d * 1000);
  }
  function finish() {
    stop(); layers.forEach(l => l.classList.remove('on')); $('inCap').classList.remove('in'); $('inBig').classList.remove('in');
    st0.classList.add('done');
    const where = F.end.v.map(v => { const [a, b] = v.n.split(':'); return `${d.names[a - 1]} ${AR(b)}`; }).join(' · ');
    $('inEnd').innerHTML = `<div>${F.end.v.map(v => `<p class="in-v">﴿${esc(v.q)}﴾</p>`).join('')}<small>${esc(where)}</small>
      <p class="in-say">${esc(F.end.say)}</p><div class="in-acts"><button class="btn primary" id="inAgain" type="button">شغّله مرة ثانية</button>${share ? '<button class="btn ghost" id="inShare" type="button">شارك</button>' : ''}</div></div>`;
    $('inAgain').onclick = ev => { ev.stopPropagation(); film.at = 0; film.paused = false; st0.classList.remove('paused'); scene(); };
    if ($('inShare')) $('inShare').onclick = ev => { ev.stopPropagation(); share(); };
    $('inEnd').onclick = ev => ev.stopPropagation();
  }
  const share = typeof SHARE !== 'undefined' ? () => { const v = F.end.v[0], [vs, va] = v.n.split(':'); SHARE.open({ k: 'note', label: K.SEC[s].t, title: F.t, text: `${F.s.map(x => x.c).join('، ')}.\n\n${F.end.say}`, at: { s: +vs, a: va, q: v.q }, num: +vs, link: `${s}/f/${F.id}`, src: '', id: 'inf' + F.id }); } : null;
  function next(ms) { stop(); if (!film.paused && !reduce) film.timer = setTimeout(() => { film.at++; scene(); }, ms); }
  const tap = () => {
    if (film.at >= N) return;
    if (reduce) { film.at++; return scene(); }
    film.paused = !film.paused; st0.classList.toggle('paused', film.paused);
    if (film.paused) stop(); else next(1200);
  };
  st0.onclick = tap;
  st0.onkeydown = ev => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); tap(); } };
  film.at = 0; film.paused = false; scene();
}
addEventListener('hashchange', () => { if (!/^#insan\/f\//.test(location.hash)) stop(); });

// A still of a film: its picture with the layers of its fullest scene on.
const thumb = F => { if (!ART[F.id]) return ''; const on = new Set(F.s.reduce((a, c) => (c.on || []).length > a.length ? c.on : a, [])); return ART[F.id]().replace(/data-l="(\w+)" class="fl /g, (m, l) => on.has(l) ? `data-l="${l}" class="fl on ` : m); };
const fcard = (s, F, i) => `<a class="in-fcard" href="#${s}/f/${F.id}" style="--i:${i}"><span class="in-fcard-art"><svg class="in-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${thumb(F)}</svg><span class="in-fcard-go">${ic.play}</span></span>
  <span class="in-fcard-in"><small>${esc(F.k)}</small><b>${esc(F.t)}</b></span></a>`;

// ---------- home ----------
function shelf(s, d, k) {
  const list = d.items.filter(e => e.g === k); if (!list.length) return '';
  const g = d.group[k], M = mir();
  return `<section class="in-shelf" style="${hue(g.h)}"><h2 class="x-h2" id="xg-${k}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small></h2>
    <div class="in-cards${k === 'sifat' ? ' tr' : ''}">${list.map((e, i) => `<a class="in-card${isRead(s, e.id) ? ' read' : ''}${e.trait && (M[e.trait] || []).length ? ' mine' : ''}" href="#${s}/e/${e.id}" style="--i:${Math.min(i, 14)}">
      ${e.trait ? `<span class="in-card-tr"><b>${esc(d.traits[e.trait])}</b>${ic.swap}<span>${esc(e.dhidd)}</span></span>` : ''}<b>${prose(e.t)}</b><small>${esc(e.h)}</small>${e.film ? `<span class="in-card-f">${ic.play}فيه مشهد متحرك</span>` : ''}</a>`).join('')}</div></section>`;
}
UI.insan = {
  home(s, d) {
    const S = d.stats, films = d.films || [], M = mir(), marked = Object.keys(M).filter(k => (M[k] || []).length && d.traits[k]);
    const ks = S ? Object.keys(d.kinds).filter(k => S.k[k]) : [];
    return `${hero(s, d)}
      <p class="x-sub in-intro">تطنّب أول ما تخضر الإشارة؟ تقلق لين تنقلب الدنيا، وإذا جاك الخير تمسك يدك؟ هذي مو غرايب فيك. القرآن وصف الإنسان بصفات كثيرة: عجول، هلوع، كفور، قتور، أكثر شيء جدلا. مو عشان يحتقرك، عشان تعرف نفسك. وكل صفة جا بعدها «إلّا». هنا تشوف كل صفة: موقف تعرفه، وليش هي فيك، وكيف تمسكها، وكيف ترحم غيرك إذا شفتها فيه.</p>
      ${films.length ? `<h2 class="x-h2 in-films-h">${ic.play}مشاهد متحركة<small>تشتغل لحالها، أقل من دقيقة، واضغط عليها لو تبي توقفها</small></h2>
        <div class="in-films" role="list">${films.map((F, i) => fcard(s, F, i)).join('')}</div>` : ''}
      ${S ? `<div class="kh-count in-count-box"><div class="kh-count-top"><span class="kh-count-n" data-n="${S.n}">${AR(S.n)}</span><span class="kh-count-l">موضع في القرآن يكلمك عن طبع الإنسان<small>في ${AR(S.v)} آية: الطبع، ووين يكبر، والعلاج، والوجه الثاني لصورة الإنسان</small></span></div>
        <div class="kh-bar" role="img" aria-label="توزيع المواضع">${ks.map(k => `<a href="#${s}/j/k-${k}" style="--h:${KH[k]};flex:${S.k[k]}" title="${esc(d.kinds[k])}: ${AR(S.k[k])}"></a>`).join('')}</div>
        <div class="kh-legend">${ks.map(k => `<a href="#${s}/j/k-${k}" style="--h:${KH[k]}"><i></i>${esc(d.kinds[k])} <small>${AR(S.k[k])}</small></a>`).join('')}</div>
        <div class="kh-count-go"><a class="btn primary" href="#${s}/j">${ic.list}تصفّح كل المواضع</a></div></div>` : ''}
      <a class="in-mapl" href="#${s}/m"><span class="in-mapl-i">${ic.mirror}</span><span><b>خريطة طبعي</b><small>${marked.length ? `علّمت ${AR(marked.length)} صفة تحسها فيك، وقدام كل وحدة ضدها اللي تشتغل عليه` : 'في آخر كل صفة «مرآتي»: علّم متى تحسها فيك، وتنحفظ في جهازك بس'}</small></span>${I.chev}</a>
      ${searchBox()}<div id="xMain">${d.groups.map(([k]) => shelf(s, d, k)).join('')}${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const n = K.root().querySelector('.kh-count-n');
    if (n && !still()) { const to = +n.dataset.n, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1200); n.textContent = AR(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  },
  route(s, d, kind, id) {
    if (kind === 'f') { filmScreen(s, d, id); return true; }
    if (kind === 'j') { jardScreen(s, d, id || ''); return true; }
    if (kind === 'm') { mapScreen(s, d); return true; }
    return false;
  },
  head(s, d, e) {
    return e.trait ? `<div class="in-tr" role="group" aria-label="الصفة وضدها"><span class="in-tr-a"><small>الصفة</small>${esc(d.traits[e.trait])}</span><span class="in-tr-x" aria-hidden="true">${ic.swap}</span><span class="in-tr-b"><small>وضدها</small>${esc(e.dhidd)}</span></div>` : '';
  },
  mid(s, d, e) {
    return e.mawqif ? `<div class="in-mawqif"><span class="in-k">${ic.scene}موقف تعرفه</span><p>${prose(e.mawqif)}</p></div>` : '';
  },
  after(s, d, e) {
    const F = e.film && (d.films || []).find(f => f.id === e.film), rel = (e.rel || []).filter(r => K.SEC[r.x]);
    const nj = e.trait && d.stats && d.stats.tr[e.trait], M = mir()[e.trait] || [];
    return `${e.imsak ? `<div class="in-imsak"><span class="in-k">${ic.hold}كيف تمسكها</span><ol>${e.imsak.map((x, i) => `<li style="--n:${i}">${prose(x)}</li>`).join('')}</ol></div>` : ''}
      ${e.ghayrak ? `<div class="in-ghayrak"><span class="in-k">${ic.heart}وإذا شفتها في غيرك</span><p>${prose(e.ghayrak)}</p></div>` : ''}
      ${e.sual ? `<div class="in-sual"><span class="in-k">${ic.ask}سؤال لك</span><p>${prose(e.sual)}</p></div>` : ''}
      ${e.mir ? `<div class="in-mir" id="inMir"><span class="in-k">${ic.mirror}مرآتي: متى تحسها فيك؟</span><div class="in-mir-o" role="group">${e.mir.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${M.includes(i)}">${esc(x)}</button>`).join('')}</div>
        <p class="in-mir-n">اختيارك ينحفظ في جهازك بس، وما أحد يشوفه. <a href="#${s}/m">خريطة طبعي${I.chev}</a></p></div>` : ''}
      ${F ? `<a class="in-play" href="#${s}/f/${F.id}"><span class="in-play-art"><svg class="in-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${thumb(F)}</svg></span><span class="in-play-in"><small>شوف المشهد المتحرك</small><b>${esc(F.t)}</b></span><span class="in-play-go">${ic.play}</span></a>` : ''}
      ${rel.length ? `<div class="sh-rel in-rel"><span class="in-k">${ic.link}يكمّل الموضوع</span>${rel.map(r => `<a href="#${r.x}/e/${r.id}"><small>${esc(K.SEC[r.x].t)}</small><b>${prose(r.t)}</b>${I.chev}</a>`).join('')}</div>` : ''}
      ${nj ? `<a class="md-all" href="#${s}/j/${e.trait}">${ic.list}كل آيات «${esc(d.traits[e.trait])}» في القرآن (${AR(nj)})${I.chev}</a>` : ''}`;
  },
  wireEntry(s, d, e) {
    const box = $('inMir');
    if (box) box.querySelectorAll('button').forEach(b => b.onclick = () => {
      const all = mir(), cur = new Set(all[e.trait] || []), i = +b.dataset.i;
      cur.has(i) ? cur.delete(i) : cur.add(i);
      all[e.trait] = [...cur].sort(); if (!all[e.trait].length) delete all[e.trait]; setMir(all);
      b.setAttribute('aria-pressed', String(cur.has(i)));
      if (cur.has(i)) K.ctx().toast(`علّمناها في خريطة طبعك. ضدها: ${e.dhidd}`);
    });
    // A shared entry carries its cure: the virtue it faces and the first way to hold it, never the trait alone.
    const sh = $('xShare');
    if (sh && typeof SHARE !== 'undefined') sh.parentNode.addEventListener('click', ev => {
      if (!ev.target.closest('#xShare')) return;
      ev.stopPropagation(); ev.preventDefault();
      const v = e.v[0], cure = [e.dhidd ? `وضدها: ${e.dhidd}` : '', e.imsak ? `إلّا… ${e.imsak[0]}` : ''].filter(Boolean).join('\n');
      SHARE.open({ k: 'note', label: K.SEC[s].t, title: e.t, text: `${SHARE.excerpt(e.b, 220)}${cure ? '\n\n' + cure : ''}`, at: v ? { s: v.s, a: v.a, q: v.q } : null, num: v ? v.s : null, link: `${s}/e/${e.id}`, src: [...new Set(e.src.map(x => x.n))].join('، '), id: 'xinsan' + e.id });
    }, true);
  },
};

// ---------- «خريطة طبعي» ----------
function mapScreen(s, d) {
  const M = mir(), list = d.items.filter(e => e.trait && (M[e.trait] || []).length);
  K.root().innerHTML = `<div class="in-map"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.mirror}مرآتي</span><h1 class="x-h1">خريطة طبعي</h1>
    <p class="x-sub">الصفات اللي علّمت إنك تحسها فيك، وقدام كل وحدة ضدها اللي تشتغل عليه. ما فيها درجات ولا تصنيف، وما تطلع من جهازك. الهدف مو تحاسب نفسك، الهدف تعرف وين تبدأ.</p>
    ${list.length ? `<div class="in-map-l">${list.map((e, i) => `<a class="in-map-r" href="#${s}/e/${e.id}" style="--i:${i}"><span class="in-map-a">${esc(d.traits[e.trait])}<small>${M[e.trait].map(k => esc(e.mir[k] || '')).filter(Boolean).join('، ')}</small></span><span class="in-map-x" aria-hidden="true">${ic.swap}</span><span class="in-map-b">${esc(e.dhidd)}<small>${esc((e.imsak || [])[0] || '')}</small></span></a>`).join('')}</div>
      <button class="btn ghost small" type="button" id="inClear">امسح الخريطة</button>`
      : `<div class="x-empty"><p>ما علّمت شي للحين. افتح أي صفة، وفي آخرها «مرآتي»: اختر متى تحسها فيك.</p><a class="btn primary" href="#${s}">افتح الصفات</a></div>`}${draftNote}</div>`;
  window.scrollTo(0, 0);
  const c = $('inClear'); if (c) c.onclick = () => { setMir({}); mapScreen(s, d); K.ctx().toast('مسحناها من جهازك'); };
}

// ---------- the inventory ----------
let J = null;
async function jard() { return J ||= await fetch(`extra/insan-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { J = null; throw e; }); }
async function jardScreen(s, d, pick) {
  const hash = decodeURIComponent(location.hash.slice(1));
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let all; try { all = await jard(); } catch (e) { K.root().innerHTML = '<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>'; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== hash) return;
  const f = { k: pick.startsWith('k-') ? pick.slice(2) : '', tr: pick && !pick.startsWith('k-') ? pick : '', q: '' };
  const kinds = Object.keys(d.kinds).filter(k => all.items.some(v => v.k === k));
  const trs = Object.keys(d.traits).filter(t => all.items.some(v => v.tr === t));
  K.root().innerHTML = `<div class="kh-j in-j"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.list}كل المواضع</span><h1 class="x-h1">كل آية تكلمت عن طبع الإنسان، بترتيب المصحف</h1>
    <p class="x-sub">مع كل آية: الصفة، ونوعها، وسطر يشرحها من كلام المفسرين. «حال المكذّب» آيات عن المكذّب بالبعث والدين، مو وصف لك، نذكرها عشان تعرف وين يوصل الطبع لو تُرك.</p>
    <div class="kh-tags" role="group" aria-label="النوع"><button type="button" data-k="" aria-pressed="${!f.k}">الكل <small>${AR(all.items.length)}</small></button>${kinds.map(k => `<button type="button" data-k="${k}" aria-pressed="${f.k === k}" style="--h:${KH[k]}"><i></i>${esc(d.kinds[k])} <small>${AR(all.items.filter(v => v.k === k).length)}</small></button>`).join('')}</div>
    <div class="kh-chips in-trs" role="group" aria-label="الصفة"><button type="button" data-tr="" aria-pressed="${!f.tr}">كل الصفات</button>${trs.map(t => `<button type="button" data-tr="${t}" aria-pressed="${f.tr === t}">${esc(d.traits[t])}</button>`).join('')}</div>
    <label class="x-search">${I.search}<input id="inQ" type="search" placeholder="دوّر: المال، الشكر، الدعاء..." autocomplete="off" enterkeyhint="search"></label>
    <p class="kh-countline" id="inCount" aria-live="polite"></p>
    <div class="kh-vs" id="inVs"></div><button class="btn ghost kh-more" id="inMore" type="button" hidden>اعرض أكثر</button>${draftNote}</div>`;
  window.scrollTo(0, 0);
  let list = [], shown = 0;
  const one = v => { const e = v.e && d.byId[v.e];
    return `<figure class="kh-v in-v-row" style="--h:${KH[v.k]}"><span class="kh-v-tag"><i></i>${esc(d.kinds[v.k])}<em>${esc(d.traits[v.tr] || '')}</em></span>
      <blockquote>${passage(v)}</blockquote><figcaption>سورة ${all.names[v.s - 1]} · ${ayahLabel(v.a)} · <span class="in-who">${esc(v.w)}</span></figcaption>
      <p class="kh-v-d">${prose(v.d)}</p><details class="in-src"><summary>${I.book}${esc(v.src.n)}</summary><p>«${esc(v.src.q)}»</p></details>
      <div class="kh-v-act">${e ? `<a href="#${s}/e/${e.id}">اقرأ عن هالصفة${I.chev}</a>` : '<span></span>'}</div></figure>`; };
  const more = () => { const box = $('inVs'), nx = list.slice(shown, shown + 40); shown += nx.length; box.insertAdjacentHTML('beforeend', nx.map(one).join('')); $('inMore').hidden = shown >= list.length; };
  const apply = () => {
    const w = fold(f.q.trim());
    list = all.items.filter(v => (!f.k || v.k === f.k) && (!f.tr || v.tr === f.tr) && (!w || fold(v.t.join(' ') + ' ' + v.d + ' ' + all.names[v.s - 1]).includes(w)));
    $('inCount').textContent = `${AR(list.length)} موضع`;
    $('inVs').innerHTML = list.length ? '' : '<div class="x-empty"><p>ما فيه شي بهالاختيار. جرّب غيره.</p></div>'; shown = 0; if (list.length) more(); else $('inMore').hidden = true;
  };
  K.root().querySelectorAll('.kh-tags button').forEach(b => b.onclick = () => { f.k = b.dataset.k; K.root().querySelectorAll('.kh-tags button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  K.root().querySelectorAll('.in-trs button').forEach(b => b.onclick = () => { f.tr = b.dataset.tr; K.root().querySelectorAll('.in-trs button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  $('inMore').onclick = more;
  let qt = 0; $('inQ').oninput = ev => { clearTimeout(qt); qt = setTimeout(() => { f.q = ev.target.value; apply(); }, 180); };
  apply();
}
return { ART };
})();
