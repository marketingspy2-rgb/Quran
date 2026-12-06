// «ليست سواء» (scripts/sawa.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI.
// A home with the grades (فرق قوي / فرق مشهور / فيه خلاف, each opening its list), the game «أي كلمة تناسب؟», and the
// shelves, each card showing the words of its group. An entry opens with the words side by side, each with its
// meaning in a line, then the verses with the word lit, the story, «جرّب تبدّلها» (the real verse stays as it is: a
// card says what would be lost if the other word came in its place), «هل الفرق يطّرد؟», and links.
// #sawa/d/<grade> one grade, #sawa/play the game. Motion stops under prefers-reduced-motion.
const SAWA = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead, st, save } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  ne: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9h14M5 15h14M15 5L9 19"/></svg>',
  swap: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h12M15 3l4 4-4 4M17 17H5M9 13l-4 4 4 4"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2M8.5 11l1.8 1.8 3.4-3.6"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  words: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h9M4 12h6M4 18h9"/><path d="M15 9l3 9 3-9M16 15h4"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
};
const GR = { qawi: 152, mashhur: 205, khilaf: 32 };
const GLINE = { qawi: 'يشهد له السياق، وتوافقه المواضع', mashhur: 'قاله علماء معتبرين، وأغلب المواضع توافقه', khilaf: 'العلماء مختلفين فيه، ونعرض الأقوال' };
const badge = (d, k) => k ? `<span class="sw-badge sw-${k}" style="--gh:${GR[k]}">${esc(d.daraja[k])}</span>` : '';
const mark = (q, w, cls = 'sw-w') => { const t = esc(q), x = esc(w); const i = w ? t.indexOf(x) : -1; return i < 0 ? t : t.slice(0, i) + `<mark class="${cls}">${x}</mark>` + t.slice(i + x.length); };
const wordsLine = e => (e.words || []).map(w => `<b>${esc(w.w)}</b>`).join(`<i aria-hidden="true">${ic.ne}</i>`);

function scard(s, d, e, i) {
  const g = d.group[e.g];
  return `<a class="sw-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(g.h)};--i:${Math.min(i, 14)}">
    ${e.words ? `<span class="sw-card-w">${wordsLine(e)}</span>` : `<b class="sw-card-t">${esc(e.t)}</b>`}
    <small>${esc(e.h)}</small>${e.daraja ? `<span class="sw-card-f">${badge(d, e.daraja)}${e.swap ? `<em>${ic.swap}جرّب تبدّلها</em>` : ''}</span>` : ''}</a>`;
}

UI.sawa = {
  home(s, d) {
    const S = d.stats || {};
    let i = 0;
    const used = d.groups.filter(([k]) => k !== 'fahm' && d.items.some(e => e.g === k));
    const fahm = d.items.filter(e => e.g === 'fahm');
    return `${hero(s, d)}
      <p class="x-sub sw-intro">نقول «سنة» و«عام» كأنها وحدة، و«جاء» و«أتى»، و«أب» و«والد». لكن لما تجي في آيات القرآن، كل كلمة تجي في مكانها. هنا جمعنا هالكلمات، وفي كل وحدة: وش الفرق، ومن وين عرفناه، وهل الفرق ماشي في كل المواضع ولا فيه خلاف.</p>
      <div class="sw-start">${fahm.map((e, k) => `<a class="sw-start-a${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}"><small>${k ? 'وبعدها' : 'ابدأ من هنا'}</small><b>${esc(e.t)}</b></a>`).join('')}
        ${S.swap ? `<a class="sw-start-a sw-start-play" href="#${s}/play"><span class="sw-play-ic">${ic.play}</span><small>العب</small><b>أي كلمة تناسب؟</b></a>` : ''}</div>
      <section class="sw-grades" aria-label="درجة الفرق"><h2 class="x-h2">كل فرق وله درجة<small>عشان تعرف وش اللي ثابت ووش اللي فيه خلاف</small></h2>
        <div class="sw-grades-row">${['qawi', 'mashhur', 'khilaf'].map(k => `<a href="#${s}/d/${k}" style="--gh:${GR[k]}"><b>${AR(S[k] || 0)}</b><span>${esc(d.daraja[k])}</span><small>${GLINE[k]}</small></a>`).join('')}</div></section>
      ${searchBox()}<div id="xMain">
      <div class="x-chips sw-jump">${used.map(([k, t, h]) => `<a class="x-chip" href="#${s}" data-g="${k}" style="${hue(h)}"><b>${esc(t)}</b><span>${AR(d.items.filter(e => e.g === k).length)}</span></a>`).join('')}</div>
      ${used.map(([k]) => { const g = d.group[k]; return `<h2 class="x-h2 sw-shelf" id="xg-${k}" style="${hue(g.h)}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small></h2>
        <div class="sw-cards">${d.items.filter(e => e.g === k).map(e => scard(s, d, e, i++)).join('')}</div>`; }).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  route(s, d, kind, id) {
    if (kind === 'd') { gradeScreen(s, d, id); return true; }
    if (kind === 'play') { play(s, d); return true; }
    return false;
  },
  head(s, d, e) {
    if (!e.words) return '';
    return `<section class="sw-vs" aria-label="الفرق في سطر"><div class="sw-vs-top"><span class="sw-k">${ic.words}الفرق في سطر</span>${badge(d, e.daraja)}</div>
      <div class="sw-vs-grid" style="--n:${Math.min(e.words.length, 3)}">${e.words.map((w, k) => `<div class="sw-vs-w" style="--k:${k}"><b>${esc(w.w)}</b><p>${prose(w.m)}</p></div>`).join('')}</div>
      ${e.daraja && GLINE[e.daraja] ? `<p class="sw-vs-g">${esc(d.daraja[e.daraja])}: ${GLINE[e.daraja]}${e.daraja !== 'qawi' && e.tard ? '. وتحت تلقى: هل يمشي في كل المواضع؟' : '.'}</p>` : ''}</section>`;
  },
  verses(s, d, e) {
    if (!e.v.length) return '';
    const one = (v, k) => `<figure class="x-verse"><blockquote>${e.vw ? mark(v.q, e.vw[k]) : esc(v.q)}</blockquote><figcaption>سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption></figure>`;
    const shown = e.v.slice(0, 3), rest = e.v.slice(3);
    return `<div class="x-verses">${shown.map(one).join('')}${rest.length ? `<details class="x-more"><summary>كل الآيات (${AR(e.v.length)})</summary>${rest.map((v, k) => one(v, k + 3)).join('')}</details>` : ''}</div>`;
  },
  after(s, d, e) {
    const sw = e.swap;
    const rel = (e.rel || []).map(r => d.byId[r]).filter(Boolean);
    return `${sw ? `<section class="sw-swap" aria-label="جرّب تبدّلها"><span class="sw-k">${ic.swap}جرّب تبدّلها</span>
        <figure class="x-verse"><blockquote>${mark(sw.q, sw.w, 'sw-w sw-target')}</blockquote><figcaption>سورة ${d.names[sw.s - 1]} · ${ayahLabel(sw.a)}</figcaption></figure>
        <button class="btn ghost sw-try" type="button" aria-expanded="false" aria-controls="swWhy">لو جت «${esc(sw.to)}» مكان «${esc(sw.w)}»؟</button>
        <div class="sw-why" id="swWhy" hidden><p>${prose(sw.why)}</p><small>هذا تمرين على الفهم بس. الآية ثابتة كما نزلت، ما يتغير منها حرف.</small></div></section>` : ''}
      ${e.tard ? `<section class="sw-tard"><span class="sw-k">${ic.check}هل الفرق ماشي في كل المواضع؟</span><p>${prose(e.tard)}</p></section>` : ''}
      ${e.kalimat ? `<a class="sw-link" href="#words/f/${e.kalimat.id}">${ic.link}<span><small>بنسخة قصيرة في «كلمات القرآن»</small>${esc(e.kalimat.t)}</span>${I.chev}</a>` : ''}
      ${rel.length ? `<div class="sw-rel"><span class="sw-k">قريبة منها</span><div>${rel.map(r => `<a href="#${s}/e/${r.id}">${r.words ? wordsLine(r) : esc(r.t)}</a>`).join('')}</div></div>` : ''}
      ${e.g === 'fahm' ? `<a class="sw-link sw-link-play" href="#${s}/play">${ic.play}<span><small>جرّب نفسك</small>أي كلمة تناسب الآية؟</span>${I.chev}</a>` : ''}`;
  },
  wireEntry(s, d, e) {
    const b = K.root().querySelector('.sw-try'); if (!b) return;
    b.onclick = () => {
      const w = $('swWhy'), open = w.hidden; w.hidden = !open; b.setAttribute('aria-expanded', String(open));
      const t = K.root().querySelector('.sw-target'); if (t) t.classList.toggle('on', open);
      if (open && !still()) w.animate([{ opacity: 0, transform: 'translateY(-6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    };
  },
};

function gradeScreen(s, d, k) {
  if (!d.daraja[k]) return K.notFound(s);
  const list = d.items.filter(e => e.daraja === k);
  K.root().innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="sw-k">${badge(d, k)}</span><h1 class="x-h1">${esc(d.daraja[k])}: ${AR(list.length)}</h1><p class="x-sub">${GLINE[k]}.</p>
    <div class="x-tabs" role="tablist">${['qawi', 'mashhur', 'khilaf'].map(x => `<a class="x-tab${x === k ? ' on' : ''}" href="#${s}/d/${x}">${esc(d.daraja[x])} <small>${AR(d.items.filter(e => e.daraja === x).length)}</small></a>`).join('')}</div>
    <div class="sw-cards">${list.map((e, i) => scard(s, d, e, i)).join('')}</div>${draftNote}`;
  window.scrollTo(0, 0);
}

// ---------- «أي كلمة تناسب؟»: a verse with its word hidden, and the two words of the group to pick from ----------
const N = 8;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const bare = w => String(w).replace(/[ً-ْٰۡ]/g, '');
let P = null;
function play(s, d) {
  const seen = (st.sawaSeen ||= {});
  const pool = d.items.filter(e => e.swap);
  const fresh = pool.filter(e => !seen[e.id]);
  P = { s, qs: shuffle(fresh.length >= N ? fresh : pool).slice(0, N).map(e => ({ e, opts: shuffle([{ w: e.swap.w, ok: 1 }, { w: e.swap.to, ok: 0 }]) })), i: 0, score: 0 };
  q(d);
}
function q(d) {
  const { s } = P, Q = P.qs[P.i], e = Q.e, sw = e.swap;
  const blank = esc(sw.q).replace(esc(sw.w), '<span class="sw-blank" aria-label="كلمة ناقصة">؟</span>');
  K.root().innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a><span class="x-qcount">${AR(P.i + 1)} من ${AR(P.qs.length)}</span></div>
    <div class="x-qbar">${P.qs.map((x, i) => `<i class="${i < P.i ? (x.ok ? 'ok' : 'no') : i === P.i ? 'on' : ''}"></i>`).join('')}</div>
    <h2 class="x-qask">أي كلمة جت في الآية؟</h2>
    <figure class="x-qverse sw-qverse"><blockquote>${blank}</blockquote><figcaption>سورة ${d.names[sw.s - 1]} · ${ayahLabel(sw.a)}</figcaption></figure>
    <div class="x-opts sw-opts">${Q.opts.map((o, k) => `<button class="x-opt" type="button" data-k="${k}">${esc(bare(o.w))}</button>`).join('')}</div><div id="swFb"></div>`;
  K.root().querySelectorAll('.x-opt').forEach(b => b.onclick = () => {
    if (Q.done) return; Q.done = true;
    const o = Q.opts[+b.dataset.k]; Q.ok = !!o.ok; if (Q.ok) P.score++;
    st.sawaSeen[e.id] = 1; save();
    K.root().querySelectorAll('.x-opt').forEach(x => { x.disabled = true; const oo = Q.opts[+x.dataset.k]; if (oo.ok) x.classList.add('ok'); else if (x === b) x.classList.add('no'); });
    const bl = K.root().querySelector('.sw-blank'); if (bl) { bl.outerHTML = `<mark class="sw-w on">${esc(sw.w)}</mark>`; }
    const last = P.i === P.qs.length - 1;
    $('swFb').innerHTML = `<div class="x-fb ${Q.ok ? 'ok' : 'no'}"><p class="x-fb-k">${Q.ok ? 'صح، ما شاء الله' : `لا، الآية قالت «${esc(sw.w)}»`}</p>
      <p>لو جت «${esc(sw.to)}» مكانها: ${prose(sw.why)}</p><a class="sw-fb-go" href="#${s}/e/${e.id}">الفرق كامل: ${wordsLine(e)}${I.chev}</a></div>
      <button class="btn primary x-qnext" type="button" id="swNext">${last ? 'شوف نتيجتك' : 'اللي بعدها'}</button>`;
    $('swNext').onclick = () => { if (last) end(d); else { P.i++; q(d); scrollTo(0, 0); } };
    $('swFb').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' });
  });
}
function end(d) {
  const { s, score } = P, n = P.qs.length, missed = P.qs.filter(x => !x.ok).map(x => x.e);
  const line = score === n ? 'كاملة! عينك صارت تلقط الفرق' : score >= n * 0.7 ? 'ممتاز، قريب من الكمال' : score >= n * 0.4 ? 'بداية حلوة، وكل جولة تفتح لك فروق جديدة' : 'عادي، هالفروق دقيقة فعلًا. اقرأها وارجع جرّب';
  K.root().innerHTML = `<div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <div class="x-qend"><p class="x-qend-n">${AR(score)}<span>/${AR(n)}</span></p><h2>${line}</h2></div>
    ${missed.length ? `<h3 class="x-h3">اقرأ فرقها</h3><div class="sw-cards">${missed.map((e, i) => scard(s, d, e, i)).join('')}</div>` : ''}
    <div class="x-qhome"><a class="btn primary x-qgo" href="#${s}/play" id="swAgain">جولة ثانية</a><a class="btn ghost x-qgo" href="#${s}">رجوع للفروق</a></div>`;
  if (score === n) K.ctx().confetti(['#2EC4B6', '#FFB547', '#7B61FF', '#E4572E']);
  $('swAgain').onclick = ev => { ev.preventDefault(); play(s, d); };
}
return {};
})();
