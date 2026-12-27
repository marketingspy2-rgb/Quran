// The platform settings that the admin sets from the control panel (qisas-admin /control).
// The Worker puts them into the page as it is served (var SITE_CFG = {...}); with no settings everything shows.
// - sections: { <id>: { s: 'off' | 'soon', d: 'date text' } }: off hides a section everywhere (its card, links to it,
//   search results, and any text marked data-sec="<id>", such as its line on the «من نحن» page); soon hides the same
//   but keeps its card, with a «قريبًا» badge. Opening a soon one shows a calm «coming soon» screen; an old link to an
//   off one only says the section is not available, without naming it.
//   A section with an opening time is dropped from the list by the Worker once that time passes.
// - doors / order: the order of the six doors and of the sections inside them.
// - surahs.hidden: surah numbers taken out of the app until they are published (never all of them).
// - banner: one line on the home screen.
// Runs before app.js (it trims STORIES before the app indexes them).
const PLATFORM = (() => {
'use strict';
const cfg = typeof SITE_CFG !== 'undefined' && SITE_CFG && typeof SITE_CFG === 'object' ? SITE_CFG : {};
const EN = document.documentElement.lang !== 'ar'; // every translated edition shows the English texts of the panel
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ID = /^[a-z0-9-]{1,40}$/;

// ---------- sections ----------
const secs = Object.assign({}, cfg.sections && typeof cfg.sections === 'object' ? cfg.sections : {});
// A language whose sections are not translated yet (the build lists them in LANG_OFF): they stay off in it.
if (typeof LANG_OFF !== 'undefined') for (const id of LANG_OFF) secs[id] = { s: 'off' };
const ALIAS = { p: 'prophets', fasl: 'teacher' };
const ULUM = new Set((typeof EXTRA !== 'undefined' ? EXTRA.hub : []).filter(x => x.ulum).map(x => x.id));
function secOf(h) {
  const seg = String(h || '').replace(/^#/, '').split('/')[0];
  return ALIAS[seg] || (ULUM.has(seg) ? 'ulum' : seg);
}
const state = id => { const x = secs[id]; return x && (x.s === 'off' || x.s === 'soon') ? x.s : 'on'; };
const soonDate = id => (secs[id] && typeof secs[id].d === 'string' ? secs[id].d : '').slice(0, 60);

// ---------- surahs ----------
const hidNums = new Set(((cfg.surahs && cfg.surahs.hidden) || []).map(Number));
const hidSlugs = new Set();
// Never take out every story: the app needs at least one to stand on.
if (hidNums.size && typeof STORIES !== 'undefined' && STORIES.some(s => !hidNums.has(s.num))) {
  for (let i = STORIES.length - 1; i >= 0; i--) if (hidNums.has(STORIES[i].num)) { hidSlugs.add(STORIES[i].slug); STORIES.splice(i, 1); }
}
// «مع المصحف»: the mushaf pages filed under a hidden surah go too.
if (hidNums.size && typeof MUSHAF !== 'undefined' && Array.isArray(MUSHAF)) {
  for (let i = MUSHAF.length - 1; i >= 0; i--) if (hidNums.has(MUSHAF[i].num)) { hidSlugs.add(MUSHAF[i].slug); MUSHAF.splice(i, 1); }
}

// What a link points at, if it is closed: { kind: 'sec', id } or { kind: 'story' } or null.
function blocked(h) {
  h = String(h || '').replace(/^#/, '');
  if (hidSlugs.has(h)) return { kind: 'story' };
  const id = secOf(h);
  return id && state(id) !== 'on' ? { kind: 'sec', id, soon: state(id) === 'soon' } : null;
}

// Links anywhere in the app that lead to a closed place are hidden with one stylesheet, so sections that draw
// their screens later need no changes. A «قريبًا» card on the sections screen (.site-keep) stays. Text that only
// speaks of one section (data-sec="<id>" in content/site.json) goes with it.
{
  const keys = [];
  for (const id of Object.keys(secs)) {
    if (!ID.test(id) || state(id) === 'on') continue;
    keys.push(id, ...Object.keys(ALIAS).filter(a => ALIAS[a] === id), ...(id === 'ulum' ? [...ULUM] : []));
  }
  const sel = keys.flatMap(k => [`a[href="#${k}"]:not(.site-keep)`, `a[href^="#${k}/"]:not(.site-keep)`, `[data-sec="${k}"]`])
    .concat([...hidSlugs].filter(s => ID.test(s)).map(s => `a[href="#${s}"]`));
  if (sel.length) {
    const st = document.createElement('style');
    st.textContent = sel.join(',') + '{display:none!important}';
    document.head.appendChild(st);
  }
}

// Order the doors (DOORS rows are [id, title, lead, [sections]]) and the sections in them, as the panel set it.
const rankIn = (list, k) => { const i = list.indexOf(k); return i < 0 ? 1e6 : i; };
function arrange(doors) {
  const dOrder = Array.isArray(cfg.doors) ? cfg.doors : [], sOrder = Array.isArray(cfg.order) ? cfg.order : [];
  if (dOrder.length) doors.sort((a, b) => rankIn(dOrder, a[0]) - rankIn(dOrder, b[0]));
  if (sOrder.length) doors.forEach(d => d[3].sort((a, b) => rankIn(sOrder, a) - rankIn(sOrder, b)));
  return doors;
}
const badge = id => state(id) === 'soon' ? `<span class="site-soon">قريبًا${soonDate(id) ? ' · ' + esc(soonDate(id)) : ''}</span>` : '';

// ---------- home banner ----------
const BKEY = 'qisas-banner-off';
function banner(el) {
  const b = cfg.banner;
  if (!el) return;
  const text = b && b.on && String((EN ? b.textEn : b.text) || '').trim();
  let off = ''; try { off = localStorage.getItem(BKEY) || ''; } catch (e) {}
  if (!text || off === String(b.id || '')) { el.hidden = true; el.innerHTML = ''; return; }
  const link = b.link && /^(#[a-z0-9/-]*|https:\/\/[^\s"]+)$/i.test(b.link) && !blocked(b.link) ? b.link : '';
  const linkText = String((EN ? b.linkTextEn : b.linkText) || '').trim();
  el.hidden = false;
  el.className = 'site-banner tone-' + (['news', 'calm', 'warn'].includes(b.tone) ? b.tone : 'news');
  el.innerHTML = `<p>${esc(text)}${link && linkText ? ` <a href="${esc(link)}"${link[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${esc(linkText)}</a>` : ''}</p><button type="button" class="site-x" aria-label="سكّر">×</button>`;
  el.querySelector('.site-x').onclick = () => { try { localStorage.setItem(BKEY, String(b.id || '')); } catch (e) {} el.hidden = true; };
}

// ---------- «coming soon» ----------
function soon(el, h, name) {
  const b = blocked(h) || {};
  const story = b.kind === 'story';
  const d = b.id ? soonDate(b.id) : '';
  // A section switched off is gone for now, not on its way: an old link to it says only that, and does not name it.
  const gone = b.kind === 'sec' && !b.soon;
  el.innerHTML = `<div class="site-soonpage">${gone ? '' : '<span class="site-soonic" aria-hidden="true">✦</span>'}
    <h1>${gone ? 'هذا القسم غير متاح حاليًا' : story ? 'هالقصة جاية قريب' : name ? esc(name) + ' جاي قريب' : 'هالقسم جاي قريب'}</h1>
    ${gone ? '' : `<p>${story ? 'نراجعها الحين قبل ما ننشرها، وبتنزل في التطبيق أول ما تجهز.' : 'نراجع محتواه الحين قبل ما ننشره.'}${d ? ` موعده: <b>${esc(d)}</b>.` : ''}</p>`}
    <a class="btn primary" href="#home">ارجع للرئيسية</a> <a class="btn ghost" href="#library">كل القصص</a></div>`;
  document.title = gone ? 'قصص السور' : 'قريبًا · قصص السور';
}

return { cfg, state, blocked, secOf, arrange, badge, banner, soon };
})();
