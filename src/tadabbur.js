// Daily tadabbur (تدبّر اليوم): a verse a day for a year, in themed 30-day journeys.
// Draws everything inside <section id="tadabbur">. Routes: #tadabbur, #tadabbur/journeys, #tadabbur/j/<id>,
// #tadabbur/d/<day 1-365>, #tadabbur/journal. Everything the reader does is kept on this device only.
const TADABBUR = (() => {
'use strict';
const D = TADABBUR_DATA;
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TASHKEEL = /[ً-ْٰ]/;

// ---------- the year: every day in order ----------
const DAYS = [];
const byId = {};
for (const j of D.journeys) {
  byId[j.id] = j;
  j.first = DAYS.length + 1;
  j.days.forEach((d, k) => { d.n = DAYS.length + 1; d.k = k; d.j = j; DAYS.push(d); });
}
const ayahLabel = a => {
  const [f, t] = a.split('-').map(Number);
  if (!t) return 'الآية ' + AR(f);
  return t === f + 1 ? `الآيتان ${AR(f)} و${AR(t)}` : `الآيات ${AR(f)} إلى ${AR(t)}`;
};
const refLabel = d => `سورة ${d.s} · ${ayahLabel(d.a)}`;
const daysWord = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? AR(n) + ' أيام' : AR(n) + ' يوم';

// ---------- saved state (this device only) ----------
const KEY = 'qisas-tadabbur-v1';
const st = { done: {}, notes: {}, active: null, last: 0, lastDate: '', intro: false };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
let saveT = 0;
const saveNow = () => { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); };
addEventListener('pagehide', saveNow);

const dkey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dkey(new Date());
const isDone = n => !!st.done[n];
const doneIn = j => j.days.filter(d => isDone(d.n)).length;
const totalDone = () => Object.keys(st.done).length;

// The day to show as "today": the one finished today if any, else the next unfinished day of the chosen journey, else of the year.
function track() {
  const j = st.active && byId[st.active];
  if (j && doneIn(j) < j.days.length) return j.days;
  return DAYS;
}
function todayDay() {
  if (st.lastDate === today() && DAYS[st.last - 1]) return DAYS[st.last - 1];
  return track().find(d => !isDone(d.n)) || DAYS.find(d => !isDone(d.n)) || null;
}
const doneToday = () => st.lastDate === today();

// ---------- content (one file per journey) ----------
const cache = {};
function load(j) {
  if (!cache[j.id]) {
    cache[j.id] = fetch(`tadabbur/${j.id}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .catch(e => { delete cache[j.id]; throw e; });
  }
  return cache[j.id];
}
const entry = d => load(d.j).then(list => list[d.k]);
const shown = e => e.q || e.v.join(' ');
// «…» with tashkeel is a piece of the verse: colour it like the verses in the stories.
const prose = t => esc(t).replace(/«([^»]*)»/g, (m, q) => TASHKEEL.test(q) ? `<span class="td-v">${q}</span>` : m);

const I = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5L12 4l4 3.5M5 13v5a2 2 0 002 2h10a2 2 0 002-2v-5"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"/></svg>',
};

let host = null, api = {}, sub = '';
const hueStyle = j => `--h:${j.hue}`;

function nav(on) {
  const tabs = [['', 'اليوم'], ['journeys', 'الرحلات'], ['journal', 'دفتري']];
  return `<nav class="td-nav" aria-label="أقسام التدبّر">${tabs.map(([k, t]) => `<a href="#${k === 'journal' ? 'daftar' : 'tadabbur' + (k ? '/' + k : '')}"${k === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
}
function head(title, on) {
  return `<header class="top"><div><p class="hello">آية كل يوم، سنة كاملة</p><h1 class="h-title">${title}</h1></div></header>${nav(on)}`;
}
const draftNote = '<p class="draft-note">راجع التدبّرات عبدالله. نص الآيات من المصحف، والمعاني من التفسير الميسر وتفسير السعدي.</p>';

// ---------- today ----------
function heroCard(d, kicker, cta) {
  return `<a class="td-hero" href="#tadabbur/d/${d.n}" style="${hueStyle(d.j)}">${artSVG(d.u)}<span class="td-hero-shade"></span>
    <span class="td-hero-in"><span class="pill">${kicker}</span>
    <span class="td-hero-v" data-verse="${d.n}"></span>
    <span class="td-hero-t">${esc(d.t)}</span><span class="td-hero-s">${refLabel(d)}</span>
    <span class="hero-row"><span class="hero-go">${cta}</span><span class="hero-meta">٣ دقايق تقريبًا</span></span></span></a>`;
}
function fillVerses() {
  host.querySelectorAll('[data-verse]').forEach(el => {
    const d = DAYS[el.dataset.verse - 1];
    entry(d).then(e => { const t = shown(e); el.textContent = t.length > 150 ? '' : t; }).catch(() => {});
  });
}
function renderToday() {
  const d = todayDay();
  const done = doneToday();
  let h = head('تدبّر اليوم', '');
  if (!st.intro) {
    h += `<div class="td-intro" id="tdIntro"><p class="td-intro-t">كيف يمشي القسم؟</p>
      <ol><li>كل يوم آية وحدة، نوقف عندها ٣ دقايق.</li><li>معها عمل صغير تسويه في يومك، وسؤال تكتب جوابه في دفترك.</li><li>دفترك على جهازك بس، ما يشوفه أحد غيرك.</li></ol>
      <button class="btn ghost small" type="button" id="tdIntroOk">تمام</button></div>`;
  }
  if (!d) {
    h += `<div class="td-allset" style="--h:18"><p class="td-allset-t">خلصت السنة كلها</p><p>تقدر ترجع لأي يوم من الرحلات، أو تقرأ اللي كتبته في دفترك.</p><a class="btn primary" href="#tadabbur/journal">افتح دفتري</a></div>`;
  } else {
    const j = d.j;
    // (a first-time visitor is not told «day 1 of 30»: it reads like a programme they signed up for)
    const kick = totalDone() ? `اليوم ${AR(d.k + 1)} من ${AR(j.days.length)} · ${j.name}` : j.name;
    h += heroCard(d, done ? 'تمّ تدبّر اليوم' : kick, done ? I.check + 'ارجع له' : 'ابدأ تدبّر اليوم');
    if (done) h += `<p class="td-tomorrow">آية بكرة تنتظرك. وإذا ودّك تزيد اليوم، افتح <a href="#tadabbur/j/${j.id}">رحلة ${j.name}</a> وكمّل.</p>`;
  }
  h += `<section class="td-block"><h2 class="td-h">وش حالك اليوم؟</h2><p class="td-sub">اختر اللي تحس فيه، ونطلّع لك آية تناسبه.</p>
    <div class="td-moods" id="tdMoods">${D.moods.map((m, i) => `<button type="button" class="chip" data-mood="${i}">${m.t}</button>`).join('')}</div></section>`;
  const aj = (d && d.j) || byId[st.active] || D.journeys[0];
  h += `<section class="td-block"><h2 class="td-h">رحلتك الحالية</h2>
    <a class="td-jrow" href="#tadabbur/j/${aj.id}" style="${hueStyle(aj)}"><span class="td-jrow-art">${artSVG(aj.art, 'j-' + aj.id)}</span>
    <span class="td-jrow-in"><span class="td-jrow-t">${aj.name}</span><span class="td-jrow-s">${aj.tag}</span></span>${I.chev}</a>
    <a class="td-more" href="#tadabbur/journeys">كل الرحلات ${I.chev}</a></section>`;
  h += draftNote;
  host.innerHTML = h;
  fillVerses();
  const ok = $('tdIntroOk');
  if (ok) ok.onclick = () => { st.intro = true; save(); $('tdIntro').remove(); };
  $('tdMoods').onclick = e => {
    const b = e.target.closest('[data-mood]'); if (!b) return;
    const m = D.moods[b.dataset.mood];
    const pool = m.j.flatMap(id => byId[id].days);
    const fresh = pool.filter(x => !isDone(x.n));
    const list = fresh.length ? fresh : pool;
    const pick = list[Math.floor(Math.random() * list.length)];
    try { sessionStorage.setItem('td-mood', JSON.stringify({ n: pick.n, t: m.t })); } catch (err) {}
    location.hash = 'tadabbur/d/' + pick.n;
  };
}

// ---------- journeys ----------
function renderJourneys() {
  let h = head('الرحلات', 'journeys');
  h += `<p class="td-sub">السنة مقسومة رحلات، كل رحلة ثلاثين يوم عن موضوع واحد. امشها بالترتيب، أو اختر اللي تحتاجه الحين.</p><div class="td-jgrid">`;
  const cur = (todayDay() || {}).j;
  for (const j of D.journeys) {
    const all = doneIn(j) === j.days.length;
    h += `<a class="td-jcard" href="#tadabbur/j/${j.id}" style="${hueStyle(j)}"><span class="td-jcard-art">${artSVG(j.art, 'j-' + j.id)}<span class="td-jcard-shade"></span>
      ${all ? `<span class="card-badge">${I.check}</span>` : cur === j ? '<span class="td-now">رحلتك الحين</span>' : ''}
      <span class="td-jcard-in"><span class="td-jcard-t">${j.name}</span><span class="td-jcard-s">${j.tag}</span></span></span>
      <span class="td-jcard-meta"><span>${daysWord(j.days.length)}</span></span></a>`;
  }
  h += '</div>' + draftNote;
  host.innerHTML = h;
}
function renderJourney(j) {
  const n = doneIn(j);
  const next = j.days.find(d => !isDone(d.n));
  const active = st.active === j.id;
  let h = `<div class="td-cover" style="${hueStyle(j)}">${artSVG(j.art, 'j-' + j.id)}<span class="td-hero-shade"></span>
    <a class="round td-back" href="#tadabbur/journeys" aria-label="رجوع">${I.back}</a>
    <div class="td-cover-in"><p class="td-cover-k">${daysWord(j.days.length)} · ${j.tag}</p><h1>${j.name}</h1><p class="td-cover-s">${j.about}</p></div></div>
    <div class="td-jtools" style="${hueStyle(j)}">
    <div class="td-jacts">${next ? `<a class="btn primary" href="#tadabbur/d/${next.n}">${n ? 'كمّل من اليوم ' + AR(next.k + 1) : 'ابدأ الرحلة'}</a>` : ''}
    ${next ? `<button class="btn ghost" type="button" id="tdPick" aria-pressed="${active}">${active ? 'هذي رحلتك اليومية' : 'خلّها رحلتي اليومية'}</button>` : ''}</div>
    <p class="td-sub" id="tdPickNote">${active ? 'تدبّر اليوم يجيك من هالرحلة لين تخلصها.' : 'إذا اخترتها، تدبّر اليوم يجيك منها لين تخلصها، وبعدها ترجع لترتيب السنة.'}</p></div>
    <ol class="td-days" style="${hueStyle(j)}">`;
  for (const d of j.days) {
    const dn = isDone(d.n), note = st.notes[d.n] && st.notes[d.n].t;
    h += `<li><a href="#tadabbur/d/${d.n}" class="${dn ? 'done' : ''}${next === d ? ' next' : ''}"><span class="td-num">${dn ? I.check : AR(d.k + 1)}</span>
      <span class="td-day-in"><span class="td-day-t">${esc(d.t)}</span><span class="td-day-s">${refLabel(d)}</span></span>${note ? `<span class="td-haspen" aria-label="كتبت فيه">${I.pen}</span>` : ''}${I.chev}</a></li>`;
  }
  h += '</ol>' + draftNote;
  host.innerHTML = h;
  const pick = $('tdPick');
  if (pick) pick.onclick = () => {
    st.active = st.active === j.id ? null : j.id; saveNow();
    renderJourney(j);
  };
}

// ---------- one day ----------
function versesHTML(e, d) {
  const from = +d.a.split('-')[0];
  if (e.v.length === 1) return esc(e.v[0]);
  return e.v.map((v, i) => `${esc(v)} <span class="td-ayn">${AR(from + i)}</span>`).join(' ');
}
function renderDay(d) {
  const j = d.j;
  let mood = null;
  try { mood = JSON.parse(sessionStorage.getItem('td-mood') || 'null'); sessionStorage.removeItem('td-mood'); } catch (e) {}
  if (mood && mood.n !== d.n) mood = null;
  host.innerHTML = `<div class="td-daytop"><a class="round" href="#tadabbur/j/${j.id}" aria-label="رجوع للرحلة">${I.back}</a>
    <p class="td-daytop-t">${j.name}${totalDone() ? ` · اليوم ${AR(d.k + 1)} من ${AR(j.days.length)}` : ''}</p></div>
    <div class="td-day" id="tdDay" style="${hueStyle(j)}"><p class="td-loading">لحظة...</p></div>`;
  entry(d).then(e => { if (sub === 'd/' + d.n) drawDay(d, e, mood); }).catch(() => {
    if (sub !== 'd/' + d.n) return;
    $('tdDay').innerHTML = `<p class="td-loading">ما قدرنا نحمّل تدبّر هاليوم. تأكد من النت وجرّب مرة ثانية.</p><p style="text-align:center"><button class="btn ghost small" type="button" id="tdRetry">جرّب مرة ثانية</button></p>`;
    $('tdRetry').onclick = () => renderDay(d);
  });
}
function drawDay(d, e, mood) {
  const j = d.j;
  const partial = !!e.q;
  const note = (st.notes[d.n] && st.notes[d.n].t) || '';
  const prev = DAYS[d.n - 2], next = DAYS[d.n];
  $('tdDay').innerHTML = `
    <figure class="td-verse">${artSVG(d.u)}<span class="td-verse-shade"></span>
      <figcaption>${mood ? `<span class="pill">لأنك ${esc(mood.t)}</span>` : ''}
      <blockquote id="tdVerseText" class="${shown(e).length > 170 ? 'long' : ''}">${partial ? esc(e.q) : versesHTML(e, d)}</blockquote>
      <p class="td-verse-ref">${refLabel(d)}${partial ? ' · جزء من الآية' : ''}</p>
      ${partial ? '<button class="td-full" type="button" id="tdFull" aria-expanded="false">اقرأ الآية كاملة</button>' : ''}</figcaption></figure>
    ${prev && prev.j === j && isDone(prev.n) ? `<p class="td-thread"><span>الخيط اللي يربط الأيام</span>أمس وقفت عند «${esc(prev.t)}». واليوم نكمّل من نفس الخيط.</p>` : ''}
    <h1 class="td-title">${esc(d.t)}</h1>
    <div class="td-prose">${e.td.map(p => `<p>${prose(p)}</p>`).join('')}</div>
    ${e.w ? `<div class="td-word"><span class="td-word-k">كلمة من الآية</span><b>${esc(e.w[0])}</b><span>${esc(e.w[1])}</span></div>` : ''}
    <section class="td-card td-amal"><h2>${I.hand}عمل اليوم</h2><p>${prose(e.am)}</p></section>
    <section class="td-card td-sual"><h2>${I.pen}سؤال تتأمل فيه</h2><p>${prose(e.su)}</p>
      <label class="td-note"><span>اكتب اللي في خاطرك</span><textarea id="tdNote" rows="5" maxlength="4000" placeholder="اكتب براحتك، ما أحد بيقراه غيرك.">${esc(note)}</textarea></label>
      <p class="td-saved" id="tdSaved" aria-live="polite">${note ? 'محفوظ في دفترك على هالجهاز' : 'ينحفظ تلقائي في دفترك، على هالجهاز بس'}</p></section>
    <div class="td-finish" id="tdFinish"></div>
    <div class="td-acts"><button class="btn ghost" type="button" id="tdShare">${I.share}شارك الآية</button></div>
    <p class="toast-inline" id="tdMsg" aria-live="polite"></p>
    <nav class="td-pn" aria-label="اليوم السابق والتالي">${prev ? `<a href="#tadabbur/d/${prev.n}"><span>اليوم اللي قبل</span><b>${esc(prev.t)}</b></a>` : '<span></span>'}${next ? `<a href="#tadabbur/d/${next.n}" class="n"><span>اليوم اللي بعد</span><b>${esc(next.t)}</b></a>` : '<span></span>'}</nav>
    <p class="td-src">المعنى من: ${e.src}.</p>`;

  const full = $('tdFull');
  if (full) full.onclick = () => {
    const open = full.getAttribute('aria-expanded') !== 'true';
    full.setAttribute('aria-expanded', String(open));
    const box = $('tdVerseText');
    box.innerHTML = open ? versesHTML(e, d) : esc(e.q);
    box.classList.toggle('long', (open ? e.v.join(' ') : e.q).length > 170);
    full.textContent = open ? 'رجّع الجزء المختار' : 'اقرأ الآية كاملة';
  };
  const ta = $('tdNote');
  let nt = 0;
  ta.oninput = () => {
    const t = ta.value;
    if (t.trim()) st.notes[d.n] = { t, at: (st.notes[d.n] && st.notes[d.n].at) || today(), up: today() }; else delete st.notes[d.n];
    save();
    $('tdSaved').textContent = 'ينحفظ...';
    clearTimeout(nt); nt = setTimeout(() => { const el = $('tdSaved'); if (el && ta.isConnected) el.textContent = t.trim() ? 'محفوظ في دفترك على هالجهاز' : 'ينحفظ تلقائي في دفترك، على هالجهاز بس'; }, 600);
  };
  $('tdShare').onclick = () => shareVerse(d, e);
  finishUI(d);
}
function finishUI(d) {
  const box = $('tdFinish'); if (!box) return;
  if (isDone(d.n)) {
    const nx = DAYS[d.n];
    box.className = 'td-finish done';
    box.innerHTML = `<div class="tick">${I.check}</div><p class="td-finish-t">تمّ تدبّر هاليوم</p>
      ${st.done[d.n] === today() && nx ? `<p class="td-finish-n">آية بكرة: ${esc(nx.t)}</p>` : ''}`;
  } else {
    box.className = 'td-finish';
    box.innerHTML = `<button class="btn primary" type="button" id="tdDone">تمّ تدبّر اليوم</button>`;
    $('tdDone').onclick = () => {
      st.done[d.n] = today(); st.last = d.n; st.lastDate = today(); saveNow();
      finishUI(d);
    };
  }
}

// ---------- share a verse as a picture ----------
function wrapLines(x, text, maxW) {
  const lines = []; let cur = '';
  for (const w of text.split(' ')) {
    const t = cur ? cur + ' ' + w : w;
    if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
async function shareVerse(d, e) {
  if (typeof SHARE !== 'undefined') return SHARE.open({ k: 'verse', label: 'تدبّر اليوم', title: d.t, at: { s: d.u, a: d.a, q: shown(e) }, num: d.u, link: 'tadabbur/d/' + d.n, id: 'td' + d.n });
  const msg = $('tdMsg');
  try {
    const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W * .5, H);
    g.addColorStop(0, `hsl(${d.j.hue} 52% 24%)`); g.addColorStop(1, `hsl(${(d.j.hue + 34) % 360} 58% 11%)`);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const glow = x.createRadialGradient(W * .78, H * .16, 0, W * .78, H * .16, 620);
    glow.addColorStop(0, `hsla(${(d.j.hue + 40) % 360},85%,66%,.45)`); glow.addColorStop(1, 'hsla(0,0%,0%,0)');
    x.fillStyle = glow; x.fillRect(0, 0, W, H);
    await document.fonts.load('700 60px Vazirmatn', 'آ'); await document.fonts.load('500 30px Vazirmatn', 'آ');
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff';
    const text = shown(e);
    let size = 64, lines;
    for (;;) { x.font = `700 ${size}px Vazirmatn, sans-serif`; lines = wrapLines(x, text, W - 200); if (lines.length * size * 1.95 < H - 520 || size <= 30) break; size -= 4; }
    const lh = size * 1.95; let y = (H - 140) / 2 - (lines.length - 1) * lh / 2 + size * .2;
    for (const l of lines) { x.fillText(l, W / 2, y); y += lh; }
    x.globalAlpha = .82; x.font = '500 34px Vazirmatn, sans-serif'; x.fillText(refLabel(d), W / 2, y + 20);
    x.globalAlpha = .6; x.font = '500 28px Vazirmatn, sans-serif'; x.fillText('قصص السور · تدبّر اليوم', W / 2, H - 80);
    x.globalAlpha = 1;
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    const file = new File([blob], `tadabbur-${d.n}.png`, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: `${text}\n${refLabel(d)}` }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (msg) msg.textContent = 'نزّلنا لك صورة الآية.';
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    try { await navigator.clipboard.writeText(`${shown(e)}\n${refLabel(d)}`); if (msg) msg.textContent = 'نسخنا لك الآية.'; }
    catch (e2) { if (msg) msg.textContent = 'ما قدرنا نشاركها من هالمتصفح.'; }
  }
}

// ---------- journal ----------
const dateLabel = k => { const [y, m, dd] = k.split('-').map(Number); return new Date(y, m - 1, dd).toLocaleDateString('ar-SA-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long', year: 'numeric' }); };
function renderJournal() {
  const items = Object.entries(st.notes).filter(([, v]) => v && v.t && v.t.trim()).map(([n, v]) => ({ d: DAYS[n - 1], v })).filter(x => x.d)
    .sort((a, b) => (b.v.up || b.v.at).localeCompare(a.v.up || a.v.at) || b.d.n - a.d.n);
  let h = head('دفتري', 'journal');
  if (!items.length) {
    h += `<div class="td-emptybox"><div class="td-emptyart">${I.pen}</div><p class="td-allset-t">دفترك لسه فاضي</p><p>كل يوم معه سؤال. اكتب جوابك تحته، ويتجمع لك هنا دفتر كامل عن رحلتك مع القرآن.</p><a class="btn primary" href="#tadabbur">روح لتدبّر اليوم</a></div>`;
    host.innerHTML = h; return;
  }
  h += `<p class="td-sub">${AR(items.length)} ${items.length <= 10 && items.length > 2 ? 'كتابات' : 'كتابة'} · محفوظة على هالجهاز بس، ما تطلع لأحد.</p>
    <label class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="tdQ" type="search" placeholder="دوّر في دفترك" autocomplete="off"></label>
    <div class="td-notes" id="tdNotes">`;
  for (const { d, v } of items) {
    h += `<article class="td-n" style="${hueStyle(d.j)}" data-text="${esc((v.t + ' ' + d.t + ' ' + d.s + ' ' + d.j.name).toLowerCase())}">
      <a href="#tadabbur/d/${d.n}"><p class="td-n-meta">${dateLabel(v.up || v.at)} · ${d.j.name}</p><h3>${esc(d.t)}</h3><p class="td-n-ref">${refLabel(d)}</p></a>
      <p class="td-n-text">${esc(v.t)}</p></article>`;
  }
  h += `</div><p class="empty" id="tdNoHit" hidden>ما لقينا شي بهالكلمة.</p>
    <div class="td-tools"><button class="btn ghost small" type="button" id="tdExport">نزّل دفتري كملف</button></div>`;
  host.innerHTML = h;
  $('tdQ').oninput = e => {
    const q = e.target.value.trim().toLowerCase(); let hit = 0;
    host.querySelectorAll('.td-n').forEach(el => { const ok = !q || el.dataset.text.includes(q); el.hidden = !ok; if (ok) hit++; });
    $('tdNoHit').hidden = hit > 0;
  };
  $('tdExport').onclick = () => {
    const txt = 'دفتري · تدبّر اليوم\n\n' + items.map(({ d, v }) => `${dateLabel(v.up || v.at)}\n${d.t} (${refLabel(d)})\n\n${v.t}\n`).join('\n----------\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain;charset=utf-8' })); a.download = 'daftari.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
}

// ---------- entry points used by app.js ----------
function owns(h) { return h === 'tadabbur' || h.startsWith('tadabbur/'); }
function show(h, a) {
  api = a || {};
  host = $('tadabbur');
  sub = h === 'tadabbur' ? '' : h.slice('tadabbur/'.length);
  const m = /^d\/(\d+)$/.exec(sub);
  const jm = /^j\/([a-z]+)$/.exec(sub);
  host.classList.toggle('td-reading', !!m);
  if (m && DAYS[m[1] - 1]) renderDay(DAYS[m[1] - 1]);
  else if (jm && byId[jm[1]]) renderJourney(byId[jm[1]]);
  else if (sub === 'journeys') renderJourneys();
  else if (sub === 'journal') renderJournal();
  else { sub = ''; renderToday(); }
}
// The small card on the home screen.
function home(el) {
  if (!el) return;
  const d = todayDay(), done = doneToday();
  if (!d) { el.hidden = true; return; }
  el.hidden = false;
  el.href = '#tadabbur/d/' + d.n;
  el.style.setProperty('--h', d.j.hue);
  el.innerHTML = `<span class="td-home-ic">${done ? I.check : I.star}</span><span class="td-home-in"><span class="td-home-k">${done ? 'تمّ تدبّر اليوم' : 'تدبّر اليوم · ٣ دقايق'}</span>
    <span class="td-home-t">${esc(d.t)}</span><span class="td-home-s">${refLabel(d)} · ${d.j.name}</span></span>${I.chev}`;
}
// For the guided layer (src/rihla.js): the year's days, their texts, and marking a day done from a session.
function markDone(n) {
  if (isDone(n)) return;
  st.done[n] = today(); st.last = n; st.lastDate = today(); saveNow();
}
function setNote(n, t) { if (t && t.trim()) st.notes[n] = { t, at: (st.notes[n] && st.notes[n].at) || today(), up: today() }; else delete st.notes[n]; save(); }
const api2 = { days: DAYS, entry, shown, isDone, markDone, setNote, todayDay, doneToday, moods: D.moods, journeys: D.journeys, refLabel, ayahLabel, state: st };
return { owns, show, home, api: api2, _state: st };
})();
