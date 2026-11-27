// The fifth wave (scripts/wave5.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI:
// أسئلة تدبّرية. A home of questions on four shelves; each question a road of steps (#asila/q/<key>); each step opens
// behind a «فكّر قبل ما تكمل» card (with a place to write your own answer first, kept on this device) and ends with a
// question for you; some questions have a full inventory of their verses, filterable by tag (#asila/j/<key>).
// Motion is gentle and stops under prefers-reduced-motion.
const WAVE5 = (() => {
'use strict';
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead, st, save, SEC } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  q: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.2 9a2.9 2.9 0 115.1 1.9c-.9 1-2.3 1.6-2.3 3.3"/><circle cx="12" cy="17.6" r=".6"/><circle cx="12" cy="12" r="9"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1-4L15.8 5.2a2 2 0 012.9 0l.1.1a2 2 0 010 2.9L8.5 18.5z"/><path d="M13.5 7.5l3 3"/></svg>',
  you: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg>',
};
const steps = (d, g) => d.items.filter(e => e.g === g).sort((a, b) => a.st - b.st);
const notes = () => (st.tq ||= {}); // step id -> what the reader wrote before reading
const words = t => esc(t).split(' ').map((w, i) => `<span style="--w:${i}">${w}</span>`).join(' ');

function tile(s, d, k, i) {
  const g = d.group[k], list = steps(d, k), r = list.filter(e => isRead(s, e.id)).length, done = r === list.length;
  return `<a class="tq-tile${done ? ' done' : ''}" href="#${s}/q/${k}" style="${hue(g.h)};--i:${i}">
    <span class="tq-tile-q" aria-hidden="true">؟</span>
    <span class="tq-dots" aria-hidden="true">${list.map(e => `<i class="${isRead(s, e.id) ? 'on' : ''}"></i>`).join('')}</span>
    <b>${esc(g.t)}</b><small>${esc(g.line)}</small>
    <span class="tq-tile-n">${r ? (done ? 'خلّصته' : `قرأت ${AR(r)} من ${AR(list.length)}`) : `${AR(list.length)} خطوات`}${d.jn && d.jn[k] ? `<em>${ic.list}قائمة ${AR(d.jn[k])} آية</em>` : ''}</span></a>`;
}

UI.asila = {
  home(s, d) {
    const keys = d.shelves.flatMap(x => x[2]);
    const day = keys[Math.floor(Date.now() / 864e5) % keys.length], g = d.group[day];
    let i = 0;
    const read = d.items.filter(e => isRead(s, e.id)).length;
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)} خطوة` : `${AR(keys.length)} سؤال، ${AR(d.items.length)} خطوة`}</span>`)}
      <p class="x-sub tq-intro">بعض الأسئلة ما ينفع لها جواب بسطر. هنا ناخذ سؤال كبير، ونجمع له الآيات من سور كثيرة، ونمشي فيه خطوة خطوة لين يطلع الجواب من القرآن نفسه. وكل خطوة تبدأ بسؤال لك: فكّر فيه شوي قبل ما تقرأ.</p>
      <a class="tq-day" href="#${s}/q/${day}" style="${hue(g.h)}"><span class="tq-day-qs" aria-hidden="true"><i>؟</i><i>؟</i><i>؟</i></span>
        <small>${ic.q}سؤال اليوم</small><b>${esc(g.t)}</b><span>${esc(g.line)}</span></a>
      ${searchBox()}<div id="xMain">${d.shelves.map(([t, line, ks]) => `<h2 class="x-h2 tq-shelf">${esc(t)}<small>${esc(line)}</small></h2>
        <div class="tq-tiles">${ks.map(k => tile(s, d, k, i++)).join('')}</div>`).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  route(s, d, kind, id) {
    if (kind === 'q') { questionScreen(s, d, id); return true; }
    if (kind === 'j') { jardScreen(s, d, id); return true; }
    return false;
  },
  head(s, d, e) {
    const list = steps(d, e.g);
    UI.asila.wasRead = isRead(s, e.id);
    return `<a class="tq-ask" href="#${s}/q/${e.g}">${ic.q}<span>${esc(d.group[e.g].t)}</span></a>
      <div class="md-where"><span>الخطوة ${AR(e.st)} من ${AR(list.length)}</span><span class="md-where-dots" aria-hidden="true">${list.map(x => `<a href="#${s}/e/${x.id}" class="${x === e ? 'cur' : isRead(s, x.id) ? 'on' : ''}"></a>`).join('')}</span></div>`;
  },
  mid(s, d, e) {
    const mine = notes()[e.id] || '';
    return `<div class="tq-think" id="tqThink"><span class="tq-think-k">${ic.q}فكّر قبل ما تكمل</span>
      <p class="tq-think-q">${prose(e.think)}</p>
      <label class="tq-note"><span>${ic.pen}اكتب جوابك لو تحب (يبقى عندك بس)</span><textarea id="tqNote" rows="2" maxlength="600" placeholder="جوابي...">${esc(mine)}</textarea></label>
      <button class="btn primary tq-open" id="tqOpen" type="button">فكّرت، وريني</button></div>`;
  },
  after(s, d, e) {
    const list = steps(d, e.g), nx = list[list.indexOf(e) + 1];
    const shelf = d.shelves.find(x => x[2].includes(e.g)), others = shelf ? shelf[2].filter(k => k !== e.g) : [];
    const nextQ = others.find(k => steps(d, k).some(x => !isRead(s, x.id))) || others[0];
    return `<div class="tq-you"><span class="tq-you-k">${ic.you}وأنت؟</span><p>${prose(e.you)}</p><p class="tq-mine" id="tqMine" hidden></p></div>
      ${nx ? `<a class="md-next" href="#${s}/e/${nx.id}"><small>الخطوة الجاية</small><b>${esc(nx.t)}</b>${I.chev}</a>`
        : `<a class="md-next end" href="#${s}/q/${e.g}"><small>وصلت آخر خطوة في السؤال</small><b>${esc(d.group[e.g].t)}</b>${I.chev}</a>
           ${nextQ ? `<a class="tq-also" href="#${s}/q/${nextQ}" style="${hue(d.group[nextQ].h)}"><small>سؤال قريب منه</small><b>${esc(d.group[nextQ].t)}</b>${I.chev}</a>` : ''}`}
      ${d.jn && d.jn[e.g] ? `<a class="md-all" href="#${s}/j/${e.g}">${ic.list}القائمة الكاملة: ${AR(d.jn[e.g])} آية${I.chev}</a>` : ''}`;
  },
  wireEntry(s, d, e) {
    const art = K.root().querySelector('.x-entry'), box = $('tqThink'), note = $('tqNote'), mine = $('tqMine');
    const showMine = () => { const t = (notes()[e.id] || '').trim(); mine.hidden = !t; mine.textContent = t ? 'قبل ما تقرأ كتبت: ' + t : ''; };
    note.oninput = () => { const t = note.value.trim(); if (t) notes()[e.id] = t; else delete notes()[e.id]; save(); showMine(); };
    const open = anim => { art.classList.remove('tq-closed'); box.classList.add('opened'); $('tqOpen').hidden = true; showMine();
      if (anim && !still()) K.root().querySelector('.x-body').animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: 'ease-out' }); };
    $('tqOpen').onclick = () => open(true);
    if (UI.asila.wasRead) open(false); else art.classList.add('tq-closed');
  },
};

function questionScreen(s, d, k) {
  const g = d.group[k]; if (!g) return K.notFound(s);
  const list = steps(d, k), next = list.find(e => !isRead(s, e.id)) || list[0], started = list.some(e => isRead(s, e.id));
  K.root().innerHTML = `<div class="tq-q" style="${hue(g.h)}"><div class="x-top"><a class="round" href="#${s}" aria-label="الأسئلة">${I.back}</a></div>
    <span class="tq-q-mark" aria-hidden="true">؟</span>
    <span class="md-k">${ic.q}سؤال تدبّري</span><h1 class="x-h1 tq-q-t">${words(g.t)}</h1><p class="x-sub">${esc(g.line)}</p>
    <a class="btn primary md-go" href="#${s}/e/${next.id}">${ic.play}${started ? 'كمّل من الخطوة ' + AR(next.st) : 'ابدأ'}</a>
    <ol class="md-road tq-road">${list.map((e, i) => `<li class="${isRead(s, e.id) ? 'done' : ''}${e === next ? ' cur' : ''}" style="--i:${i}"><a href="#${s}/e/${e.id}"><span class="md-st">${AR(e.st)}</span><span class="md-st-in"><b>${esc(e.t)}</b><small>${esc(e.think)}</small></span></a></li>`).join('')}</ol>
    ${d.jn && d.jn[k] ? `<a class="md-all" href="#${s}/j/${k}">${ic.list}القائمة الكاملة: كل آيات السؤال (${AR(d.jn[k])})${I.chev}</a>` : ''}${draftNote}</div>`;
  window.scrollTo(0, 0);
}

// The inventory of a question: tag chips (with a bar of how the verses divide), then the verses in mushaf order.
let J = null;
async function jardScreen(s, d, k) {
  const g = d.group[k]; if (!g) return K.notFound(s);
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  try { J ||= await fetch(`extra/${s}-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  catch (e) { J = null; K.root().innerHTML = `<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>`; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== `${s}/j/${k}`) return;
  const list = J.items.filter(v => v.g === k), tags = [];
  for (const v of list) { const t = tags.find(x => x.t === v.tag); if (t) t.n++; else tags.push({ t: v.tag, n: 1 }); }
  tags.forEach((t, i) => { t.c = i; });
  const cOf = tag => tags.find(x => x.t === tag).c;
  const one = (v, i) => `<figure class="tq-v" data-c="${cOf(v.tag)}" style="--c:${cOf(v.tag)};--i:${Math.min(i, 12)}"><span class="tq-v-tag">${esc(v.tag)}</span>
    <blockquote>${esc(v.t)}</blockquote><figcaption>سورة ${J.names[v.s - 1]} · ${ayahLabel(v.a)}</figcaption><p>${prose(v.d)}</p></figure>`;
  K.root().innerHTML = `<div class="tq-j" style="${hue(g.h)}"><div class="x-top"><a class="round" href="#${s}/q/${k}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.list}القائمة الكاملة</span><h1 class="x-h1">${esc(g.t)}</h1>
    <p class="x-sub">جمعنا كل آية في القرآن تجاوب هالسؤال، بترتيب المصحف، ومع كل آية سطر يقول وش فيها. اختر تصنيف عشان تشوف آياته بس.</p>
    <div class="tq-bar" aria-hidden="true">${tags.map(t => `<i style="--c:${t.c};flex:${t.n}"></i>`).join('')}</div>
    <div class="tq-tags" role="group" aria-label="التصنيفات"><button type="button" aria-pressed="true" data-c="">الكل <small>${AR(list.length)}</small></button>${tags.map(t => `<button type="button" aria-pressed="false" data-c="${t.c}" style="--c:${t.c}">${esc(t.t)} <small>${AR(t.n)}</small></button>`).join('')}</div>
    <p class="tq-count" id="tqCount" aria-live="polite">${AR(list.length)} آية</p>
    <div class="tq-vs" id="tqVs">${list.map(one).join('')}</div>
    <a class="md-next end" href="#${s}/q/${k}"><small>ارجع للسؤال</small><b>${esc(g.t)}</b>${I.chev}</a>${draftNote}</div>`;
  window.scrollTo(0, 0);
  const vs = [...$('tqVs').children];
  K.root().querySelectorAll('.tq-tags button').forEach(b => b.onclick = () => {
    K.root().querySelectorAll('.tq-tags button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    let n = 0; vs.forEach(v => { const on = !b.dataset.c || v.dataset.c === b.dataset.c; v.hidden = !on; if (on) { n++; if (!still()) v.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(n, 10) * 25, fill: 'backwards' }); } });
    $('tqCount').textContent = `${AR(n)} آية`;
  });
}
return {};
})();
