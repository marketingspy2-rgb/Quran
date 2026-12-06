// The eighth wave (scripts/wave8.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI:
// الرد على الشبهات من القرآن. A home with the four steps of every entry (the doubt, a question to think on, the answer,
// and what to say if someone asks you), chips to show only what one kind of questioner raises, and the shelves.
// Each entry opens with the doubt as its people say it and «فكّر قبل ما تكمل», and ends with «إذا سألك أحد» (copied in
// one tap) and the entries of other sections that go with it. #shubuhat/j is every doubt we gathered, each linked to the
// entry that answers it, here or in another section. Motion is gentle and stops under prefers-reduced-motion.
const WAVE8 = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, fold, I, hue, hero, searchBox, savedLink, ayahLabel, draftNote, isRead } = K;
const DAKHIL_K = 'السؤال كما يحسّه صاحبه';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ic = {
  say: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 5.5h15v10h-8l-4.5 4v-4h-2.5z"/></svg>',
  think: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.6h5v-.6c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  answer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5 11-11"/></svg>',
  pass: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h12M12 7l5 5-5 5"/><path d="M20 5v14"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.2"/><circle cx="4.8" cy="12" r="1.2"/><circle cx="4.8" cy="17.5" r="1.2"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11.5" height="12" rx="2"/><path d="M5 15.5V5.5a1.5 1.5 0 0 1 1.5-1.5H15"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
};
const STEPS = [['say', 'الشبهة', 'كما يقولها أصحابها، بإنصاف'], ['think', 'فكّر', 'سؤال قبل ما تقرأ الجواب'], ['answer', 'الجواب', 'من الآية وسياقها ولغتها'], ['pass', 'إذا سألك أحد', 'الخلاصة اللي تقولها لغيرك']];
const whoTags = (d, e) => (e.who || []).map(w => `<span class="sh-who" data-w="${w}">${esc((d.who || {})[w] || w)}</span>`).join('');
let pick = ''; // the questioner picked on the home, kept while the app is open

function card(s, d, e, i) {
  return `<a class="sh-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" data-who="${(e.who || []).join(' ')}" style="--i:${Math.min(i, 14)}">
    <b>${prose(e.t)}</b><small>${esc(e.h)}</small>${e.who ? `<span class="sh-card-who">${whoTags(d, e)}</span>` : ''}</a>`;
}

UI.shubuhat = {
  home(s, d) {
    const read = d.items.filter(e => isRead(s, e.id)).length, st = d.stats || { who: {} };
    const whos = Object.entries(d.who || {}).filter(([k]) => st.who[k]);
    let i = 0;
    const shelf = ([k]) => { const list = d.items.filter(e => e.g === k); if (!list.length) return ''; const g = d.group[k];
      return `<section class="sh-shelf" data-g="${k}" style="${hue(g.h)}"><h2 class="x-h2" id="xg-${k}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small></h2>
        <div class="sh-cards">${list.map(e => card(s, d, e, i++)).join('')}</div></section>`; };
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(d.items.length)} مدخل`}</span>`)}
      <p class="x-sub sh-intro">سمعت أحد يستدل بآية على إن القرآن فيه خطأ، أو تناقض، أو ظلم؟ أو مر في صدرك أنت سؤال عن آية وما لقيت له جواب؟ هنا كل شبهة نعرضها بإنصاف مثل ما يقولها أصحابها، وبعدها نرجع للآية نفسها: وين نزلت، ووش قبلها وبعدها، ووش معنى كلماتها عند العرب، ووش قال العلماء. وكثير من الشبهات تنحل بمجرد إنك تقرأ الآية كاملة.</p>
      <ol class="sh-steps" aria-label="كيف تقرأ كل مدخل">${STEPS.map(([k, t, l], n) => `<li style="--n:${n}"><span class="sh-step-i">${ic[k]}</span><b>${t}</b><small>${l}</small></li>`).join('')}</ol>
      ${whos.length > 1 ? `<div class="sh-pick" role="group" aria-label="مين يسأل؟"><span>مين يسأل؟</span><button type="button" data-w="" aria-pressed="${!pick}">الكل</button>${whos.map(([k, t]) => `<button type="button" data-w="${k}" aria-pressed="${pick === k}">${esc(t)} <small>${AR(st.who[k])}</small></button>`).join('')}</div>` : ''}
      ${d.nj ? `<a class="sh-all" href="#${s}/j"><span class="sh-all-n">${AR(d.nj)}</span><span>شبهة جمعناها من القرآن<small>كلها في قائمة وحدة، وكل وحدة توديك لجوابها</small></span>${I.chev}</a>` : ''}
      ${searchBox()}<div id="xMain">
      ${d.groups.map(shelf).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const apply = () => {
      K.root().querySelectorAll('.sh-pick button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.w === pick)));
      K.root().querySelectorAll('.sh-card').forEach(c => { c.hidden = !!pick && !c.dataset.who.split(' ').includes(pick); });
      K.root().querySelectorAll('.sh-shelf').forEach(x => { x.hidden = !x.querySelector('.sh-card:not([hidden])'); });
    };
    K.root().querySelectorAll('.sh-pick button').forEach(b => b.onclick = () => { pick = b.dataset.w; apply(); });
    apply();
  },
  route(s, d, kind) {
    if (kind === 'j') { jardScreen(s, d); return true; }
    return false;
  },
  head(s, d, e) {
    if (!e.qawl) return '';
    // «أسئلة من داخلك»: a believer's own honest question, not a doubt someone throws at the Quran
    if ((e.g || e.group) === 'dakhil') return `<div class="sh-qawl"><span class="sh-k">${ic.say}${DAKHIL_K}</span><blockquote>${prose(e.qawl)}</blockquote></div>`;
    return `<div class="sh-qawl"><span class="sh-k">${ic.say}الشبهة كما يقولونها</span><blockquote>${prose(e.qawl)}</blockquote>${e.who ? `<span class="sh-qawl-who">يطرحها غالبًا: ${whoTags(d, e)}</span>` : ''}</div>`;
  },
  mid(s, d, e) {
    if (!e.fakkir) return '';
    return `<div class="sh-fakkir"><span class="sh-k">${ic.think}فكّر قبل ما تكمل</span><p>${prose(e.fakkir)}</p><button class="btn ghost small" type="button" id="shGo">فكّرت، خلنا نشوف الجواب${I.chev}</button></div>`;
  },
  after(s, d, e) {
    const rel = (e.rel || []).filter(r => K.SEC[r.x]);
    return `${e.jawab ? `<div class="sh-jawab"><span class="sh-k">${ic.pass}إذا سألك أحد</span><p>${prose(e.jawab)}</p><button class="btn ghost small" type="button" id="shCopy">${ic.copy}انسخ الجواب</button></div>` : ''}
      ${rel.length ? `<div class="sh-rel"><span class="sh-k">${ic.link}يكمّل الموضوع</span>${rel.map(r => `<a href="#${r.x}/e/${r.id}"><small>${esc(K.SEC[r.x].t)}</small><b>${prose(r.t)}</b>${I.chev}</a>`).join('')}</div>` : ''}`;
  },
  wireEntry(s, d, e) {
    const go = $('shGo');
    if (go) go.onclick = () => { const b = K.root().querySelector('.x-body'); if (!b) return; b.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
      if (!still()) b.animate([{ backgroundColor: 'var(--x-soft)' }, { backgroundColor: 'transparent' }], { duration: 1400 }); };
    const cp = $('shCopy');
    if (cp) cp.onclick = async () => {
      const text = `${e.t}\n\n${e.jawab}\n\n${location.origin}${location.pathname}#${s}/e/${e.id}`;
      try { await navigator.clipboard.writeText(text); K.ctx().toast('نسخناه، أرسله لمن سألك'); } catch (err) { K.ctx().toast('ما قدرنا ننسخ، جرّب مرة ثانية'); }
    };
  },
};

// ---------- every doubt we gathered ----------
let J = null;
async function jard() { return J ||= await fetch(`extra/shubuhat-jard.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { J = null; throw e; }); }
async function jardScreen(s, d) {
  const hash = decodeURIComponent(location.hash.slice(1));
  K.root().innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let all; try { all = await jard(); } catch (e) { K.root().innerHTML = `<div class="x-empty"><p>ما قدرنا نجيب القائمة. تأكد من النت وجرّب مرة ثانية.</p></div>`; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== hash) return;
  const f = { g: '', q: '' };
  const gs = d.groups.filter(([k]) => all.items.some(v => v.g === k));
  K.root().innerHTML = `<div class="sh-j"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="md-k">${ic.list}كل الشبهات</span><h1 class="x-h1">كل شبهة جمعناها، بترتيب المصحف</h1>
    <p class="x-sub">جمعنا الشبهات اللي يطرحها الناس من آيات القرآن، من المصادر وكتب الردود. بعضها جاوبنا عليه هنا، وبعضها جوابه في قسم ثاني من التطبيق، وبعضها دمجناه مع شبهة قريبة منه. اختر رف، أو دوّر بكلمة.</p>
    <div class="sh-tabs" role="group" aria-label="الرف"><button type="button" data-g="" aria-pressed="true">الكل <small>${AR(all.items.length)}</small></button>${gs.map(([k, t, h]) => `<button type="button" data-g="${k}" aria-pressed="false" style="${hue(h)}">${esc(t)} <small>${AR(all.items.filter(v => v.g === k).length)}</small></button>`).join('')}</div>
    <label class="x-search">${I.search}<input id="shQ" type="search" placeholder="دوّر: الصلاة، الشمس، مريم، الميراث..." autocomplete="off" enterkeyhint="search"></label>
    <p class="sh-countline" id="shCount" aria-live="polite"></p><div class="sh-rows" id="shRows"></div>${draftNote}</div>`;
  window.scrollTo(0, 0);
  const row = v => { const g = d.group[v.g], e = v.e && d.byId[v.e];
    const go = e ? `<a href="#${s}/e/${e.id}">الجواب${I.chev}</a>` : v.x && K.SEC[v.x] ? `<a href="#${v.x}/e/${v.xid}">الجواب في «${esc(K.SEC[v.x].t)}»${I.chev}</a>` : '';
    return `<div class="sh-row" style="${hue(g.h)}"><span class="sh-row-w">«${esc(v.w)}» <small>سورة ${all.names[v.s - 1]} · ${ayahLabel(String(v.a))}</small></span><p>${esc(v.d)}</p><div class="sh-row-go"><span class="sh-row-g"><i></i>${esc(g.t)}</span>${go}</div></div>`; };
  const apply = () => {
    const w = fold(f.q.trim());
    const list = all.items.filter(v => (!f.g || v.g === f.g) && (!w || fold(v.w + ' ' + v.d + ' ' + all.names[v.s - 1]).includes(w)));
    $('shCount').textContent = `${AR(list.length)} شبهة`;
    $('shRows').innerHTML = list.length ? list.map(row).join('') : '<div class="x-empty"><p>ما فيه شي بهالاختيار. جرّب غيره.</p></div>';
    if (!still()) [...$('shRows').children].slice(0, 10).forEach((c, k) => c.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: k * 25, fill: 'backwards' }));
  };
  K.root().querySelectorAll('.sh-tabs button').forEach(b => b.onclick = () => { f.g = b.dataset.g; K.root().querySelectorAll('.sh-tabs button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); apply(); });
  let qt = 0; $('shQ').oninput = ev => { clearTimeout(qt); qt = setTimeout(() => { f.q = ev.target.value; apply(); }, 180); };
  apply();
}
return {};
})();
