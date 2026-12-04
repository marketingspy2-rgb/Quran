// The seventh wave (scripts/wave7.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI:
// خطوات الشيطان. A home with «ملف العدو» (what the Quran tells of him, line by line, each line opening its entry),
// the count (every passage of the mushaf that speaks of him), his tools as a staircase going down step by step, and
// the other groups as shelves. Each entry ends with «وين تشوفها اليوم» (the same step in today's life) and
// «سكّر الباب» (small things to do, ticked on this device); the entry that compares Satan and the self shows its table.
// #khutuwat/j[/<side>] is the whole inventory (filter by side, by tool, by who acts, or a word), #khutuwat/x/<id> the
// passages one entry explains, #khutuwat/m how we counted. Motion is gentle and stops under prefers-reduced-motion.
const WAVE7 = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, fold, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead, st, save } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4M9 12h6M9 15.5h6"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 16.5L16.5 4 20 7.5 7.5 20z"/><path d="M8 12.5l1.5 1.5M10.5 10l1.5 1.5M13 7.5l1.5 1.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  door: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20.5h14M7 20.5V4h10v16.5"/><circle cx="14" cy="12.5" r=".9"/></svg>',
  stairs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 6.5h5v4.5h5v4.5h5v4"/></svg>',
  vs: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="12" r="4.5"/><circle cx="16" cy="12" r="4.5"/></svg>',
};
// «ملف العدو»: a line of what the Quran tells of him, the entry that explains it, and its verse. A line shows only
// when its entry exists.
const DOSSIER = [
  ['اسمه', 'إبليس، والشيطان، والرجيم، والمريد', 'asmauh'],
  ['أصله', 'من الجن، مخلوق من نار', 'asl'],
  ['أول ذنب', 'الكبر: «أبى واستكبر»', 'iba'],
  ['خطته', 'معلنة: من بين يديك ومن خلفك وعن يمينك وعن شمالك', 'khitta'],
  ['يشوفك؟', 'يراك هو وقبيله من حيث لا تراه', 'yarakum'],
  ['معه', 'ذريته وقبيله، وشياطين من الإنس، وقرين', 'junud'],
  ['مهلته', 'إلى يوم الوقت المعلوم', 'la-yataqaad'],
  ['أسلوبه', 'خطوة خطوة: إذا ما قدر عليك بشي نزل لاللي أصغر منه', 'daraj'],
  ['سلاحه', 'الدعوة بس: «ما كان لي عليكم من سلطان»', 'khutba'],
  ['ضعفه', 'ما له سلطان على المخلصين', 'ikhlas'],
];
const ticks = () => (st.kh ||= {}); // entry id -> [true, false, ...] for its «سكّر الباب» list
const passage = v => { const [f] = v.a.split('-').map(Number); return v.t.map((t, i) => `${esc(t)} <span class="anum" aria-label="آية ${AR(f + i)}">${AR(f + i)}</span>`).join(' '); };

function kcard(s, d, e, i) {
  const g = d.group[e.g], n = d.je && d.je[e.id];
  return `<a class="kh-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)};--i:${Math.min(i, 14)}">
    <b>${esc(e.t)}</b><small>${esc(e.h)}</small>${n ? `<span class="kh-card-n">${ic.list}${AR(n)} موضع</span>` : ''}</a>`;
}
function stairs(s, d, list) {
  return `<ol class="kh-stairs">${list.map((e, k) => `<li style="--k:${k};--n:${list.length}"><a class="kh-step${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}">
    <span class="kh-step-n" aria-hidden="true">${AR(k + 1)}</span><span class="kh-step-in"><b>${esc(e.t)}</b><small>${esc(e.h)}</small></span>${I.chev}</a></li>`).join('')}</ol>`;
}

UI.khutuwat = {
  home(s, d) {
    const S = d.stats || { n: 0, side: {} }, W = d.words || {};
    const read = d.items.filter(e => isRead(s, e.id)).length;
    const rows = DOSSIER.filter(r => d.byId[r[2]]);
    const sides = d.groups.filter(([k]) => S.side[k]);
    let i = 0;
    const shelf = k => { const list = d.items.filter(e => e.g === k); if (!list.length) return ''; const g = d.group[k];
      return `<h2 class="x-h2 kh-shelf" id="xg-${k}" style="${hue(g.h)}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small>${S.side[k] ? `<a href="#${s}/j/${k}">${AR(S.side[k])} موضع${I.chev}</a>` : ''}</h2>
        ${k === 'khutuwat' ? stairs(s, d, list) : `<div class="kh-cards">${list.map(e => kcard(s, d, e, i++)).join('')}</div>`}`; };
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(d.items.length)} مدخل`}</span>`)}
      <p class="x-sub kh-intro">الله ما تركنا نتعرف على عدونا من الخسارة. عرّفنا عليه في القرآن من أول يوم: من هو، ووش سوى مع أبونا آدم، ووش سوى مع الأمم من بعده، وكيف يشتغل خطوة خطوة، وكيف نغلبه. هنا جمعنا كل هذا، من القرآن وكلام العلماء.</p>
      ${rows.length ? `<section class="kh-file" aria-label="ملف العدو"><div class="kh-file-top"><span class="kh-file-k">${ic.file}ملف العدو</span><span class="kh-stamp" aria-hidden="true">من القرآن</span></div>
        <dl>${rows.map(([k, v, id], n) => `<a href="#${s}/e/${id}" style="--n:${n}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd>${I.chev}</a>`).join('')}</dl></section>` : ''}
      ${S.n ? `<div class="kh-count"><div class="kh-count-top"><span class="kh-count-n" data-n="${S.n}">${AR(S.n)}</span><span class="kh-count-l">موضع في القرآن يكلمك عن عدوك<small>في ${AR(S.v)} آية من ${AR(S.surahs)} سورة. كلمة «الشيطان» جت ${AR(W.shaytan || 0)} مرة، و«الشياطين» ${AR(W.shayatin || 0)} مرة، و«إبليس» ${AR(W.iblis || 0)} مرة</small></span></div>
        <div class="kh-bar" role="img" aria-label="توزيع المواضع على أبواب القسم">${sides.map(([k, t, h]) => `<a href="#${s}/j/${k}" style="--h:${h};flex:${S.side[k]}" title="${esc(t)}: ${AR(S.side[k])}"></a>`).join('')}</div>
        <div class="kh-legend">${sides.map(([k, t, h]) => `<a href="#${s}/j/${k}" style="--h:${h}"><i></i>${esc(t)} <small>${AR(S.side[k])}</small></a>`).join('')}</div>
        <div class="kh-count-go"><a class="btn primary" href="#${s}/j">${ic.list}تصفّح كل المواضع</a><a class="btn ghost" href="#${s}/m">${ic.ruler}كيف عددناها؟</a></div></div>` : ''}
      ${searchBox()}<div id="xMain">
      ${d.groups.map(([k]) => shelf(k)).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const n = K.root().querySelector('.kh-count-n');
    if (n && !still()) { const to = +n.dataset.n, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 1200); n.textContent = AR(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
  },
  route(s, d, kind, id) {
    if (kind === 'j') { jardScreen(s, d, { side: id || '' }); return true; }
    if (kind === 'x') { jardScreen(s, d, { e: id }); return true; }
    if (kind === 'm') { methodScreen(s, d); return true; }
    return false;
  },
  after(s, d, e) {
    const n = d.je && d.je[e.id], done = ticks()[e.id] || [];
    return `${e.qarn ? `<div class="kh-qarn" role="table" aria-label="الشيطان والنفس"><div class="kh-qarn-h" role="row"><span role="columnheader"></span><span role="columnheader">${ic.vs}الشيطان</span><span role="columnheader">النفس</span></div>
        ${e.qarn.map(r => `<div class="kh-qarn-r" role="row"><b role="rowheader">${esc(r[0])}</b><span role="cell">${esc(r[1])}</span><span role="cell">${esc(r[2])}</span></div>`).join('')}</div>` : ''}
      ${e.alan ? `<div class="kh-alan"><span class="kh-alan-k">${ic.eye}وين تشوفها اليوم؟</span><p>${prose(e.alan)}</p></div>` : ''}
      ${e.ilaj && e.ilaj.length ? `<div class="kh-ilaj"><span class="kh-ilaj-k">${ic.door}سكّر الباب</span><p class="kh-ilaj-sub">خطوات صغيرة تقدر تبدأ فيها اليوم:</p>
        <ul>${e.ilaj.map((a, k) => `<li><label><input type="checkbox" data-k="${k}"${done[k] ? ' checked' : ''}><span>${prose(a)}</span></label></li>`).join('')}</ul></div>` : ''}
      ${n ? `<a class="md-all" href="#${s}/x/${e.id}">${ic.list}المواضع اللي يشرحها هالمدخل في القرآن (${AR(n)})${I.chev}</a>` : ''}
      ${e.g === 'fahm' && d.stats && d.stats.n ? `<a class="md-all" href="#${s}/m">${ic.ruler}كيف عددنا المواضع؟${I.chev}</a>` : ''}`;
  },
  wireEntry(s, d, e) {
    K.root().querySelectorAll('.kh-ilaj input').forEach(b => b.onchange = () => {
      const t = ticks(), list = t[e.id] || (t[e.id] = []); list[+b.dataset.k] = b.checked;
      if (!list.some(Boolean)) delete t[e.id]; save();
      if (b.checked && e.ilaj.every((_, k) => list[k])) { K.ctx().toast('سكّرت الباب. والله معك'); if (!still()) K.root().querySelector('.kh-ilaj').animate([{ boxShadow: '0 0 0 0 var(--x-mid)' }, { boxShadow: '0 0 0 10px transparent' }], { duration: 700 }); }
    });
  },
};

// ---------- the inventory ----------
let J = null;
async function jard() { return J ||= await fetch(`extra/khutuwat-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { J = null; throw e; }); }
async function jardScreen(s, d, o) {
  const hash = decodeURIComponent(location.hash.slice(1));
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let all; try { all = await jard(); } catch (e) { K.root().innerHTML = `<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>`; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== hash) return;
  const ent = o.e ? d.byId[o.e] : null; if (o.e && !ent) return K.notFound(s);
  const base = ent ? all.items.filter(v => v.e === ent.id) : all.items;
  const f = { side: o.side && d.group[o.side] ? o.side : '', tag: '', who: '', q: '' };
  const sides = d.groups.filter(([k]) => base.some(v => v.g === k));
  const whos = Object.entries(d.who || {}).filter(([k]) => base.some(v => v.w === k));
  const g = f.side ? d.group[f.side] : ent ? d.group[ent.g] : { h: K.SEC[s].hue };
  K.root().innerHTML = `<div class="kh-j" style="${hue(g.h)}"><div class="x-top"><a class="round" href="${ent ? `#${s}/e/${ent.id}` : '#' + s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.list}${ent ? 'مواضع هالمدخل' : 'كل مواضع العدو في القرآن'}</span><h1 class="x-h1">${ent ? esc(ent.t) : 'كل موضع تكلم عن الشيطان، بترتيب المصحف'}</h1>
    <p class="x-sub">${ent ? 'المواضع اللي يشرحها هالمدخل، بترتيب المصحف، ومع كل موضع سطر يشرحه.' : 'كل موضع في المصحف ذكر الشيطان أو إبليس أو الشياطين أو القرين، ومعها مواضع وسوسة النفس وهواها. اختر باب، أو أداة، أو دوّر بكلمة.'}</p>
    ${sides.length > 1 ? `<div class="kh-tags" role="group" aria-label="الباب"><button type="button" data-side="" aria-pressed="${!f.side}">الكل <small>${AR(base.length)}</small></button>${sides.map(([k, t, h]) => `<button type="button" data-side="${k}" aria-pressed="${f.side === k}" style="--h:${h}"><i></i>${esc(t)} <small>${AR(base.filter(v => v.g === k).length)}</small></button>`).join('')}</div>` : ''}
    <div class="kh-tools" id="khTools"></div>
    ${whos.length > 1 ? `<label class="kh-who"><span>مين الفاعل؟</span><select id="khWho"><option value="">الكل</option>${whos.map(([k, t]) => `<option value="${k}">${esc(t)}</option>`).join('')}</select></label>` : ''}
    <label class="x-search">${I.search}<input id="khQ" type="search" placeholder="دوّر: يوسوس، يزين، آدم، الصلاة..." autocomplete="off" enterkeyhint="search"></label>
    <p class="kh-countline" id="khCount" aria-live="polite"></p>
    <div class="kh-vs" id="khVs"></div><button class="btn ghost kh-more" id="khMore" type="button" hidden>اعرض أكثر</button>
    ${draftNote}</div>`;
  window.scrollTo(0, 0);
  let list = [], shown = 0;
  // The tools (tags) of the side picked, most common first: a second row of chips.
  const tools = () => {
    const box = $('khTools'), pool = base.filter(v => !f.side || v.g === f.side), n = {};
    for (const v of pool) n[v.tg] = (n[v.tg] || 0) + 1;
    const tags = Object.entries(n).sort((a, b) => b[1] - a[1]);
    if (!f.side || tags.length < 2) { box.innerHTML = ''; f.tag = ''; return; }
    if (f.tag && !n[f.tag]) f.tag = '';
    box.innerHTML = `<div class="kh-chips" role="group" aria-label="الأداة أو الموضوع">${tags.map(([t, c]) => `<button type="button" data-tag="${esc(t)}" aria-pressed="${f.tag === t}">${esc(t)} <small>${AR(c)}</small></button>`).join('')}</div>`;
    box.querySelectorAll('button').forEach(b => b.onclick = () => { f.tag = f.tag === b.dataset.tag ? '' : b.dataset.tag; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tag === f.tag))); apply(); });
  };
  const one = v => { const gg = d.group[v.g], e = v.e && d.byId[v.e];
    return `<figure class="kh-v" style="--h:${gg.h}" data-k="${v.s}:${v.a}"><span class="kh-v-tag"><i></i>${esc(gg.t)}<em>${esc(v.tg)}</em></span>
      <blockquote>${passage(v)}</blockquote><figcaption>سورة ${all.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption>
      <p class="kh-v-d">${prose(v.d)}</p><div class="kh-v-act">${e && !ent ? `<a href="#${s}/e/${e.id}">اقرأ الشرح${I.chev}</a>` : '<span></span>'}</div></figure>`; };
  const more = () => {
    const box = $('khVs'), next = list.slice(shown, shown + 40); shown += next.length;
    box.insertAdjacentHTML('beforeend', next.map(one).join(''));
    if (typeof SHARE !== 'undefined') box.querySelectorAll('.kh-v-act:not(.sh)').forEach(a => { a.classList.add('sh'); const [vs, va] = a.closest('.kh-v').dataset.k.split(':');
      a.appendChild(SHARE.button(() => ({ k: 'verse', label: K.SEC[s].t, at: { s: +vs, a: va, q: '' }, num: +vs, link: `${s}/j`, id: 'kh' + vs + '-' + va }))); });
    $('khMore').hidden = shown >= list.length;
  };
  const apply = () => {
    const w = fold(f.q.trim());
    list = base.filter(v => (!f.side || v.g === f.side) && (!f.tag || v.tg === f.tag) && (!f.who || v.w === f.who) &&
      (!w || fold(v.t.join(' ') + ' ' + v.tg + ' ' + v.d + ' ' + all.names[v.s - 1]).includes(w)));
    shown = 0; $('khVs').innerHTML = list.length ? '' : '<div class="x-empty"><p>ما فيه مواضع بهالاختيار. جرّب غيره.</p></div>';
    $('khCount').textContent = `${AR(list.length)} موضع`;
    more();
    if (!still()) [...$('khVs').children].slice(0, 10).forEach((c, k) => c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: k * 25, fill: 'backwards' }));
  };
  K.root().querySelectorAll('.kh-tags button').forEach(b => b.onclick = () => { f.side = b.dataset.side; f.tag = ''; K.root().querySelectorAll('.kh-tags button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); tools(); apply(); });
  if ($('khWho')) $('khWho').onchange = ev => { f.who = ev.target.value; apply(); };
  let qt = 0; $('khQ').oninput = ev => { clearTimeout(qt); qt = setTimeout(() => { f.q = ev.target.value; apply(); }, 180); };
  $('khMore').onclick = more;
  if ('IntersectionObserver' in window) new IntersectionObserver(es => { if (es.some(x => x.isIntersecting) && shown < list.length) more(); }, { rootMargin: '600px' }).observe($('khMore'));
  tools(); apply();
}

// ---------- how we counted ----------
async function methodScreen(s, d) {
  const S = d.stats, W = d.words || {}; if (!S) return K.notFound(s);
  let skip = []; try { skip = (await jard()).skip || []; } catch (e) {}
  if (decodeURIComponent(location.hash.slice(1)) !== `${s}/m`) return;
  const bar = (n, of) => `<span class="kh-mbar"><i style="width:${(100 * n / of).toFixed(1)}%"></i></span>`;
  const who = Object.entries(S.who || {}).sort((a, b) => b[1] - a[1]);
  K.root().innerHTML = `<div class="kh-m"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.ruler}طريقتنا في العدّ</span><h1 class="x-h1">كيف جمعنا مواضع العدو؟</h1>
    <p class="x-sub">بدأنا من كل آية فيها كلمة تخصه: الشيطان، والشياطين، وإبليس، والوسوسة، والنزغ، والخناس، والرجيم، والمارد، والقرين، والغَرور. وبعدين قرينا كل آية مع اللي قبلها واللي بعدها، لأن الحوار بين الله وإبليس مثلًا يمتد آيات وما يتكرر فيه الاسم. وأضفنا مواضع وسوسة النفس وهواها، لأن القسم يقارن بينها وبين وسوسة الشيطان.</p>
    <div class="kh-mbig"><span><b>${AR(S.n)}</b>موضع</span><span><b>${AR(S.v)}</b>آية</span><span><b>${AR(S.surahs)}</b>سورة</span></div>
    <h2 class="x-h2">كم مرة سمّاه القرآن؟</h2>
    <div class="kh-mlist"><div><b>«الشيطان»</b>${bar(W.shaytan || 0, W.shaytan || 1)}<span class="kh-mn">${AR(W.shaytan || 0)}</span></div><div><b>«الشياطين»</b>${bar(W.shayatin || 0, W.shaytan || 1)}<span class="kh-mn">${AR(W.shayatin || 0)}</span></div><div><b>«إبليس»</b>${bar(W.iblis || 0, W.shaytan || 1)}<span class="kh-mn">${AR(W.iblis || 0)}</span></div></div>
    <p class="kh-mp">«إبليس» اسمه في قصة السجود لآدم وما حولها. و«الشيطان» وصفه في أغلب القرآن: في كلامه مع الناس، وأدواته، وتحذير الله منه.</p>
    <h2 class="x-h2">وحدة العدّ: «الموضع»</h2>
    <p class="kh-mp">الموضع آية، أو آيات متصلة (عشر بالأكثر) تحكي مشهد واحد أو فكرة وحدة عنه. والآية الوحدة ما تنحسب في موضعين. وكل موضع حطيناه في باب من أبواب القسم، وسمينا الأداة أو الموضوع اللي فيه، ومين الفاعل.</p>
    <div class="kh-mlist">${who.map(([k, n]) => `<div><b>${esc((d.who || {})[k] || k)}</b>${bar(n, S.n)}<span class="kh-mn">${AR(n)}</span></div>`).join('')}</div>
    ${skip.length ? `<h2 class="x-h2">ووش ما حسبناه؟</h2><p class="kh-mp">بعض الآيات فيها نفس الكلمات بمعنى ثاني: «القرين» اللي هو صاحب الإنسان، أو «الهوى» في سياق ما هو عن هوى النفس. هذي ما دخلت، وهنا كل وحدة وليش.</p>
    <details class="x-more kh-mskip"><summary>الآيات اللي ما دخلت (${AR(skip.length)})</summary>${skip.map(o => `<p><b>سورة ${d.names[o.s - 1]} · ${ayahLabel(String(o.a))}</b>${esc(o.d)}</p>`).join('')}</details>` : ''}
    <p class="kh-mp">الحصر اجتهاد بمنهج واضح، وممكن غيرنا يقسم المواضع بطريقة ثانية. المهم إن كل موضع هنا تقدر تفتحه وتقرأ آياته وشرحه.</p>
    <a class="btn primary kh-mgo" href="#${s}/j">${ic.list}افتح كل المواضع</a>${draftNote}</div>`;
  window.scrollTo(0, 0);
}
return {};
})();
