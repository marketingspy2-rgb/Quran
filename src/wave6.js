// The sixth wave (scripts/wave6.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI:
// الوعود الربانية. A home with the count (every «موضع وعد» in the Quran, by what is promised), a sealed promise of the
// day, «وش تحتاج الحين؟» chips and the explained promises on four shelves. Each promise opens as a pact: your side
// (the condition) and Allah's side (the promise) under a seal you break; then the story, and small things to try today.
// #wuud/j[/<side>] is the whole inventory (filter by side, this life or the next, the word وعد itself, or a word),
// #wuud/x/<id> the passages of one explained promise, #wuud/m how we counted (and every word of the root و ع د).
// Motion is gentle and stops under prefers-reduced-motion. What the reader ticks stays on this device.
const WAVE6 = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, fold, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead, st, save } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  seal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path d="M12 7.8l1.3 2.7 3 .4-2.2 2 .6 2.9L12 14.4l-2.7 1.4.6-2.9-2.2-2 3-.4z"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  you: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
  gift: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16M12 9c-1.5-3-5-3.5-5-1.2C7 9 9.5 9 12 9zm0 0c1.5-3 5-3.5 5-1.2C17 9 14.5 9 12 9z"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.5L16.5 4 20 7.5 7.5 20z"/><path d="M8 12.5l1.5 1.5M10.5 10l1.5 1.5M13 7.5l1.5 1.5"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};
const NEEDS = [ // «وش تحتاج الحين؟»: a feeling, and the side whose promises speak to it
  ['ضاقت عليّ', 'faraj'], ['أبي رزق وبركة', 'rizq'], ['أذنبت وأبي أرجع', 'maghfira'], ['محتار وش الصح', 'hidaya'],
  ['قلبي مو مرتاح', 'qalb'], ['أحس إني لحالي', 'hifz'], ['دعيت وأنتظر', 'ijaba'], ['تعبت وما أحد شاف', 'ajr'],
  ['خايف من الآخرة', 'najat'], ['أشتاق للجنة', 'jannah'], ['أبي الله يحبني', 'hubb'], ['الحق مغلوب', 'nasr'],
];
const pactLine = e => `${e.shart ? esc(e.shart) : 'من فضله، بلا شرط'}<i aria-hidden="true">←</i>${esc(e.wad)}`;
const ticks = () => (st.wd ||= {}); // entry id -> [true, false, ...] for its «جرّبها اليوم» list

// A passage of the inventory: its verses joined into one text with ayah numbers (as the stories show them).
const passage = v => { const [f] = v.a.split('-').map(Number); return v.t.map((t, i) => `${esc(t)} <span class="anum" aria-label="آية ${AR(f + i)}">${AR(f + i)}</span>`).join(' '); };

function pcard(s, d, e, i) {
  const g = d.group[e.g], n = d.je && d.je[e.id];
  return `<a class="wd-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)};--i:${Math.min(i, 14)}">
    <span class="wd-card-seal" aria-hidden="true">${ic.seal}</span>
    <b>${esc(e.t)}</b>${e.g === 'fahm' ? `<small>${esc(e.h)}</small>` : `<span class="wd-card-pact">${pactLine(e)}</span>`}
    ${n ? `<span class="wd-card-n">${ic.list}${AR(n)} موضع في القرآن</span>` : ''}</a>`;
}

UI.wuud = {
  home(s, d) {
    const S = d.stats || { n: 0, v: 0, side: {} }, sides = d.groups.filter(([k]) => k !== 'fahm' && S.side[k]);
    const pool = d.items.filter(e => e.g !== 'fahm'), day = pool.length ? pool[Math.floor(Date.now() / 864e5) % pool.length] : null;
    const read = d.items.filter(e => isRead(s, e.id)).length;
    const fahm = d.items.filter(e => e.g === 'fahm');
    let i = 0;
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(pool.length)} وعد مشروح`}</span>`)}
      <p class="x-sub wd-intro">الله وعد في القرآن وعود كثيرة: لمن يتقيه، ولمن يصبر، ولمن يتوب، ولمن يدعوه. هنا جمعناها كلها من المصحف، آية آية، وشرحنا كل وعد: وش شرطه، ووش الموعود بالضبط، وكيف تعيش به في يومك.</p>
      ${S.n ? `<div class="wd-count"><div class="wd-count-top"><span class="wd-count-n" data-n="${S.n}">${AR(S.n)}</span><span class="wd-count-l">موضع وعد في القرآن<small>في ${AR(S.v)} آية، من ${AR(S.surahs)} سورة. منها ${AR(S.lafz)} جات بلفظ الوعد نفسه</small></span></div>
        <div class="wd-bar" role="img" aria-label="توزيع الوعود على أنواعها">${sides.map(([k, t, h]) => `<a href="#${s}/j/${k}" style="--h:${h};flex:${S.side[k]}" title="${esc(t)}: ${AR(S.side[k])}"></a>`).join('')}</div>
        <div class="wd-legend">${sides.map(([k, t, h]) => `<a href="#${s}/j/${k}" style="--h:${h}"><i></i>${esc(t)} <small>${AR(S.side[k])}</small></a>`).join('')}</div>
        <div class="wd-count-go"><a class="btn primary" href="#${s}/j">${ic.list}تصفّح كل المواضع</a><a class="btn ghost" href="#${s}/m">${ic.ruler}كيف عددناها؟</a></div></div>` : ''}
      ${day ? `<div class="wd-env" id="wdEnv" style="${hue(d.group[day.g].h)}"><button class="wd-env-seal" id="wdSeal" type="button" aria-expanded="false" aria-controls="wdEnvIn"><span class="wd-env-flap" aria-hidden="true"></span><span class="wd-env-stamp" aria-hidden="true">${ic.seal}</span><span class="wd-env-k">وعد اليوم</span><span class="wd-env-hint">اضغط وافتحه</span></button>
        <div class="wd-env-in" id="wdEnvIn" hidden>${day.v[0] ? `<blockquote>${esc(day.v[0].q)}</blockquote><small>سورة ${d.names[day.v[0].s - 1]} · ${ayahLabel(day.v[0].a)}</small>` : ''}<p class="wd-env-pact">${pactLine(day)}</p><a class="wd-env-go" href="#${s}/e/${day.id}">${esc(day.t)}${I.chev}</a></div></div>` : ''}
      <h2 class="x-h2">${esc(K.SEC[s].ask)}</h2><div class="x-chips wd-needs">${NEEDS.filter(([, k]) => d.items.some(e => e.g === k)).map(([t, k]) => `<a class="x-chip" href="#${s}" data-g="${k}" style="${hue(d.group[k].h)}"><b>${esc(t)}</b></a>`).join('')}</div>
      ${searchBox()}<div id="xMain">
      ${fahm.length ? `<h2 class="x-h2 wd-shelf" id="xg-fahm">${esc(d.group.fahm.t)}<small>${esc(d.group.fahm.line)}</small></h2><div class="wd-cards">${fahm.map(e => pcard(s, d, e, i++)).join('')}</div>` : ''}
      ${(d.shelves || []).map(([t, line, ks]) => `<h2 class="x-h2 wd-shelf">${esc(t)}<small>${esc(line)}</small></h2>${ks.map(k => `<h3 class="wd-side" id="xg-${k}" style="${hue(d.group[k].h)}"><i aria-hidden="true"></i>${esc(d.group[k].t)}<small>${esc(d.group[k].line)}</small>${S.side && S.side[k] ? `<a href="#${s}/j/${k}">${AR(S.side[k])} موضع${I.chev}</a>` : ''}</h3>
        <div class="wd-cards">${d.items.filter(e => e.g === k).map(e => pcard(s, d, e, i++)).join('')}</div>`).join('')}`).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const n = K.root().querySelector('.wd-count-n');
    if (n && !still()) { const to = +n.dataset.n, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1200); n.textContent = AR(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    const seal = $('wdSeal');
    if (seal) seal.onclick = () => { const box = $('wdEnv'), open = !box.classList.contains('open'); box.classList.toggle('open', open); seal.setAttribute('aria-expanded', String(open)); $('wdEnvIn').hidden = !open;
      if (open && !still()) $('wdEnvIn').animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' }); };
  },
  route(s, d, kind, id) {
    if (kind === 'j') { jardScreen(s, d, { side: id || '' }); return true; }
    if (kind === 'x') { jardScreen(s, d, { e: id }); return true; }
    if (kind === 'm') { methodScreen(s, d); return true; }
    return false;
  },
  head(s, d, e) {
    UI.wuud.wasRead = isRead(s, e.id);
    if (e.g === 'fahm') return '';
    return `<div class="wd-pact" id="wdPact"><div class="wd-pact-side you"><span>${ic.you}عليك</span><b>${e.shart ? esc(e.shart) : 'ما فيه شرط: هذا من فضل الله'}</b></div>
      <button class="wd-pact-seal" id="wdPactSeal" type="button" aria-label="افتح الوعد">${ic.seal}<small>افتح الوعد</small></button>
      <div class="wd-pact-side him" id="wdPactHim"><span>${ic.gift}وعد الله</span><b>${esc(e.wad)}</b></div>
      <p class="wd-pact-who"><small>لمين الوعد؟</small> ${esc(e.who)}</p></div>`;
  },
  after(s, d, e) {
    const n = d.je && d.je[e.id], done = ticks()[e.id] || [];
    return `${e.amal && e.amal.length ? `<div class="wd-amal"><span class="wd-amal-k">${ic.check}جرّبها اليوم</span><p class="wd-amal-sub">الوعد على الله، والشرط علينا. هذي خطوات صغيرة تبدأ فيها:</p>
      <ul>${e.amal.map((a, k) => `<li><label><input type="checkbox" data-k="${k}"${done[k] ? ' checked' : ''}><span>${prose(a)}</span></label></li>`).join('')}</ul></div>` : ''}
      ${n ? `<a class="md-all" href="#${s}/x/${e.id}">${ic.list}كل مواضع هالوعد في القرآن (${AR(n)})${I.chev}</a>` : ''}
      ${e.g === 'fahm' && d.stats && d.stats.n ? `<a class="md-all" href="#${s}/m">${ic.ruler}كيف عددنا الوعود؟${I.chev}</a>` : ''}`;
  },
  wireEntry(s, d, e) {
    const pact = $('wdPact');
    if (pact) {
      const open = anim => { pact.classList.add('open'); $('wdPactSeal').setAttribute('aria-expanded', 'true');
        if (anim && !still()) $('wdPactHim').animate([{ opacity: 0, transform: 'scale(.94) rotate(-1.5deg)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
      $('wdPactSeal').onclick = () => open(true);
      if (UI.wuud.wasRead) open(false);
    }
    K.root().querySelectorAll('.wd-amal input').forEach(b => b.onchange = () => {
      const t = ticks(), list = t[e.id] || (t[e.id] = []); list[+b.dataset.k] = b.checked;
      if (!list.some(Boolean)) delete t[e.id]; save();
      const all = e.amal.every((_, k) => list[k]);
      if (b.checked && all) { K.ctx().toast('خطوة حلوة. والوعد على الله، والله ما يخلف الميعاد'); if (!still()) K.root().querySelector('.wd-amal').animate([{ boxShadow: '0 0 0 0 var(--x-mid)' }, { boxShadow: '0 0 0 10px transparent' }], { duration: 700 }); }
    });
  },
};

// ---------- the inventory ----------
let J = null;
async function jard() { return J ||= await fetch(`extra/wuud-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { J = null; throw e; }); }
const DARS = [['', 'الكل'], ['d', 'في الدنيا'], ['a', 'في الآخرة']];
async function jardScreen(s, d, o) {
  const hash = decodeURIComponent(location.hash.slice(1));
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let all; try { all = await jard(); } catch (e) { K.root().innerHTML = `<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>`; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== hash) return;
  const ent = o.e ? d.byId[o.e] : null; if (o.e && !ent) return K.notFound(s);
  const base = ent ? all.items.filter(v => v.e === ent.id) : all.items;
  const f = { side: o.side && d.group[o.side] ? o.side : '', dar: '', lafz: false, q: '' };
  const sides = d.groups.filter(([k]) => base.some(v => v.g === k));
  const g = f.side ? d.group[f.side] : ent ? d.group[ent.g] : { h: K.SEC[s].hue };
  K.root().innerHTML = `<div class="wd-j" style="${hue(g.h)}"><div class="x-top"><a class="round" href="${ent ? `#${s}/e/${ent.id}` : '#' + s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.list}${ent ? 'مواضع هالوعد' : 'كل الوعود في القرآن'}</span><h1 class="x-h1">${ent ? esc(ent.t) : 'كل مواضع الوعد، بترتيب المصحف'}</h1>
    <p class="x-sub">${ent ? 'كل آية في القرآن جا فيها هالوعد، بترتيب المصحف، ومع كل موضع سطر يشرحه.' : 'كل موضع في المصحف وعد الله فيه بخير، ومعه: لمين الوعد، ووش الشرط، ووش الموعود. اختر نوع، أو دوّر بكلمة.'}</p>
    ${sides.length > 1 ? `<div class="wd-tags" role="group" aria-label="وش الموعود"><button type="button" data-side="" aria-pressed="${!f.side}">الكل <small>${AR(base.length)}</small></button>${sides.map(([k, t, h]) => `<button type="button" data-side="${k}" aria-pressed="${f.side === k}" style="--h:${h}"><i></i>${esc(t)} <small>${AR(base.filter(v => v.g === k).length)}</small></button>`).join('')}</div>` : ''}
    <div class="wd-filters"><div class="wd-seg" role="group" aria-label="متى">${DARS.map(([k, t]) => `<button type="button" data-dar="${k}" aria-pressed="${f.dar === k}">${t}</button>`).join('')}</div>
      <label class="wd-switch"><input type="checkbox" id="wdLafz"><span>بلفظ «وعد» بس</span></label></div>
    <label class="x-search">${I.search}<input id="wdQ" type="search" placeholder="دوّر: الصبر، الرزق، المتقين..." autocomplete="off" enterkeyhint="search"></label>
    <p class="wd-countline" id="wdCount" aria-live="polite"></p>
    <div class="wd-vs" id="wdVs"></div><button class="btn ghost wd-more" id="wdMore" type="button" hidden>اعرض أكثر</button>
    ${draftNote}</div>`;
  window.scrollTo(0, 0);
  let list = [], shown = 0;
  const one = v => { const gg = d.group[v.g], e = v.e && d.byId[v.e];
    return `<figure class="wd-v" style="--h:${gg.h}" data-k="${v.s}:${v.a}"><span class="wd-v-tag"><i></i>${esc(gg.t)}${v.l ? '<em>بلفظ الوعد</em>' : ''}</span>
      <blockquote>${passage(v)}</blockquote><figcaption>سورة ${all.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption>
      <p class="wd-v-pact"><small>${esc(v.w)}</small>${v.sh ? esc(v.sh) : 'من فضله'}<i aria-hidden="true">←</i><b>${esc(v.wd)}</b></p>
      <p class="wd-v-d">${prose(v.d)}</p><div class="wd-v-act">${e && !ent ? `<a href="#${s}/e/${e.id}">اقرأ شرح الوعد${I.chev}</a>` : '<span></span>'}</div></figure>`; };
  const more = () => {
    const box = $('wdVs'), next = list.slice(shown, shown + 40); shown += next.length;
    box.insertAdjacentHTML('beforeend', next.map(one).join(''));
    if (typeof SHARE !== 'undefined') box.querySelectorAll('.wd-v-act:not(.sh)').forEach(a => { a.classList.add('sh'); const [vs, va] = a.closest('.wd-v').dataset.k.split(':');
      a.appendChild(SHARE.button(() => ({ k: 'verse', label: 'وعد من القرآن', at: { s: +vs, a: va, q: '' }, num: +vs, link: `${s}/j`, id: 'wd' + vs + '-' + va }))); });
    $('wdMore').hidden = shown >= list.length;
  };
  const apply = () => {
    const w = fold(f.q.trim());
    list = base.filter(v => (!f.side || v.g === f.side || (v.al || []).includes(f.side)) && (!f.dar || v.dr === f.dar || v.dr === 'da') && (!f.lafz || v.l) &&
      (!w || fold(v.t.join(' ') + ' ' + v.w + ' ' + v.sh + ' ' + v.wd + ' ' + v.d + ' ' + all.names[v.s - 1]).includes(w)));
    shown = 0; $('wdVs').innerHTML = list.length ? '' : '<div class="x-empty"><p>ما فيه مواضع بهالاختيار. جرّب غيره.</p></div>';
    $('wdCount').textContent = `${AR(list.length)} موضع`;
    more();
    if (!still()) [...$('wdVs').children].slice(0, 10).forEach((c, k) => c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: k * 25, fill: 'backwards' }));
  };
  K.root().querySelectorAll('.wd-tags button').forEach(b => b.onclick = () => { f.side = b.dataset.side; K.root().querySelectorAll('.wd-tags button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  K.root().querySelectorAll('.wd-seg button').forEach(b => b.onclick = () => { f.dar = b.dataset.dar; K.root().querySelectorAll('.wd-seg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  $('wdLafz').onchange = ev => { f.lafz = ev.target.checked; apply(); };
  let qt = 0; $('wdQ').oninput = ev => { clearTimeout(qt); qt = setTimeout(() => { f.q = ev.target.value; apply(); }, 180); };
  $('wdMore').onclick = more;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && shown < list.length) more(); }, { rootMargin: '600px' }).observe($('wdMore'));
  apply();
}

// ---------- how we counted ----------
const FORM = { wad: ['بلفظ الوعد', '«وعد الله الذين آمنوا...»'], shart: ['شرط وجزاء', '«لئن شكرتم لأزيدنكم»'], khabar: ['خبر مؤكد', '«لنهدينهم سبلنا»'], bushra: ['بشارة', '«وبشر المؤمنين»'] };
function methodScreen(s, d) {
  const S = d.stats, R = d.root; if (!S) return K.notFound(s);
  const bar = (n, of) => `<span class="wd-mbar"><i style="width:${(100 * n / of).toFixed(1)}%"></i></span>`;
  const forms = Object.entries(FORM).filter(([k]) => S.form[k]);
  const who = {}; if (R) for (const o of R.other) who[o.w] = (who[o.w] || 0) + 1;
  const whoList = Object.entries(who).sort((a, b) => b[1] - a[1]);
  K.root().innerHTML = `<div class="wd-m"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.ruler}طريقتنا في العدّ</span><h1 class="x-h1">كيف عددنا وعود الله؟</h1>
    <p class="x-sub">ما بحثنا عن كلمة «وعد» وبس. قرينا المصحف كله آية آية، وكل آية فيها خبر من الله بخير يعطيه عباده، أو صنف منهم، أو نبي من أنبيائه، حسبناها وعد. وكل ما شكّينا في آية رجعنا لكتب التفسير، وبعدها راجع الحصر كله مراجع ثاني مستقل.</p>
    <h2 class="x-h2">الوعد يجي بأربع صيغ</h2>
    <div class="wd-mlist">${forms.map(([k, [t, ex]]) => `<div><b>${t}</b><small>${esc(ex)}</small>${bar(S.form[k], S.n)}<span class="wd-mn">${AR(S.form[k])}</span></div>`).join('')}</div>
    <h2 class="x-h2">وحدة العدّ: «موضع الوعد»</h2>
    <p class="wd-mp">كل موضع آية، أو آيات متصلة (خمس بالأكثر) فيها وعد واحد مع وصفه. لو الآية فيها وعدين (مثل المغفرة والرزق) حسبناها موضع واحد، وذكرنا الوعد الثاني معه. والوعد اللي يتكرر بنفس اللفظ في سور مختلفة حسبناه في كل سورة، لأن كل موضع له سياقه.</p>
    <div class="wd-mbig"><span><b>${AR(S.n)}</b>موضع</span><span><b>${AR(S.v)}</b>آية</span><span><b>${AR(S.surahs)}</b>سورة</span></div>
    <div class="wd-mlist">${[['d', 'في الدنيا'], ['a', 'في الآخرة'], ['da', 'في الاثنين']].filter(([k]) => S.dar[k]).map(([k, t]) => `<div><b>${t}</b>${bar(S.dar[k], S.n)}<span class="wd-mn">${AR(S.dar[k])}</span></div>`).join('')}</div>
    <h2 class="x-h2">وش ما حسبناه؟</h2>
    <p class="wd-mp">الوعيد، يعني التهديد بالعذاب، ما دخل في العدّ. إلا الآيات اللي سمّت العذاب نفسه «وعد»، حطيناها في نوع لحاله عشان يكون حصر الكلمة كامل. وما حسبنا الخبر عن شي صار وانتهى («فأنجيناه»)، إلا إذا جا كقاعدة مستمرة («وكذلك ننجي المؤمنين»). ولا وعود غير الله: وعد الشيطان، ووعود الناس لبعض.</p>
    ${R ? `<h2 class="x-h2">وكلمة «وعد» نفسها؟</h2>
    <p class="wd-mp">جذر «و ع د» ومشتقاته (وعد، يعد، موعد، ميعاد، توعدون...) جا في القرآن ${AR(R.occ)} مرة في ${AR(R.verses)} آية. منها ${AR(R.inJ)} آية فيها وعد من الله دخلت في العدّ، والباقي (${AR(R.other.length)}) فيه وعد من غير الله أو معنى ثاني:</p>
    <div class="wd-mlist">${whoList.map(([w, n]) => `<div><b>${esc(w)}</b>${bar(n, R.other.length)}<span class="wd-mn">${AR(n)}</span></div>`).join('')}</div>
    <details class="x-more wd-mlex"><summary>كل الآيات اللي ما دخلت، وليش (${AR(R.other.length)})</summary>${R.other.map(o => `<p><b>سورة ${d.names[o.s - 1]} · ${ayahLabel(o.a)}</b>${esc(o.w)}: ${esc(o.d)}</p>`).join('')}</details>` : ''}
    <p class="wd-mp">العدّ اجتهاد بشري بمنهج واضح، ممكن عالم ثاني يعد بطريقة ثانية ويطلع له رقم ثاني. المهم إن كل موضع هنا تقدر تفتحه وتشوف آيته وشرحه، وتحكم بنفسك.</p>
    <a class="btn primary wd-mgo" href="#${s}/j">${ic.list}افتح كل المواضع</a>${draftNote}</div>`;
  window.scrollTo(0, 0);
}
return {};
})();
