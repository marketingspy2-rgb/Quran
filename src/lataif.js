// لطائف القرآن: short notes that open up the meaning of a verse (why this word, why this order, why the verse ends so...).
// Draws everything inside <section id="lataif">. Routes: #lataif, #lataif/t/<type>, #lataif/s/<surah>, #lataif/p/<page>,
// #lataif/surahs, #lataif/saved, #lataif/l/<id>. The index and the notes are fetched when the section is first opened;
// what the reader read and saved is kept on this device only.
const LATAIF = (() => {
'use strict';
const D = LATAIF_DATA; // { total, pages, types: [{k,t,d,h}], surahs: [count by surah number], names: [...] }
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TASHKEEL = /[ً-ْٰ]/;
const TYPE = Object.fromEntries(D.types.map((t, i) => [t.k, Object.assign(t, { i })]));
const name = s => D.names[s - 1];
const many = (n, one, two, few, lots) => n === 1 ? one : n === 2 ? two : n <= 10 ? AR(n) + ' ' + few : AR(n) + ' ' + lots;
const count = n => many(n, 'لطيفة', 'لطيفتين', 'لطائف', 'لطيفة');
const ayahLabel = a => {
  const [f, t] = String(a).split('-').map(Number);
  if (!t) return 'الآية ' + AR(f);
  return t === f + 1 ? `الآيتان ${AR(f)} و${AR(t)}` : `الآيات ${AR(f)} إلى ${AR(t)}`;
};
const refShort = e => `${name(e.s)} ${AR(e.a)}`;

// ---------- saved state (this device only) ----------
const KEY = 'qisas-lataif-v1';
const st = { read: {}, saved: [] };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const saveNow = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
addEventListener('pagehide', saveNow);
const isRead = id => !!st.read[id];
const isSaved = id => st.saved.includes(id);

// ---------- content ----------
// index.json: [[id, surah, ayah, page, typeIndex, title, quote], ...] in mushaf order. s/<n>.json: notes of one surah by id.
let INDEX = null, byId = {}, idxP = null;
function loadIndex() {
  if (!idxP) {
    idxP = fetch(`lataif/index.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(rows => {
      INDEX = rows.map((r, n) => ({ id: r[0], s: r[1], a: r[2], p: r[3], pe: r[7] || r[3], t: D.types[r[4]].k, title: r[5], q: r[6], n }));
      byId = Object.fromEntries(INDEX.map(e => [e.id, e]));
      return INDEX;
    }).catch(e => { idxP = null; throw e; });
  }
  return idxP;
}
const notes = {};
function loadSurah(s) {
  if (!notes[s]) notes[s] = fetch(`lataif/s/${s}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete notes[s]; throw e; });
  return notes[s];
}

// «…» with tashkeel is Quran text: colour it like the verses in the stories.
const prose = t => esc(t).replace(/«([^»]*)»/g, (m, q) => TASHKEEL.test(q) ? `<span class="lt-v">«${q}»</span>` : m);
const paras = t => t.split(/\n\n+/).map(p => `<p>${prose(p)}</p>`).join('');

// ---------- icons ----------
const I = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4h11v16l-5.5-4-5.5 4z"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 13v6h14v-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5h5.5A2.5 2.5 0 0113 7v13a2 2 0 00-2-2H5zM19 4.5h-5.5A2.5 2.5 0 0011 7v13a2 2 0 012-2h6z"/></svg>',
  page: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3.5h7.5L19 8v12.5H7z"/><path d="M14 3.5V8h5M10 12.5h6M10 16h6"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/></svg>',
  // one per type
  kalima: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 6.5A2.5 2.5 0 017 4h10a2.5 2.5 0 012.5 2.5v7A2.5 2.5 0 0117 16h-6l-4.5 4v-4h0A2.5 2.5 0 014.5 13.5z"/><path d="M9 10h6"/></svg>',
  taqdim: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v15M4 16l3 3 3-3M17 20V5M14 8l3-3 3 3"/></svg>',
  khitam: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.6"/></svg>',
  mutashabih: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="6" width="10.5" height="12" rx="2.5"/><rect x="10" y="6" width="10.5" height="12" rx="2.5"/></svg>',
  sabab: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
  nahw: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 14.5l5-5M8 11l-2 2a3.5 3.5 0 005 5l2-2M16 13l2-2a3.5 3.5 0 00-5-5l-2 2"/></svg>',
  hadhf: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="7" width="16" height="10" rx="2.5" stroke-dasharray="3 2.6"/><path d="M10 12h4"/></svg>',
  amthal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V10M12 10c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6zM12 13c0-3-2.2-5-5-5 0 3 2.2 5 5 5z"/></svg>',
  asila: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9a3 3 0 115 2.2c-1.2.8-2 1.5-2 2.8"/><circle cx="12" cy="17.5" r=".6"/><circle cx="12" cy="12" r="9"/></svg>',
  nida: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11"/></svg>',
  ifrad: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="2.5"/><circle cx="15" cy="8" r="2.2"/><circle cx="19" cy="14" r="2.2"/><circle cx="14" cy="16.5" r="2.2"/></svg>',
  iltifat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 18V10a4 4 0 014-4h10M15 2.5L19 6l-4 3.5"/></svg>',
  arqam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4L7 20M17 4l-2 16M4.5 9h15M4 15h15"/></svg>',
  hawass: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  hiwar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5.5h11v7h-6l-3.5 3v-3h-1.5z"/><path d="M14.5 9.5h6v7H19v3l-3.5-3h-4v-4"/></svg>',
  qasam: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
  taswir: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 16l5-5 4 4 2.5-2.5 5.5 5.5"/><circle cx="15.5" cy="9" r="1.5"/></svg>',
  siyaq: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="17" r="2.2"/><circle cx="18" cy="7" r="2.2"/><path d="M8 16c5-1 3-8 8-9"/></svg>',
};
const tIcon = k => I[k] || I.spark;
const hue = k => `--h:${TYPE[k].h}`;

// ---------- pieces ----------
function item(e, opts = {}) {
  const t = TYPE[e.t];
  return `<a class="lt-item${isRead(e.id) ? ' read' : ''}" href="#lataif/l/${e.id}" style="${hue(e.t)}">
    <span class="lt-item-ic">${tIcon(e.t)}</span>
    <span class="lt-item-in">
      <span class="lt-item-k">${t.t}${opts.noRef ? '' : ` · ${refShort(e)}`}</span>
      <span class="lt-item-t">${esc(e.title)}</span>
      <span class="lt-item-q">${esc(e.q)}</span>
    </span>${isSaved(e.id) ? `<span class="lt-item-saved" aria-label="محفوظة">${I.save}</span>` : ''}
  </a>`;
}
const head = (title, sub, back = '#lataif') => `<div class="lt-top"><a class="round" href="${back}" aria-label="رجوع">${I.back}</a></div>
  <h1 class="lt-h1">${title}</h1>${sub ? `<p class="lt-sub">${sub}</p>` : ''}`;
const loading = () => '<div class="lt-loading" aria-live="polite"><i></i><i></i><i></i></div>';
const failed = () => `<div class="lt-empty"><p>ما قدرنا نجيب اللطائف. تأكد من النت وجرّب مرة ثانية.</p><button class="btn ghost small" type="button" onclick="location.reload()">جرّب مرة ثانية</button></div>`;

// The note of the day: the same for everyone on a given date, skipping ones you already read when possible.
function todays() {
  const d = new Date(); const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  const start = (day * 7919) % INDEX.length;
  for (let k = 0; k < INDEX.length; k++) { const e = INDEX[(start + k * 37) % INDEX.length]; if (!isRead(e.id)) return e; }
  return INDEX[start];
}

// ---------- screens ----------
let root;
function homeScreen() {
  const e = todays();
  const read = Object.keys(st.read).filter(id => byId[id]).length;
  const pct = Math.round(read / INDEX.length * 100);
  const saved = st.saved.filter(id => byId[id]);
  root.innerHTML = `
    <div class="lt-hello"><p class="lt-kick">${I.spark}لطائف القرآن</p>
      <h1 class="lt-h1 big">تفاصيل صغيرة تفتح لك الآية</h1>
      <p class="lt-sub">ليش هالكلمة بالذات؟ ليش تقدّم هذا وتأخّر ذاك؟ ليش ختمت الآية بهالاسمين؟ ${count(INDEX.length)} من كتب التفسير، بكلام بسيط، ولكل صفحة من المصحف نصيب.</p>
    </div>
    <a class="lt-today" href="#lataif/l/${e.id}" style="${hue(e.t)}">
      ${artSVG(e.s)}<span class="lt-today-shade"></span>
      <span class="lt-today-in">
        <span class="pill">${tIcon(e.t)}لطيفة اليوم · ${TYPE[e.t].t}</span>
        <span class="lt-today-q">${esc(e.q)}</span>
        <span class="lt-today-t">${esc(e.title)}</span>
        <span class="lt-today-s">سورة ${name(e.s)} · ${ayahLabel(e.a)}</span>
      </span>
    </a>
    <label class="lt-search">${I.search}<input id="ltQ" type="search" placeholder="دوّر: كلمة، سورة، أو فكرة" autocomplete="off" enterkeyhint="search"></label>
    <div id="ltRes"></div>
    <div id="ltMain">
      <div class="lt-progress"><span class="lt-ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface2)" stroke-width="4"/><circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--brand)" stroke-width="4" stroke-linecap="round" stroke-dasharray="97.4" stroke-dashoffset="${(97.4 * (1 - read / INDEX.length)).toFixed(1)}"/></svg><b>${AR(pct)}٪</b></span>
        <span><b>${read ? `قرأت ${count(read)}` : 'ما بدأت للحين'}</b><small>${read ? `باقي ${AR(INDEX.length - read)}، على راحتك` : 'ابدأ بلطيفة اليوم، أو اختر نوع يشدّك'}</small></span>
        ${saved.length ? `<a class="lt-saved-link" href="#lataif/saved">${I.save}${AR(saved.length)}</a>` : ''}
      </div>
      <h2 class="lt-h2">اختر من وين تبدأ</h2>
      <div class="lt-types">${D.types.filter(t => INDEX.some(x => x.t === t.k)).map(t => `<a class="lt-type" href="#lataif/t/${t.k}" style="--h:${t.h}">
        <span class="lt-type-ic">${tIcon(t.k)}</span><span class="lt-type-t">${t.t}</span><span class="lt-type-d">${t.d}</span><span class="lt-type-n">${AR(INDEX.filter(x => x.t === t.k).length)}</span></a>`).join('')}</div>
      <h2 class="lt-h2">امشِ مع المصحف</h2>
      <div class="lt-ways">
        <a class="lt-way" href="#lataif/surahs">${I.book}<span><b>سورة سورة</b><small>${AR(D.surahs.filter(Boolean).length)} سورة، اختر وحدة</small></span>${I.chev}</a>
        <form class="lt-way lt-jump" id="ltJump">${I.page}<span><b>صفحة كم؟</b><small>من ١ إلى ٦٠٤ في مصحف المدينة</small></span>
          <input id="ltPg" inputmode="numeric" maxlength="3" placeholder="٢٤٥" aria-label="رقم الصفحة"><button class="btn primary small" type="submit">روح</button></form>
      </div>
      <p class="lt-note">هذي مسودة، ولسه ما راجعها مختص شرعي. تحت كل لطيفة اسم الكتاب اللي أخذناها منه ونص كلامه.</p>
    </div>`;
  const q = $('ltQ');
  q.oninput = () => search(q.value);
  $('ltJump').onsubmit = ev => {
    ev.preventDefault();
    const n = parseInt($('ltPg').value.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)), 10);
    if (n >= 1 && n <= 604) location.hash = 'lataif/p/' + n; else ctx.toast('اكتب رقم صفحة من ١ إلى ٦٠٤');
  };
}
const fold = t => String(t).replace(/[ً-ْٰـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
function search(v) {
  const w = fold(v.trim());
  $('ltMain').hidden = !!w;
  if (!w) { $('ltRes').innerHTML = ''; return; }
  const hits = INDEX.filter(e => fold(e.title + ' ' + e.q + ' ' + name(e.s) + ' ' + TYPE[e.t].t).includes(w)).slice(0, 60);
  $('ltRes').innerHTML = hits.length ? `<p class="lt-count">${hits.length >= 60 ? 'أول ٦٠ نتيجة' : count(hits.length)}</p><div class="lt-list">${hits.map(e => item(e)).join('')}</div>`
    : '<div class="lt-empty"><p>ما لقينا شي بهالكلمة. جرّب كلمة ثانية أو اسم سورة.</p></div>';
}

function typeScreen(k) {
  const t = TYPE[k]; if (!t) return notFound();
  const list = INDEX.filter(e => e.t === k);
  root.innerHTML = `<div style="${hue(k)}">${head(`<span class="lt-h1-ic">${tIcon(k)}</span>${t.t}`, `${t.d}. ${count(list.length)} بترتيب المصحف.`)}
    <div class="lt-list">${list.map(e => item(e)).join('')}</div></div>`;
}

function surahsScreen() {
  root.innerHTML = head('سورة سورة', 'كل سورة ولطائفها. الرقم الصغير عدد اللطائف.') +
    `<div class="lt-surahs">${D.names.map((n, i) => D.surahs[i] ? `<a class="lt-surah" href="#lataif/s/${i + 1}"><span class="lt-surah-art">${artSVG(i + 1)}</span><span class="lt-surah-n">${n}</span><span class="lt-surah-c">${AR(D.surahs[i])}</span></a>` : '').join('')}</div>`;
}

function surahScreen(s) {
  const list = INDEX.filter(e => e.s === s);
  if (!list.length) return notFound();
  const story = ctx.storyOf(s);
  // grouped by mushaf page, so the reader can follow along with their own mushaf
  const pages = [...new Set(list.map(e => e.p))];
  root.innerHTML = head(`سورة ${name(s)}`, `${count(list.length)} في ${pages.length === 1 ? 'صفحة وحدة' : many(pages.length, 'صفحة', 'صفحتين', 'صفحات', 'صفحة')}.`, '#lataif/surahs') +
    (story ? `<a class="lt-story" href="#${story.slug}">${I.book}<span>اقرأ قصة سورة ${name(s)} كاملة</span>${I.chev}</a>` : '') +
    pages.map(p => `<h2 class="lt-pg-h"><a href="#lataif/p/${p}">صفحة ${AR(p)}</a></h2><div class="lt-list">${list.filter(e => e.p === p).map(e => item(e, { noRef: false })).join('')}</div>`).join('') +
    surahNav(s);
}
function surahNav(s) {
  let prev = s - 1; while (prev >= 1 && !D.surahs[prev - 1]) prev--;
  let next = s + 1; while (next <= 114 && !D.surahs[next - 1]) next++;
  return `<div class="lt-pager">${prev >= 1 ? `<a class="btn ghost small" href="#lataif/s/${prev}">${I.back}${name(prev)}</a>` : '<span></span>'}${next <= 114 ? `<a class="btn ghost small" href="#lataif/s/${next}">${name(next)}${I.next}</a>` : '<span></span>'}</div>`;
}

const onPage = (e, p) => e.p <= p && p <= e.pe; // a note on a verse range shows on every page it touches

function pageScreen(p) {
  if (!(p >= 1 && p <= 604)) return notFound();
  const list = INDEX.filter(e => onPage(e, p));
  const ss = [...new Set(list.map(e => e.s))];
  root.innerHTML = head(`صفحة ${AR(p)}`, list.length ? `${ss.map(s => 'سورة ' + name(s)).join(' و')} · ${count(list.length)}` : 'ما فيه لطائف لهالصفحة للحين.') +
    `<div class="lt-pg-strip">${pageStrip(p)}</div>` +
    `<div class="lt-list">${list.map(e => item(e)).join('')}</div>` +
    `<div class="lt-pager">${p > 1 ? `<a class="btn ghost small" href="#lataif/p/${p - 1}">${I.back}صفحة ${AR(p - 1)}</a>` : '<span></span>'}${p < 604 ? `<a class="btn ghost small" href="#lataif/p/${p + 1}">صفحة ${AR(p + 1)}${I.next}</a>` : '<span></span>'}</div>`;
  const on = root.querySelector('.lt-pg-strip .on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function pageStrip(p) {
  const from = Math.max(1, p - 6), to = Math.min(604, p + 6); let h = '';
  for (let k = from; k <= to; k++) h += `<a href="#lataif/p/${k}" class="${k === p ? 'on' : ''}${INDEX.some(e => onPage(e, k) && !isRead(e.id)) ? '' : ' done'}">${AR(k)}</a>`;
  return h;
}

function savedScreen() {
  const list = st.saved.map(id => byId[id]).filter(Boolean);
  root.innerHTML = head('محفوظاتك', list.length ? `${count(list.length)} حفظتها عشان ترجع لها.` : '') +
    (list.length ? `<div class="lt-list">${list.map(e => item(e)).join('')}</div>` : '<div class="lt-empty"><p>ما حفظت شي للحين. اضغط زر الحفظ تحت أي لطيفة تعجبك.</p></div>');
}

let from = '#lataif';
async function noteScreen(id) {
  const e = byId[id]; if (!e) return notFound();
  root.innerHTML = head('', '', from) + loading();
  let x;
  try { x = (await loadSurah(e.s))[id]; } catch (err) { root.innerHTML = head('', '', from) + failed(); return; }
  if (!x || location.hash.slice(1) !== 'lataif/l/' + id) return;
  const t = TYPE[e.t];
  const next = INDEX[e.n + 1], prev = INDEX[e.n - 1];
  const story = ctx.storyOf(e.s);
  root.innerHTML = `<article class="lt-note-v" style="${hue(e.t)}">
    <div class="lt-top"><a class="round" href="${from}" aria-label="رجوع">${I.back}</a>
      <span class="lt-top-act"><button class="round" id="ltSave" type="button" aria-pressed="${isSaved(id)}" aria-label="احفظ">${I.save}</button><button class="round" id="ltShare" type="button" aria-label="شارك">${I.share}</button></span></div>
    <a class="lt-kind" href="#lataif/t/${e.t}">${tIcon(e.t)}${t.t}</a>
    <h1 class="lt-title">${prose(x.title)}</h1>
    <figure class="lt-verse"><blockquote>${esc(x.quote)}</blockquote>
      <figcaption><a href="#lataif/s/${e.s}">سورة ${name(e.s)}</a> · ${ayahLabel(e.a)} · <a href="#lataif/p/${e.p}">صفحة ${AR(e.p)}</a></figcaption></figure>
    ${x.pair ? `<figure class="lt-verse pair"><span class="lt-pair-k">وقارنها مع</span><blockquote>${esc(x.pair.quote)}</blockquote><figcaption>سورة ${name(x.pair.s)} · ${ayahLabel(x.pair.a)}</figcaption></figure>` : ''}
    <div class="lt-body">${paras(x.body)}</div>
    <details class="lt-src"><summary>${I.book}<span>من وين أخذناها؟ <b>${[...new Set(x.src.map(s => s.n))].map(esc).join('، و')}</b></span></summary>
      ${x.src.map(s => `<p class="lt-src-q"><b>${esc(s.n)}</b>«${esc(s.q)}»</p>`).join('')}
      <p class="lt-src-note">هذا نص كلامهم كما هو في الكتاب، وفوق شرحناه بكلامنا. المحتوى مسودة وما راجعه مختص شرعي للحين.</p></details>
    <div class="lt-after">
      ${next ? `<a class="lt-next" href="#lataif/l/${next.id}" style="${hue(next.t)}"><span class="lt-next-k">اللي بعدها في المصحف · ${TYPE[next.t].t}</span><span class="lt-next-t">${esc(next.title)}</span><span class="lt-next-s">${refShort(next)}</span>${I.chev}</a>` : '<p class="lt-sub">وهذي آخر لطيفة في المصحف.</p>'}
      <div class="lt-pager">${prev ? `<a class="btn ghost small" href="#lataif/l/${prev.id}">${I.back}اللي قبلها</a>` : '<span></span>'}${story ? `<a class="btn ghost small" href="#${story.slug}">قصة السورة</a>` : ''}</div>
    </div></article>`;
  if (!isRead(id)) {
    st.read[id] = 1; save();
    const n = Object.keys(st.read).length;
    if (n === 1 || n % 50 === 0) setTimeout(() => { ctx.toast(n === 1 ? 'أول لطيفة! كمّل على راحتك' : `قرأت ${count(n)}، ما شاء الله`); if (n > 1) ctx.confetti(['#E4572E', '#FFB547', '#5B8DEF', '#2EC4B6', '#B57CF2']); }, 900);
  }
  $('ltSave').onclick = () => {
    const on = !isSaved(id);
    st.saved = on ? [id, ...st.saved] : st.saved.filter(k => k !== id); save();
    $('ltSave').setAttribute('aria-pressed', String(on));
    ctx.toast(on ? 'حفظناها لك' : 'شلناها من محفوظاتك');
  };
  $('ltShare').onclick = async () => {
    const text = `${x.title}\n«${x.quote}» (${name(e.s)} ${e.a})\n\n${x.body}\n\nالمصدر: ${[...new Set(x.src.map(s => s.n))].join('، ')}`;
    if (typeof SHARE !== 'undefined') return SHARE.open({ k: 'note', label: 'لطيفة · ' + t.t, title: x.title, text: SHARE.excerpt(x.body), at: { s: e.s, a: e.a, q: x.quote }, num: e.s, link: 'lataif/l/' + id, src: [...new Set(x.src.map(s => s.n))].join('، '), id: 'l' + id, plain: { title: x.title, text } });
    try { if (navigator.share) await navigator.share({ title: x.title, text }); else { await navigator.clipboard.writeText(text); ctx.toast('نسخناها، الصقها وين ما تبي'); } } catch (err) {}
  };
}

function notFound() { root.innerHTML = head('ما لقيناها', 'يمكن الرابط قديم.') + `<a class="btn primary" href="#lataif">لطائف القرآن</a>`; }

// ---------- glue ----------
let ctx = { confetti: () => {}, toast: () => {}, storyOf: () => null };
const owns = h => h === 'lataif' || h.startsWith('lataif/');
async function show(h, c) {
  ctx = Object.assign(ctx, c || {});
  root = $('lataif');
  const parts = h.split('/');
  if (parts[1] !== 'l') from = '#' + h;
  if (!INDEX) {
    root.innerHTML = loading();
    try { await loadIndex(); } catch (e) { root.innerHTML = failed(); return; }
    if (decodeURIComponent(location.hash.slice(1)) !== h) return;
  }
  if (parts[1] === 't') typeScreen(parts[2]);
  else if (parts[1] === 's') surahScreen(+parts[2]);
  else if (parts[1] === 'p') pageScreen(+parts[2]);
  else if (parts[1] === 'surahs') surahsScreen();
  else if (parts[1] === 'saved') savedScreen();
  else if (parts[1] === 'l') await noteScreen(parts[2]);
  else homeScreen();
  document.title = 'لطائف القرآن';
}
// Card on the home screen.
function home(el) {
  if (!el) return;
  el.innerHTML = `<span class="lt-home-ic">${I.spark}</span><span class="lt-home-in"><span class="lt-home-k">لطائف القرآن</span><span class="lt-home-t">ليش هالكلمة بالذات؟</span><span class="lt-home-s">${count(D.total)} تفتح لك معاني الآيات</span></span>${I.chev}`;
}
// Link shown on a surah's story cover, when that surah has notes.
const chip = s => D.surahs[s - 1] ? `<a class="pill lt-chip" href="#lataif/s/${s}">${I.spark}لطائف السورة · ${AR(D.surahs[s - 1])}</a>` : '';
return { owns, show, home, chip };
})();
