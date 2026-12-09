// The guided layer for a visitor (رحلة الزائر): one question on the home screen («وش تحتاج اليوم؟») that sends
// the reader somewhere useful, a guided «جلسة» built from a daily-tadabbur day (the verse, its meaning, a لطيفة on
// the same verses, a question, a deed, and one sentence to keep), one notebook that gathers everything the reader
// wrote anywhere in the app (#daftar), a welcome-back card, and a calm map of the 114 surahs (#khareeta).
// Routes: #jalsa (today's session), #jalsa/<day 1-365>, #jalsa/s (pick a surah), #daftar, #khareeta.
// It writes no religious text of its own: every verse, meaning, لطيفة and question comes from the reviewed sections.
// Everything stays on this device. It reads the other sections' saved state (read-only) to draw the notebook and map.
const RIHLA = (() => {
'use strict';
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TASHKEEL = /[ً-ْٰ]/;
const prose = t => esc(t).replace(/«([^»]*)»/g, (m, q) => TASHKEEL.test(q) ? `<span class="rh-v">${q}</span>` : m);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = () => TADABBUR.api;

// ---------- surahs (names and the first story of each) ----------
const NAME = {}, FIRST = {};
for (const s of STORIES) { if (!NAME[s.num]) NAME[s.num] = s.name; if (!FIRST[s.num] || s.ep < FIRST[s.num].ep) FIRST[s.num] = s; }
const BY_SLUG = Object.fromEntries(STORIES.map(s => [s.slug, s]));

// ---------- saved state (this device only) ----------
const KEY = 'qisas-rihla-v1';
const st = { notes: [], sess: {}, deed: null, trail: [], seen: 0, hush: '' };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const saveNow = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
addEventListener('pagehide', saveNow);
const other = k => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dkey(new Date());
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const dateLabel = iso => { const d = new Date(iso.length === 10 ? iso + 'T12:00' : iso); return d.toLocaleDateString('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long' }); };
const ago = iso => {
  const d = new Date(iso.length === 10 ? iso + 'T12:00' : iso), t = new Date(); t.setHours(0, 0, 0, 0);
  const days = Math.round((t - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
  return days <= 0 ? 'اليوم' : days === 1 ? 'أمس' : days < 7 ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'][d.getDay()] : dateLabel(iso);
};
const ideas = n => n === 1 ? 'فكرة وحدة' : n === 2 ? 'فكرتين' : n <= 10 ? AR(n) + ' أفكار' : AR(n) + ' فكرة';
const minutes = n => n <= 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : n <= 10 ? AR(n) + ' دقايق' : AR(n) + ' دقيقة';

const I = {
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1-4L15.8 5.2a2 2 0 012.9 0l.1.1a2 2 0 010 2.9L8.5 18.5z"/><path d="M13.5 7.5l3 3"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7.5 4.5 4.5 4.8v13c3-.3 5.5.2 7.5 1.7 2-1.5 4.5-2 7.5-1.7v-13C16.5 4.5 14 5 12 6.5zM12 6.5v13"/></svg>',
  heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19.5s-7.5-4.4-7.5-9.7A4.2 4.2 0 0112 7.4a4.2 4.2 0 017.5 2.4c0 5.3-7.5 9.7-7.5 9.7z"/></svg>',
  spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
};

// ---------- where the reader was (for «كمّل من وين وقفت») ----------
// Screens worth coming back to; lists and hubs are skipped.
const SEC_NAME = { prophets: 'قصص الأنبياء', lataif: 'لطائف القرآن', wonders: 'عجائب القرآن', words: 'كلمات القرآن', tadabbur: 'تدبّر يومي' };
function placeOf(h) {
  if (BY_SLUG[h]) { const s = BY_SLUG[h]; return { k: 'story', t: s.name, s: s.sub, n: s.num }; }
  let m = /^jalsa\/(\d+)$/.exec(h);
  if (m) { const d = T().days[m[1] - 1]; return d && { k: 'jalsa', t: 'جلسة: ' + d.t, s: 'سورة ' + d.s, n: d.u }; }
  m = /^tadabbur\/d\/(\d+)$/.exec(h);
  if (m) { const d = T().days[m[1] - 1]; return d && { k: 'day', t: d.t, s: 'تدبّر يومي · ' + d.j.name, n: d.u }; }
  m = /^([a-z]+)\/(?:e|l|s|c|p|q)\/(.+)$/.exec(h);
  if (m) {
    const sec = SEC_NAME[m[1]] || ((EXTRA.hub.find(x => x.id === m[1]) || {}).t);
    if (sec) return { k: 'sec', t: sec, s: document.title && document.title !== 'قصص السور' && document.title !== sec ? document.title : 'كمّل من نفس المكان' };
  }
  return null;
}
function track(h) {
  if (!h) return;
  setTimeout(() => { // after the screen drew itself, so its title is ready
    const p = placeOf(h); if (!p) return;
    st.trail = [{ h, ...p, at: new Date().toISOString() }, ...st.trail.filter(x => x.h !== h)].slice(0, 12);
    save();
  }, 400);
}
const lastPlace = () => st.trail[0] || null;
// How much is left of a story that was started (stories keep their own progress).
function storyLeft(slug) {
  const s = BY_SLUG[slug], p = (other('qisas-v2').p || {})[slug];
  if (!s || !p || p.done) return null;
  return Math.max(1, Math.round(s.min * (1 - (p.max || 0))));
}

// ---------- the notebook: what the reader wrote, from every section ----------
function allNotes() {
  const out = [];
  for (const n of st.notes) if (n.t && n.t.trim()) out.push({ ...n, mine: true });
  const td = T().state.notes || {};
  for (const [k, v] of Object.entries(td)) {
    const d = T().days[k - 1];
    if (!d || !v || !v.t || !v.t.trim()) continue;
    if (st.notes.some(n => n.day === d.n && n.t === v.t)) continue;
    out.push({ id: 'td' + d.n, t: v.t, k: 'day', at: v.up || v.at, s: d.u, title: d.t, where: d.j.name + ' · اليوم ' + AR(d.k + 1), href: '#tadabbur/d/' + d.n, j: d.j.id });
  }
  const tq = other('qisas-extra-v1').tq || {};
  for (const [k, t] of Object.entries(tq)) if (t && t.trim()) out.push({ id: 'tq' + k, t, k: 'asila', at: '', title: 'جوابك قبل ما تقرأ', where: 'أسئلة تدبّرية', href: '#asila/e/' + k });
  return out.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
}
function addNote(n) {
  const e = { id: nid(), at: new Date().toISOString(), ...n };
  st.notes = [e, ...st.notes]; saveNow();
  return e;
}

// ---------- لطيفة for a session: the first note on the same verses, else another in the surah ----------
let ltIndex = null; const ltSurah = {};
const ltIdx = () => ltIndex || (ltIndex = fetch(`lataif/index.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { ltIndex = null; throw e; }));
const ltFile = s => ltSurah[s] || (ltSurah[s] = fetch(`lataif/s/${s}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete ltSurah[s]; throw e; }));
const span = a => { const [f, t] = String(a).split('-').map(Number); return [f, t || f]; };
async function latifaFor(d) {
  try {
    const rows = await ltIdx();
    const [f, t] = span(d.a);
    const inSurah = rows.filter(r => r[1] === d.u);
    if (!inSurah.length) return null;
    const hit = inSurah.find(r => { const [a, b] = span(r[2]); return a <= t && b >= f; })
      || inSurah.slice().sort((x, y) => Math.abs(span(x[2])[0] - f) - Math.abs(span(y[2])[0] - f))[0];
    const file = await ltFile(d.u), e = file[hit[0]];
    if (!e) return null;
    return { id: hit[0], a: hit[2], near: !(span(hit[2])[0] <= t && span(hit[2])[1] >= f), ...e };
  } catch (e) { return null; }
}

// ---------- the session ----------
let host = null, api = {}, sub = '';
const sessionMins = (e, lt) => Math.max(6, Math.round(([...e.td, e.am, e.su].join(' ') + (lt ? lt.body : '')).split(/\s+/).length / 110) + 5);
// Choosing a day: today's day of the year, a day of a surah, or a day for a feeling.
function todayN() { const d = T().todayDay(); return d ? d.n : 1; }
function pickFrom(list) {
  const fresh = list.filter(d => !T().isDone(d.n) && !st.sess[d.n]);
  const pool = fresh.length ? fresh : list;
  return pool[Math.floor(Math.random() * pool.length)];
}
const daysOfSurah = n => T().days.filter(d => d.u === n);
const surahsWithDays = () => [...new Set(T().days.map(d => d.u))];

function verseHTML(d, e) {
  const from = span(d.a)[0];
  let html = e.q ? esc(e.q) : e.v.length === 1 ? esc(e.v[0]) : e.v.map((v, i) => `${esc(v)} <span class="rh-ayn">${AR(from + i)}</span>`).join(' ');
  if (e.w) { // the day's word, tappable for its meaning
    const w = esc(e.w[0]), i = html.indexOf(w);
    if (i >= 0) html = html.slice(0, i) + `<button type="button" class="rh-word" id="rhWord" aria-expanded="false">${w}</button>` + html.slice(i + w.length);
  }
  return html;
}
function words(t) { return esc(t).split(' ').map((w, i) => `<span style="--w:${i}">${w}</span>`).join(' '); }

function renderSession(n) {
  const d = T().days[n - 1];
  if (!d) { location.replace('#jalsa'); return; }
  host.innerHTML = `<div class="rh-ses" style="--h:${d.j.hue}"><p class="rh-loading">نجهّز لك الجلسة...</p></div>`;
  Promise.all([T().entry(d), latifaFor(d)]).then(([e, lt]) => { if (sub === 'jalsa/' + n) drawSession(d, e, lt); }).catch(() => {
    if (sub !== 'jalsa/' + n) return;
    host.innerHTML = `<div class="rh-ses"><p class="rh-loading">ما قدرنا نحمّل الجلسة. تأكد من النت وجرّب مرة ثانية.</p><p class="rh-c"><button class="btn ghost small" type="button" id="rhRetry">جرّب مرة ثانية</button></p></div>`;
    $('rhRetry').onclick = () => renderSession(n);
  });
}
function drawSession(d, e, lt) {
  const mins = sessionMins(e, lt);
  const sName = NAME[d.u] || d.s;
  const deedOn = st.deed && st.deed.n === d.n;
  const mine = (T().state.notes[d.n] || {}).t || '';
  const steps = [
    { k: 'الآية', html: `<figure class="rh-fig">${artSVG(d.u)}<span class="rh-fig-shade"></span><figcaption>
      <blockquote class="rh-verse${(e.q || e.v.join(' ')).length > 160 ? ' long' : ''}">${verseHTML(d, e)}</blockquote>
      <p class="rh-fig-ref">سورة ${esc(sName)} · ${T().ayahLabel(d.a)}${e.q ? ' · جزء من الآية' : ''}</p></figcaption></figure>
      ${e.w ? `<p class="rh-hint">اضغط على الكلمة الملوّنة وشوف معناها.</p><p class="rh-wmean" id="rhWMean" hidden><b>${esc(e.w[0])}</b>${esc(e.w[1])}</p>` : '<p class="rh-hint">اقرأها على مهلك، ولو تقدر بصوت.</p>'}` },
    { k: 'معناها', html: `<h2 class="rh-h">${esc(d.t)}</h2><div class="rh-prose">${e.td.map(p => `<p>${prose(p)}</p>`).join('')}</div><p class="rh-src">المعنى من ${esc(e.src)}</p>` },
  ];
  if (lt) steps.push({ k: 'لطيفة', html: `<p class="rh-step-k">${lt.near ? `لطيفة من نفس السورة · ${T().ayahLabel(lt.a)}` : 'لطيفة على نفس الآية'}</p><h2 class="rh-h">${prose(lt.title)}</h2>
      <div class="rh-prose">${lt.body.split(/\n\n+/).map(p => `<p>${prose(p)}</p>`).join('')}</div>
      <p class="rh-src">${(lt.src || []).map(x => esc(x.n)).join('، ')}</p>` });
  steps.push({ k: 'سؤال لك', html: `<div class="rh-ask"><p class="rh-ask-q">${words(e.su)}</p>
      <p class="rh-hint">ما فيه جواب صح وغلط. خذ نص دقيقة وفكّر.</p>
      <div class="rh-breath" aria-hidden="true"><i></i></div>
      <label class="rh-note"><span>${I.pen}اكتب جوابك لو تحب (يبقى عندك بس)</span><textarea id="rhAns" rows="3" maxlength="4000" placeholder="اللي في خاطري...">${esc(mine)}</textarea></label></div>` });
  steps.push({ k: 'عمل اليوم', html: `<p class="rh-step-k">من الآية للفعل</p><p class="rh-deed">${prose(e.am)}</p>
      <button type="button" class="rh-commit" id="rhCommit" aria-pressed="${deedOn}"><i>${I.check}</i><span>${deedOn ? 'بسويها اليوم إن شاء الله' : 'بسويها اليوم'}</span></button>
      <p class="rh-hint">بكرة نسألك: سويتها؟ بدون عدّاد، بس تذكير.</p>` });
  const sugg = [d.t].concat(lt && !/[؟?]$/.test(lt.title) ? [lt.title.replace(/«|»/g, '')] : []).filter((x, i, a) => a.indexOf(x) === i);
  steps.push({ k: 'خذها معك', html: `<p class="rh-step-k">آخر خطوة · قبل ما تطلع</p><h2 class="rh-h">وش الفكرة اللي بتاخذها معك؟</h2>
      <p class="rh-hint">بكلماتك انت، ولو سطر واحد. بتنحفظ في دفترك.</p>
      <textarea class="rh-keep" id="rhKeep" rows="3" maxlength="600" placeholder="الفكرة اللي بتبقى معي..."></textarea>
      <p class="rh-sugg-k">ما جاك شي؟ خذ من هنا وعدّل عليه</p><div class="rh-sugg">${sugg.map(x => `<button type="button" class="chip">${esc(x)}</button>`).join('')}</div>
      <div class="rh-acts"><button class="btn primary" type="button" id="rhSave">احفظها في دفتري</button><button class="btn ghost" type="button" id="rhSkip">بعدين</button></div>` });

  host.innerHTML = `<div class="rh-ses" style="--h:${d.j.hue}">
    <div class="rh-ses-top"><a class="round" href="#home" aria-label="سكّر الجلسة">${I.x}</a>
      <p>جلسة · ${esc(sName)} · ${minutes(mins)}</p><span></span></div>
    <div class="rh-bars" aria-hidden="true">${steps.map(() => '<i><b></b></i>').join('')}</div>
    <div class="rh-steps" id="rhSteps">${steps.map((s, i) => `<section class="rh-step" data-i="${i}" hidden><p class="rh-num">${AR(i + 1)} · ${s.k}</p>${s.html}</section>`).join('')}
      <section class="rh-step rh-end" data-i="${steps.length}" hidden></section></div>
    <div class="rh-nav" id="rhNav"><button class="btn ghost" type="button" id="rhPrev">${I.back}<span>رجوع</span></button><button class="btn primary" type="button" id="rhNext"><span>كمّل</span></button></div>
  </div>`;
  document.title = 'جلسة · ' + sName;

  const secs = [...host.querySelectorAll('.rh-step')], bars = [...host.querySelectorAll('.rh-bars i')];
  let at = 0;
  const go = (i, anim = true) => {
    at = Math.max(0, Math.min(secs.length - 1, i));
    secs.forEach((s, k) => { s.hidden = k !== at; });
    bars.forEach((b, k) => b.className = k < at ? 'on' : k === at ? 'now' : '');
    const end = at >= steps.length - 1;
    $('rhNav').hidden = end;
    $('rhPrev').style.visibility = at ? 'visible' : 'hidden';
    if (anim && !still()) secs[at].animate([{ opacity: 0, transform: 'translateX(-18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    if (steps[at] && steps[at].k === 'سؤال لك') host.querySelector('.rh-ask').classList.add('go');
    scrollTo(0, 0);
  };
  $('rhNext').onclick = () => go(at + 1);
  $('rhPrev').onclick = () => go(at - 1);
  host.onkeydown = ev => { if (ev.target.matches('textarea,input')) return; if (ev.key === 'ArrowLeft') go(at + 1); if (ev.key === 'ArrowRight') go(at - 1); };
  const w = $('rhWord');
  if (w) w.onclick = () => { const m = $('rhWMean'), open = m.hidden; m.hidden = !open; w.setAttribute('aria-expanded', String(open)); };
  const ans = $('rhAns');
  ans.oninput = () => T().setNote(d.n, ans.value);
  const commit = $('rhCommit');
  commit.onclick = () => {
    const on = !(st.deed && st.deed.n === d.n);
    st.deed = on ? { n: d.n, t: e.am, at: today() } : null; saveNow();
    commit.setAttribute('aria-pressed', String(on));
    commit.querySelector('span').textContent = on ? 'بسويها اليوم إن شاء الله' : 'بسويها اليوم';
  };
  const keep = $('rhKeep');
  host.querySelectorAll('.rh-sugg .chip').forEach(b => b.onclick = () => { keep.value = b.textContent; keep.focus(); });
  const finish = saved => {
    st.sess[d.n] = today(); saveNow();
    T().markDone(d.n);
    const endS = secs[secs.length - 1];
    const story = FIRST[d.u];
    const nextDay = T().days[d.n];
    endS.innerHTML = `<div class="rh-done"><div class="tick">${I.check}</div><p class="rh-done-t">خلصت جلسة اليوم</p>
      <p class="rh-done-s">${saved ? 'وفكرتك انحفظت في دفترك.' : 'وتقدر تكتب فكرتك في دفترك متى ما بغيت.'}</p>
      ${saved ? `<blockquote class="rh-done-q">${esc(saved)}</blockquote>` : ''}</div>
      <p class="rh-more-k">لو ودّك تكمّل</p>
      ${story ? `<a class="rh-row" href="#${story.slug}"><span class="rh-row-art">${artSVG(d.u)}</span><span class="rh-row-in"><b>قصة سورة ${esc(NAME[d.u])}</b><small>من أولها لآخرها · ${minutes(story.min)}</small></span>${I.chev}</a>` : ''}
      <a class="rh-row" href="#daftar"><span class="rh-row-ic">${I.book}</span><span class="rh-row-in"><b>دفتر تدبري</b><small>كل اللي كتبته في مكان واحد</small></span>${I.chev}</a>
      ${nextDay ? `<p class="rh-tomorrow">جلسة بكرة: ${esc(nextDay.t)}</p>` : ''}
      <div class="rh-acts"><a class="btn primary" href="#home">الرئيسية</a></div>`;
    go(secs.length - 1);
    if (api.confetti && !still()) api.confetti([`hsl(${d.j.hue} 70% 55%)`, `hsl(${(d.j.hue + 40) % 360} 75% 62%)`, '#ffffff']);
  };
  $('rhSave').onclick = () => {
    const t = keep.value.trim();
    if (!t) { keep.focus(); keep.classList.add('shake'); setTimeout(() => keep.classList.remove('shake'), 500); return; }
    addNote({ t, k: 'jalsa', day: d.n, s: d.u, title: d.t, where: 'جلسة · سورة ' + (NAME[d.u] || d.s), href: '#jalsa/' + d.n });
    finish(t);
  };
  $('rhSkip').onclick = () => finish('');
  go(0, false);
}

// Pick a surah for a session.
function renderPick() {
  const list = surahsWithDays().sort((a, b) => b - a);
  const done = n => daysOfSurah(n).every(d => T().isDone(d.n));
  host.innerHTML = `<div class="rh-page"><header class="rh-head"><a class="round" href="#home" aria-label="رجوع">${I.back}</a><div><p class="hello">جلسة ١٠ دقايق تقريبًا</p><h1 class="h-title">أبي أفهم سورة</h1></div></header>
    <p class="rh-sub">اختر سورة، ونمشي معك في آية منها خطوة خطوة: معناها، ولطيفة فيها، وسؤال لك، وعمل تسويه اليوم.</p>
    <div class="rh-surahs">${list.map((n, i) => `<a class="rh-surah${done(n) ? ' done' : ''}" href="#jalsa/s/${n}" style="--i:${i}"><span class="rh-surah-art">${artSVG(n)}</span><b>${esc(NAME[n])}</b><small>${AR(daysOfSurah(n).length)} ${daysOfSurah(n).length > 2 && daysOfSurah(n).length < 11 ? 'جلسات' : 'جلسة'}</small></a>`).join('')}</div>
    <p class="draft-note">الجلسات مبنية من أقسام «تدبّر يومي» و«لطائف القرآن»، وهي مسودة لسه ما راجعها مختص شرعي.</p></div>`;
}

// ---------- the notebook ----------
let dfFilter = 'all';
function renderDaftar() {
  const all = allNotes();
  const week = Date.now() - 7 * 864e5;
  const F = [['all', 'الكل', () => true], ['surah', 'السور', n => n.s], ['days', 'الرحلات', n => n.k === 'day' || n.k === 'jalsa'], ['week', 'هالأسبوع', n => n.at && new Date(n.at.length === 10 ? n.at + 'T12:00' : n.at) > week]];
  const fn = (F.find(f => f[0] === dfFilter) || F[0])[2];
  const list = all.filter(fn);
  let h = `<div class="rh-page"><header class="top"><div><p class="hello">أفكارك انت</p><h1 class="h-title">دفتر تدبري</h1></div>
    <button class="btn primary small" type="button" id="dfNew">${I.pen}اكتب فكرة</button></header>
    <form class="rh-new" id="dfForm" hidden><textarea id="dfText" rows="3" maxlength="1500" placeholder="وش الفكرة اللي ودك تحفظها؟" required></textarea>
      <div class="rh-acts"><button class="btn primary small">احفظ</button><button class="btn ghost small" type="button" id="dfCancel">إلغاء</button></div></form>`;
  if (!all.length) {
    h += `<div class="rh-empty"><div class="rh-empty-art">${I.book}</div><p class="rh-empty-t">دفترك لسه فاضي</p>
      <p>كل جلسة تخلصها، وكل قصة، وكل سؤال في التدبّر، تقدر تكتب تحته سطر. ويتجمع لك هنا كله.</p>
      <a class="btn primary" href="#jalsa">ابدأ جلسة اليوم</a></div></div>`;
    host.innerHTML = h; wireNew(); return;
  }
  h += `<div class="chips rh-chips">${F.map(([k, t]) => `<button class="chip" type="button" data-f="${k}" aria-selected="${k === dfFilter}">${t}</button>`).join('')}</div>
    <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="dfQ" type="search" placeholder="دوّر في دفترك" autocomplete="off"></label>
    <p class="rh-sub">${ideas(all.length)} · على هالجهاز بس، ما يشوفها أحد غيرك.</p>
    <div class="rh-notes" id="dfList">${list.map((n, i) => noteCard(n, i)).join('') || '<p class="empty">ما فيه شي هنا للحين.</p>'}</div>
    <p class="empty" id="dfNoHit" hidden>ما لقينا شي بهالكلمة.</p>
    <div class="rh-tools"><button class="btn ghost small" type="button" id="dfExport">نزّل دفتري كملف</button></div></div>`;
  host.innerHTML = h;
  wireNew();
  host.querySelectorAll('.rh-chips .chip').forEach(b => b.onclick = () => { dfFilter = b.dataset.f; renderDaftar(); });
  $('dfQ').oninput = ev => {
    const q = ev.target.value.trim(); let hit = 0;
    host.querySelectorAll('.rh-n').forEach(el => { const ok = !q || el.dataset.text.includes(q); el.hidden = !ok; if (ok) hit++; });
    $('dfNoHit').hidden = hit > 0;
  };
  host.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const el = b.closest('.rh-n');
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة ثانية'; return; }
    st.notes = st.notes.filter(n => n.id !== b.dataset.del); saveNow();
    if (!still()) el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 220 }).finished.then(renderDaftar); else renderDaftar();
  });
  $('dfExport').onclick = () => {
    const txt = 'دفتر تدبري · قصص السور\n\n' + all.map(n => `${n.at ? dateLabel(n.at) : ''}${n.where ? ' · ' + n.where : ''}\n${n.title ? n.title + '\n' : ''}\n${n.t}\n`).join('\n----------\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = 'daftar-tadabburi.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
}
function noteCard(n, i) {
  const hue = n.s ? (n.s * 37) % 360 : 18;
  return `<article class="rh-n" style="--h:${hue};--i:${Math.min(i, 12)}" data-text="${esc([n.t, n.title, n.where, n.s ? NAME[n.s] : ''].join(' '))}">
    <p class="rh-n-meta">${n.at ? ago(n.at) : ''}${n.where ? `<span>${esc(n.where)}</span>` : ''}</p>
    <p class="rh-n-t">${esc(n.t)}</p>
    ${n.title ? `<p class="rh-n-from">${n.href ? `<a href="${n.href}">${esc(n.title)}</a>` : esc(n.title)}</p>` : ''}
    ${n.mine ? `<button class="link rh-n-del" type="button" data-del="${n.id}">${I.trash}امسح</button>` : ''}</article>`;
}
function wireNew() {
  const form = $('dfForm');
  $('dfNew').onclick = () => { form.hidden = false; $('dfText').focus(); };
  $('dfCancel').onclick = () => { form.hidden = true; };
  form.onsubmit = ev => { ev.preventDefault(); const t = $('dfText').value.trim(); if (!t) return; addNote({ t, k: 'free', where: 'فكرة حرّة' }); dfFilter = 'all'; renderDaftar(); if (api.toast) api.toast('انحفظت في دفترك'); };
}

// ---------- the map of the 114 surahs ----------
function depth() {
  const lv = {}; const up = (n, k) => { if (n >= 1 && n <= 114) lv[n] = Math.max(lv[n] || 0, k); };
  const p = other('qisas-v2').p || {};
  for (const [slug, v] of Object.entries(p)) { const s = BY_SLUG[slug]; if (s && (v.done || v.max > 0.3)) up(s.num, 1); }
  for (const d of T().days) if (T().isDone(d.n)) up(d.u, 2);
  for (const id of Object.keys(other('qisas-lataif-v1').read || {})) up(+id.split('-')[0], 2);
  for (const n of allNotes()) if (n.s) up(n.s, 3);
  return lv;
}
function renderMap() {
  const lv = depth();
  const counts = [0, 0, 0, 0]; for (let n = 1; n <= 114; n++) counts[lv[n] || 0]++;
  const read = 114 - counts[0], notes = allNotes().length;
  const td = T().state.done || {};
  const jDone = T().journeys.map(j => [j, j.days.filter(d => td[d.n]).length]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const lines = [];
  if (read) lines.push(`عشت مع <b>${read === 1 ? 'سورة وحدة' : read === 2 ? 'سورتين' : read <= 10 ? AR(read) + ' سور' : AR(read) + ' سورة'}</b>`);
  if (notes) lines.push(`وكتبت <b>${ideas(notes)}</b> في دفترك`);
  if (jDone[0]) lines.push(`ومشيت <b>${AR(jDone[0][1])} ${jDone[0][1] === 1 ? 'يوم' : jDone[0][1] === 2 ? 'يومين' : jDone[0][1] <= 10 ? 'أيام' : 'يوم'}</b> من رحلة ${esc(jDone[0][0].name)}`);
  host.innerHTML = `<div class="rh-page"><header class="rh-head"><a class="round" href="#journey" aria-label="رجوع">${I.back}</a><div><p class="hello">وش صار بينك وبين القرآن</p><h1 class="h-title">خريطتك</h1></div></header>
    <p class="rh-sub">كل مربع سورة، من الفاتحة إلى الناس. يتلوّن على قد ما عشت معها، مو على قد ما أسرعت.</p>
    <div class="rh-legend"><span><i class="l0"></i>للحين</span><span><i class="l1"></i>قريت قصتها</span><span><i class="l2"></i>تدبّرت فيها</span><span><i class="l3"></i>كتبت فيها فكرة</span></div>
    <div class="rh-grid" id="rhGrid">${Array.from({ length: 114 }, (_, i) => i + 1).map(n => `<button type="button" class="rh-t l${lv[n] || 0}" data-n="${n}" style="--i:${n}" aria-label="سورة ${esc(NAME[n] || '')}"><span>${AR(n)}</span></button>`).join('')}</div>
    <div class="rh-tip" id="rhTip"><p class="rh-hint">اضغط على أي مربع.</p></div>
    <p class="rh-sum">${lines.length ? lines.join('، ') + '.' : 'خريطتك تنتظر أول سورة. كل قصة تقرأها، وكل جلسة، وكل فكرة تكتبها، تلوّن مربع.'}</p>
    ${jDone.length ? `<h2 class="rh-h2">معاني تكررت معك</h2><div class="rh-themes">${jDone.slice(0, 6).map(([j]) => `<a class="chip" href="#tadabbur/j/${j.id}" style="--h:${j.hue}">${esc(j.name)}</a>`).join('')}</div>` : ''}
    <p class="draft-note">ما فيه نقاط ولا ترتيب بين الناس. الخريطة على جهازك بس.</p></div>`;
  $('rhGrid').onclick = ev => {
    const b = ev.target.closest('.rh-t'); if (!b) return;
    host.querySelectorAll('.rh-t.sel').forEach(x => x.classList.remove('sel')); b.classList.add('sel');
    const n = +b.dataset.n, l = lv[n] || 0, story = FIRST[n], has = daysOfSurah(n).length;
    const what = ['لسه ما بدأت فيها', 'قريت قصتها', 'تدبّرت فيها', 'كتبت فيها فكرة'][l];
    $('rhTip').innerHTML = `<div class="rh-tip-in"><span class="rh-tip-art">${artSVG(n)}</span><div><b>سورة ${esc(NAME[n] || '')}</b><small>${what}</small></div></div>
      <div class="rh-tip-acts">${story ? `<a class="btn ghost small" href="#${story.slug}">قصتها</a>` : ''}${has ? `<a class="btn ghost small" href="#jalsa/s/${n}">جلسة فيها</a>` : ''}<a class="btn ghost small" href="#lataif/s/${n}">لطائفها</a></div>`;
  };
}

// ---------- the home: one question, and a welcome back ----------
// el gets the «welcome back» card; needEl (when given) gets «وش تحتاج اليوم؟», so home can put the hero between them.
function home(el, needEl) {
  if (!el) return;
  const last = lastPlace();
  const back = Date.now() - (st.seen || 0) > 4 * 3600e3 && st.seen;
  const deed = st.deed && st.deed.at !== today() ? st.deed : null;
  const td = T().todayDay();
  const lastNote = allNotes()[0];
  let h = '';
  if (back && st.hush !== today() && (last || deed || lastNote)) {
    const left = last && last.k === 'story' ? storyLeft(last.h) : null;
    h += `<section class="rh-back" id="rhBack"><button class="rh-x" type="button" id="rhHush" aria-label="سكّر">${I.x}</button>
      <p class="rh-back-k">هلا فيك من جديد</p>
      ${last ? `<a class="rh-back-last" href="#${last.h}"><span class="rh-back-art">${last.n ? artSVG(last.n) : I.spark}</span><span><small>آخر مرة وقفت عند</small><b>${esc(last.t)}</b><small>${left ? `باقي لك ${minutes(left)} تقريبًا` : esc(last.s || '')}</small></span><span class="rh-go">${I.play}كمّل</span></a>` : ''}
      ${deed ? `<div class="rh-deedq" id="rhDeed"><p><small>عمل ${ago(deed.at) === 'أمس' ? 'أمس' : ago(deed.at)}: سويته؟</small>${prose(deed.t)}</p><div><button class="chip" type="button" data-did="1">إيه، الحمد لله</button><button class="chip" type="button" data-did="0">لا، بحاول</button></div></div>` : ''}
      ${lastNote ? `<a class="rh-back-note" href="#daftar"><small>فكرتك آخر مرة${lastNote.where ? ' · ' + esc(lastNote.where) : ''}</small><span>${esc(lastNote.t.length > 120 ? lastNote.t.slice(0, 118) + '…' : lastNote.t)}</span></a>` : ''}
    </section>`;
  }
  const opts = [
    [td ? '#tadabbur/d/' + td.n : '#tadabbur', I.clock, 'عندي ٥ دقايق', 'آية وفكرة وتمشي', 40],
    // «أبي أفهم سورة» opens the library (pick any surah and read its story); «صدري ضايق» opens that very feeling in
    // «آية لموقفك» (two minutes, and it starts from how the visitor feels), or the old session when that section is closed.
    ['#library', I.book, 'أبي أفهم سورة', 'اختر سورة واقرأ قصتها', 200],
    [typeof PLATFORM !== 'undefined' && PLATFORM.blocked('mawqif') ? '#jalsa/m' : '#mawqif/e/dhiq-sadr', I.heart, 'صدري ضايق', 'آيات تطمّن القلب', 330],
    ['#jalsa/n', I.spark, 'أبي أتعلّم شي جديد', 'لطيفة تفتح لك آية', 270],
  ];
  let n = `<section class="rh-need"><h2>وش تحتاج اليوم؟</h2><p>اختر وحدة، وحنا نرتّب لك الباقي.</p>
    <div class="rh-opts">${opts.map(([href, ic, t, s, hue], i) => `<a class="rh-opt" href="${href}" style="--h:${hue};--i:${i}"><span class="rh-opt-ic">${ic}</span><b>${t}</b><small>${s}</small></a>`).join('')}</div>
    ${last && last.k !== 'story' && !h.includes('rh-back-last') ? `<a class="rh-resume" href="#${last.h}"><span>${I.play}</span><span><b>كمّل من وين وقفت</b><small>${esc(last.t)}</small></span>${I.chev}</a>` : ''}
    </section>`;
  if (needEl) { el.innerHTML = h; needEl.innerHTML = n; } else el.innerHTML = h + n;
  st.seen = Date.now(); save();
  const hush = $('rhHush');
  if (hush) hush.onclick = () => { st.hush = today(); saveNow(); const b = $('rhBack'); if (still()) b.remove(); else b.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 200 }).finished.then(() => b.remove()); };
  const dq = $('rhDeed');
  if (dq) dq.onclick = ev => {
    const b = ev.target.closest('[data-did]'); if (!b) return;
    if (b.dataset.did === '1') T().setAct(st.deed.n, true);
    dq.innerHTML = `<p class="rh-deed-ok">${b.dataset.did === '1' ? 'الله يتقبّل منك.' : 'ولا يهمك، المهم النية. جرّبها اليوم.'}</p>`;
    st.deed = null; saveNow();
  };
}

// ---------- entry points used by app.js ----------
const owns = h => h === 'jalsa' || h.startsWith('jalsa/') || h === 'daftar' || h === 'khareeta';
const deep = h => h.startsWith('jalsa') && h !== 'jalsa/s';
async function show(h, a) {
  api = a || {}; host = $('rihla'); sub = h;
  host.classList.toggle('rh-full', deep(h));
  let m;
  if (h === 'jalsa') { location.replace('#jalsa/' + todayN()); return; }
  if (h === 'jalsa/s') return renderPick();
  if ((m = /^jalsa\/s\/(\d+)$/.exec(h))) { const d = pickFrom(daysOfSurah(+m[1])); location.replace(d ? '#jalsa/' + d.n : '#jalsa/s'); return; }
  if (h === 'jalsa/m') { // «صدري ضايق»: a day from the journeys for a tight chest
    const ids = ['tumanina', 'sabr', 'tawakkul'];
    const d = pickFrom(T().days.filter(x => ids.includes(x.j.id)));
    location.replace('#jalsa/' + d.n); return;
  }
  if (h === 'jalsa/n') { // «أبي أتعلّم شي جديد»: a لطيفة not read yet
    host.innerHTML = '<div class="rh-ses"><p class="rh-loading">لحظة...</p></div>';
    try {
      const rows = await ltIdx(), read = other('qisas-lataif-v1').read || {};
      const fresh = rows.filter(r => !read[r[0]]), pool = fresh.length ? fresh : rows;
      location.replace('#lataif/l/' + pool[Math.floor(Math.random() * pool.length)][0]);
    } catch (e) { location.replace('#lataif'); }
    return;
  }
  if ((m = /^jalsa\/(\d+)$/.exec(h))) return renderSession(+m[1]);
  if (h === 'daftar') { document.title = 'دفتر تدبري'; return renderDaftar(); }
  if (h === 'khareeta') { document.title = 'خريطتك'; return renderMap(); }
}

// The box at the end of a story: one sentence to keep from it.
function storyEnd(el, s) {
  if (!el || !s) return;
  const mine = st.notes.find(n => n.slug === s.slug);
  el.innerHTML = `<div class="rh-take"><p class="rh-take-k">${I.pen}قبل ما تطلع</p><p class="rh-take-t">وش الفكرة اللي بتاخذها من ${esc(s.name)}؟</p>
    ${mine ? `<p class="rh-take-mine">${esc(mine.t)}</p><a class="link" href="#daftar">افتح دفترك</a>` : `<textarea id="rhTakeT" aria-label="الفكرة اللي بتاخذها من القصة" rows="2" maxlength="600" placeholder="بكلماتك انت، ولو سطر"></textarea><button class="btn ghost small" type="button" id="rhTakeSave">احفظها في دفتري</button>`}</div>`;
  const b = $('rhTakeSave');
  if (b) b.onclick = () => {
    const t = $('rhTakeT').value.trim(); if (!t) { $('rhTakeT').focus(); return; }
    addNote({ t, k: 'story', slug: s.slug, s: s.num, title: s.noteTitle || 'قصة ' + s.name + (s.sub ? ': ' + s.sub : ''), where: s.noteWhere || 'سورة ' + s.name, href: '#' + s.slug });
    storyEnd(el, s);
    if (api.toast) api.toast('انحفظت في دفترك');
  };
}
return { owns, deep, show, home, track, storyEnd, setApi: a => { api = a; }, _state: st };
})();
