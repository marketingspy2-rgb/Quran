// «لماذا؟ أسئلة وأجوبتها» (scripts/limadha.mjs), drawn by the second-wave engine (src/extra.js) through EXTRA.UI.
// The home explains the three grades of an answer (ثابت بالنص، اجتهاد العلماء، ما ندري) with their counts, lets the
// reader show one grade only, and lists the shelves; every card carries its grade. An entry opens with its grade and
// «فكّر قبل ما تكمل», and ends with «الجواب باختصار» (copied in one tap) and the places in the app that tell more.
// Motion is gentle and stops under prefers-reduced-motion.
const LIMADHA = (() => {
'use strict';
if (typeof EXTRA === 'undefined') return {};
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, hue, hero, searchBox, savedLink, draftNote, isRead, I } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const LINE = { th: 'الجواب في آية أو حديث صحيح صريح', ij: 'ما فيه نص صريح، وهذا اللي تأمله العلماء', md: 'ما فيه جواب ثابت، والسكوت نفسه درس' };
const ic = {
  th: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  ij: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.6h5v-.6c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  md: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 1 1 3.4 2.2c-.7.3-1.1.9-1.1 1.6v.5"/><circle cx="12" cy="16.8" r=".6"/></svg>',
  think: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2v.6h5v-.6c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>',
  short: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h12M12 7l5 5-5 5"/><path d="M20 5v14"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="11.5" height="12" rx="2"/><path d="M5 15.5V5.5a1.5 1.5 0 0 1 1.5-1.5H15"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
};
const badge = (d, g) => g ? `<span class="lm-g" data-g="${g}">${ic[g]}${esc((d.gn || {})[g] || g)}</span>` : '';
let pick = ''; // the grade picked on the home, kept while the app is open

function card(s, d, e, i) {
  return `<a class="lm-card${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" data-g="${e.grade || ''}" style="--i:${Math.min(i, 14)}">
    <b>${prose(e.t)}</b><small>${esc(e.h)}</small>${badge(d, e.grade)}</a>`;
}

UI.limadha = {
  home(s, d) {
    const read = d.items.filter(e => isRead(s, e.id)).length, gr = d.grades || {};
    const asked = d.items.filter(e => e.grade).length;
    let i = 0;
    const shelf = ([k]) => { const list = d.items.filter(e => e.g === k); if (!list.length) return ''; const g = d.group[k];
      return `<section class="lm-shelf" data-g="${k}" style="${hue(g.h)}"><h2 class="x-h2" id="xg-${k}"><i aria-hidden="true"></i>${esc(g.t)}<small>${esc(g.line)}</small></h2>
        <div class="lm-cards">${list.map(e => card(s, d, e, i++)).join('')}</div></section>`; };
    return `${hero(s, d).replace(/<span class="pill">[^<]*<\/span>/, `<span class="pill">${read ? `قرأت ${AR(read)} من ${AR(d.items.length)}` : `${AR(asked)} سؤال`}</span>`)}
      <p class="x-sub lm-intro">ليش عيسى عليه السلام هو اللي ينزل آخر الزمان؟ ليش مريم الوحيدة اللي انذكر اسمها؟ ليش «اقرأ» أول ما نزل؟ أسئلة تمر في البال وأنت تقرأ، وهنا جوابها من الآية والحديث وكلام العلماء. وكل جواب مكتوب عليه وش قوته، عشان تعرف وش الثابت ووش الاجتهاد ووش اللي ما نعرفه.</p>
      <div class="lm-legend" role="group" aria-label="درجة الجواب"><button type="button" data-g="" aria-pressed="${!pick}"><b>الكل</b><small>${AR(asked)} سؤال</small></button>${Object.keys(LINE).filter(g => gr[g]).map(g => `<button type="button" data-g="${g}" aria-pressed="${pick === g}">${badge(d, g)}<small>${esc(LINE[g])}</small><span class="lm-n">${AR(gr[g])}</span></button>`).join('')}</div>
      ${searchBox()}<div id="xMain">
      ${d.groups.map(shelf).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const apply = () => {
      K.root().querySelectorAll('.lm-legend button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === pick)));
      K.root().querySelectorAll('.lm-card').forEach(c => { c.hidden = !!pick && c.dataset.g !== pick; });
      K.root().querySelectorAll('.lm-shelf').forEach(x => { x.hidden = !x.querySelector('.lm-card:not([hidden])'); });
    };
    K.root().querySelectorAll('.lm-legend button').forEach(b => b.onclick = () => { pick = b.dataset.g; apply(); });
    apply();
  },
  head(s, d, e) {
    if (!e.grade) return '';
    return `<div class="lm-grade" data-g="${e.grade}">${badge(d, e.grade)}<small>${esc(LINE[e.grade])}</small></div>`;
  },
  mid(s, d, e) {
    if (!e.fakkir) return '';
    return `<div class="lm-fakkir"><span class="lm-k">${ic.think}فكّر قبل ما تكمل</span><p>${prose(e.fakkir)}</p><button class="btn ghost small" type="button" id="lmGo">فكّرت، خلنا نشوف الجواب${I.chev}</button></div>`;
  },
  after(s, d, e) {
    const go = e.go || [];
    return `${e.jawab ? `<div class="lm-jawab"><span class="lm-k">${ic.short}الجواب باختصار</span><p>${prose(e.jawab)}</p><button class="btn ghost small" type="button" id="lmCopy">${ic.copy}انسخ الجواب</button></div>` : ''}
      ${go.length ? `<div class="lm-go"><span class="lm-k">${ic.link}${e.tier === 'gate' ? 'القصة كاملة في' : 'يكمّل الموضوع'}</span>${go.map(g => `<a href="#${g.h}"><small>${esc(g.x ? (K.SEC[g.x] || {}).t || '' : g.w)}</small><b>${prose(g.t)}</b>${I.chev}</a>`).join('')}</div>` : ''}`;
  },
  wireEntry(s, d, e) {
    const go = $('lmGo');
    if (go) go.onclick = () => { const b = K.root().querySelector('.x-body'); if (!b) return; b.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
      if (!still()) b.animate([{ backgroundColor: 'var(--x-soft)' }, { backgroundColor: 'transparent' }], { duration: 1400 }); };
    const cp = $('lmCopy');
    if (cp) cp.onclick = async () => {
      const text = `${e.t}\n\n${e.jawab}\n\n${location.origin}${location.pathname}#${s}/e/${e.id}`;
      try { await navigator.clipboard.writeText(text); K.ctx().toast('نسخناه، أرسله لمن تبي'); } catch (err) { K.ctx().toast('ما قدرنا ننسخ، جرّب مرة ثانية'); }
    };
  },
};
return {};
})();
