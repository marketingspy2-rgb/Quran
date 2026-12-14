// The fourth wave of sections (scripts/wave4.mjs), added to the second-wave engine (src/extra.js) through EXTRA.UI:
// رحلة ختمة (a planner: finish the Quran or memorise it, today's portion read inside the app, reminders, progress),
// التفسير الموضوعي (topics walked station by station), أسماء الله الحسنى (a sky of names), خواتيم الآيات (guess the
// ending), أخلاق القرآن والأسرة (by trait or by your role at home), السيرة (a timeline of years with a map).
// Motion is gentle and stops under prefers-reduced-motion. Plans, ticks and scores stay on this device.
const WAVE4 = (() => {
'use strict';
const { UI, kit: K } = EXTRA;
const { $, AR, esc, prose, paras, I, hue, card, hero, searchBox, savedLink, defaultHome, versesBlock, ayahLabel, draftNote, isRead, st, save, SEC } = K;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const strip = t => String(t).replace(/[ً-ْٰۡ-ۭـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const where = (d, v) => `سورة ${d.names[v.s - 1]} · ${ayahLabel(v.a)}`;
const fig = (d, v, cls = '', body) => `<figure class="x-verse ${cls}"><blockquote>${body || esc(v.q)}</blockquote><figcaption>${where(d, v)}</figcaption></figure>`;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ic = {
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  bell: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 16.5V11a6 6 0 0112 0v5.5l1.5 2h-15zM10 20.5a2.2 2.2 0 004 0"/></svg>',
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/></svg>',
  open: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h6.5A2.5 2.5 0 0113 8v12a2 2 0 00-2-2H4zM20 5.5h-6.5A2.5 2.5 0 0011 8v12a2 2 0 012-2h7z"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 4.5h11l-2 4 2 4H6"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z"/></svg>',
  map: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5l-5 2v13l5-2 6 2 5-2v-13l-5 2z"/><path d="M9 4.5v13M15 6.5v13"/></svg>',
  route: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8 18h6.5a3.5 3.5 0 000-7h-5a3.5 3.5 0 010-7H16"/></svg>',
};

// ======================================================================================================
// رحلة ختمة
// ======================================================================================================
// A plan: { mode: 'khatma', days, from, start } or { mode: 'hifz', dir: 'back'|'fwd', per, start }.
// khatma: pos = the last page read. Each day fixes its portion the first time it is seen: the pages left over the days
// left, so a missed day spreads over the rest instead of piling up. hifz: pos = how many verses of the order are learnt.
const KKEY = 'qisas-khatma-v1';
const ks = { plan: null, pos: 0, days: {}, done: 0, time: '05:00', tip: 0 };
try { Object.assign(ks, JSON.parse(localStorage.getItem(KKEY) || '{}')); } catch (e) {}
const ksave = () => { try { localStorage.setItem(KKEY, JSON.stringify(ks)); } catch (e) {} };
const ymd = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
const dayN = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const plural = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n >= 3 && n <= 10 ? `${AR(n)} ${few}` : `${AR(n)} ${many}`;
const pagesW = n => plural(n, 'صفحة وحدة', 'صفحتين', 'صفحات', 'صفحة');
const daysW = n => plural(n, 'يوم واحد', 'يومين', 'أيام', 'يوم');
const ayatW = n => plural(n, 'آية وحدة', 'آيتين', 'آيات', 'آية');
let MUS = null, NAMES = null; // the page index from khatma.json: pages [[s1, a1, s2, a2]], juz [first page of each juz]
const juzOfPage = p => { let j = 1; MUS.juz.forEach((f, i) => { if (p >= f) j = i + 1; }); return j; };
const pageOf = (s, a) => { const i = MUS.pages.findIndex(([s1, a1, s2, a2]) => (s > s1 || s === s1 && a >= a1) && (s < s2 || s === s2 && a <= a2)); return i + 1; };
const pageLabel = p => { const [s1, a1] = MUS.pages[p - 1]; return `سورة ${NAMES[s1 - 1]}، ${ayahLabel(a1)}`; };
// hifz order: surah by surah (from الناس back to الفاتحة, or from الفاتحة on), verses in order inside each
const VCOUNT = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];
const order = dir => { const o = []; const ss = dir === 'back' ? [...Array(114)].map((_, i) => 114 - i) : [...Array(114)].map((_, i) => i + 1); for (const s of ss) for (let a = 1; a <= VCOUNT[s - 1]; a++) o.push([s, a]); return o; };
let ORD = null; const ord = () => (ORD && ORD.dir === ks.plan.dir ? ORD : (ORD = Object.assign(order(ks.plan.dir), { dir: ks.plan.dir })));
const TOTAL_V = VCOUNT.reduce((a, b) => a + b, 0);

// today's portion, fixed the first time it is asked for today
function today() {
  const p = ks.plan; if (!p) return null;
  const t = ymd(), k = ks.days[t];
  if (k && k.from !== undefined) return k;
  let x;
  if (p.mode === 'khatma') {
    const left = 604 - ks.pos; if (left <= 0) return null;
    const passed = Math.max(0, dayN(t) - dayN(p.start)), daysLeft = Math.max(1, p.days - passed);
    const n = Math.max(1, Math.ceil(left / daysLeft));
    x = { from: ks.pos + 1, to: Math.min(604, ks.pos + n) };
  } else {
    const o = ord(); if (ks.pos >= o.length) return null;
    let to = Math.min(o.length, ks.pos + p.per);
    // don't leave a tail of a surah smaller than half a portion for tomorrow
    const [s] = o[to - 1]; let end = to; while (end < o.length && o[end][0] === s) end++;
    if (end - to > 0 && end - to <= Math.ceil(p.per / 2)) to = end;
    x = { from: ks.pos + 1, to };
  }
  ks.days[t] = Object.assign(k || {}, x); ksave();
  return ks.days[t];
}
const doneToday = () => { const k = ks.days[ymd()]; return !!(k && k.ok); };
function streak() {
  let n = 0; const d = new Date(); if (!doneToday()) d.setDate(d.getDate() - 1);
  while (ks.days[ymd(d)] && ks.days[ymd(d)].ok) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
// what to review today (hifz): the last five days' new portions, and one older portion going round in turn
function reviews() {
  const o = ord(), learnt = ks.pos, per = ks.plan.per, near = Math.min(learnt, per * 5);
  const out = [];
  if (near > 0) out.push({ k: 'near', t: 'مراجعة قريبة', s: 'اللي حفظته في آخر خمسة أيام', from: learnt - near + 1, to: learnt });
  const older = learnt - near;
  if (older > 0) { const size = Math.min(older, per * 10), turns = Math.ceil(older / size), i = (dayN(ymd()) % turns); const from = i * size + 1;
    out.push({ k: 'far', t: 'مراجعة بعيدة', s: 'جزء من حفظك القديم، كل يوم جزء', from, to: Math.min(older, from + size - 1) }); }
  return out;
}
const vRange = (from, to) => { const o = ord(), [s1, a1] = o[from - 1], [s2, a2] = o[to - 1];
  return s1 === s2 ? `سورة ${NAMES[s1 - 1]}، ${ayahLabel(a1 === a2 ? a1 : `${a1}-${a2}`)}` : `من سورة ${NAMES[s1 - 1]} ${AR(a1)} إلى سورة ${NAMES[s2 - 1]} ${AR(a2)}`; };
const portionLabel = x => ks.plan.mode === 'khatma'
  ? (x.from === x.to ? `صفحة ${AR(x.from)}` : `من صفحة ${AR(x.from)} إلى ${AR(x.to)}`)
  : vRange(x.from, x.to);
const progress = () => ks.plan.mode === 'khatma' ? ks.pos / 604 : ks.pos / TOTAL_V;

// the reminder: a daily event the reader adds to their phone's calendar (the app can't wake itself up when closed)
function icsFile() {
  const [h, m] = ks.time.split(':').map(Number), d = new Date(); d.setHours(h, m, 0, 0);
  const z = n => String(n).padStart(2, '0'), stamp = `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}T${z(h)}${z(m)}00`;
  const url = location.origin + location.pathname + '#khatma';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//qisas//khatma//AR', 'BEGIN:VEVENT', `UID:khatma-${Date.now()}@qisas`, `DTSTAMP:${stamp}`, `DTSTART:${stamp}`, 'DURATION:PT20M', 'RRULE:FREQ=DAILY',
    'SUMMARY:وردك من القرآن', `DESCRIPTION:افتح رحلة ختمة: ${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:وردك من القرآن ينتظرك', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function downloadIcs() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([icsFile()], { type: 'text/calendar' })); a.download = 'ورد-القرآن.ics';
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
// When the app is opened after the reminder time and today's portion isn't read: one gentle notification a day, if allowed.
function nudge() {
  if (!ks.plan || !ks.remind || doneToday() || ks.nudged === ymd()) return;
  const [h, m] = ks.time.split(':').map(Number), now = new Date();
  if (now.getHours() * 60 + now.getMinutes() < h * 60 + m) return;
  ks.nudged = ymd(); ksave();
  try { if ('Notification' in window && Notification.permission === 'granted' && navigator.serviceWorker) navigator.serviceWorker.ready.then(r => r.showNotification('وردك من القرآن', { body: 'وردك اليوم ينتظرك. افتحه وكمّل رحلتك.', tag: 'khatma', lang: 'ar', dir: 'rtl', data: { url: '#khatma' } })); } catch (e) {}
}

const ring = (frac, big) => { const r = big ? 52 : 15.5, c = 2 * Math.PI * r, w = big ? 10 : 4, box = big ? 124 : 36;
  return `<svg class="kh-ring" viewBox="0 0 ${box} ${box}" aria-hidden="true"><circle cx="${box / 2}" cy="${box / 2}" r="${r}" fill="none" stroke="var(--surface2)" stroke-width="${w}"/>
    <circle class="kh-ring-v" cx="${box / 2}" cy="${box / 2}" r="${r}" fill="none" stroke="var(--x)" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - frac)).toFixed(1)}" style="--c:${c.toFixed(1)}"/></svg>`; };

// The card on the home screen: today's portion, or an invitation.
function homeCard(el) {
  if (!el) return;
  const S = SEC.khatma; if (!S) { el.hidden = true; return; }
  el.hidden = false; el.style.cssText = `--h:${S.hue}`;
  if (!ks.plan) {
    el.innerHTML = `<span class="kh-home-ic">${ic.open}</span><span class="kh-home-in"><span class="kh-home-k">رحلة ختمة</span><span class="kh-home-t">ابدأ ختمتك أو حفظك اليوم</span><span class="kh-home-s">اختر المدة، والتطبيق يقسم لك الورد كل يوم</span></span><svg class="chev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>`;
    return;
  }
  const ok = doneToday(), sk = streak(), frac = progress();
  const lbl = ks.plan.mode === 'khatma' ? 'ورد ختمتك اليوم' : 'حفظك اليوم';
  let sub = ok ? 'خلّصت وردك اليوم، الله يتقبل' : '';
  if (!ok && MUS) { const x = today(); sub = x ? portionLabel(x) : 'خلّصت الخطة كلها'; }
  else if (!ok) sub = 'وردك ينتظرك';
  el.innerHTML = `<span class="kh-home-ring">${ring(frac)}<b>${AR(Math.round(frac * 100))}٪</b></span><span class="kh-home-in"><span class="kh-home-k">${lbl}${sk ? ` · ${ic.flag}${AR(sk)}` : ''}</span><span class="kh-home-t">${ok ? 'تم بحمد الله' : 'افتح وردك'}</span><span class="kh-home-s">${esc(sub)}</span></span>${ok ? `<span class="kh-home-ok">${ic.check}</span>` : '<svg class="chev" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>'}`;
  el.classList.toggle('ok', ok);
  nudge();
}

const KH_DAYS = [[7, 'أسبوع'], [10, 'عشرة أيام'], [15, 'نص شهر'], [30, 'شهر'], [60, 'شهرين'], [120, 'أربعة شهور']];
const KH_PER = [[3, 'ثلاث آيات'], [5, 'خمس آيات'], [7, 'سبع آيات'], [10, 'عشر آيات'], [15, 'خمس عشرة آية']];
function setupScreen(s, d) {
  const cur = ks.plan;
  K.root().innerHTML = `<div class="kh-setup" style="${hue(SEC[s].hue)}">
    <div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <h1 class="x-h1">${cur ? 'غيّر خطتك' : 'وش تبي تسوي؟'}</h1>
    <p class="x-sub">اختر، والتطبيق يقسم لك الورد. تقدر تغيّر متى ما بغيت.</p>
    <div class="kh-modes" role="radiogroup" aria-label="نوع الخطة">
      <button type="button" role="radio" data-m="khatma" aria-checked="${!cur || cur.mode === 'khatma'}"><span class="kh-mode-ic">${ic.open}</span><b>أختم القرآن</b><small>أقرأ المصحف كامل في مدة أختارها</small></button>
      <button type="button" role="radio" data-m="hifz" aria-checked="${!!cur && cur.mode === 'hifz'}"><span class="kh-mode-ic">${I.spark}</span><b>أحفظ وأراجع</b><small>آيات جديدة كل يوم، ومراجعة اللي قبلها</small></button>
    </div>
    <div class="kh-opt" id="khOptK">
      <h2 class="x-h2">في كم يوم تبي تختم؟</h2>
      <div class="kh-pills" id="khDays">${KH_DAYS.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="${(cur && cur.days || 30) === n}"><b>${t}</b><small>${pagesW(Math.ceil(604 / n))} في اليوم</small></button>`).join('')}</div>
      <label class="kh-row"><span>تبدأ من صفحة</span><input id="khFrom" type="number" inputmode="numeric" min="1" max="604" value="${cur && cur.mode === 'khatma' ? ks.pos + 1 : 1}"></label>
      <p class="kh-fine">لو كنت بديت ختمة من قبل، اكتب الصفحة اللي وقفت عندها، ونكمّل منها.</p>
    </div>
    <div class="kh-opt" id="khOptH" hidden>
      <h2 class="x-h2">كم آية جديدة في اليوم؟</h2>
      <div class="kh-pills" id="khPer">${KH_PER.map(([n, t]) => `<button type="button" data-n="${n}" aria-pressed="${(cur && cur.per || 5) === n}"><b>${t}</b></button>`).join('')}</div>
      <h2 class="x-h2">من وين تبدأ؟</h2>
      <div class="u-seg kh-dir" role="group" aria-label="من وين تبدأ"><button type="button" data-dir="back" aria-pressed="${!cur || cur.dir !== 'fwd'}">من جزء عمّ (الناس)</button><button type="button" data-dir="fwd" aria-pressed="${!!cur && cur.dir === 'fwd'}">من الفاتحة والبقرة</button></div>
      <p class="kh-fine">أغلب الناس يبدؤون الحفظ من آخر المصحف لأن سوره قصيرة. وكل يوم بنعطيك مع الجديد مراجعة للي حفظته.</p>
    </div>
    <h2 class="x-h2">${ic.bell}وقت التذكير</h2>
    <label class="kh-row"><span>كل يوم الساعة</span><input id="khTime" type="time" value="${esc(ks.time)}"></label>
    <button class="btn primary kh-go" id="khGo" type="button">${cur ? 'احفظ الخطة' : 'يلا نبدأ'}</button>
    ${cur ? '<button class="btn ghost small kh-stop" id="khStop" type="button">أوقف الخطة</button>' : ''}
  </div>`;
  let mode = !cur || cur.mode === 'khatma' ? 'khatma' : 'hifz';
  const showMode = () => { $('khOptK').hidden = mode !== 'khatma'; $('khOptH').hidden = mode !== 'hifz'; K.root().querySelectorAll('.kh-modes button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === mode))); };
  K.root().querySelectorAll('.kh-modes button').forEach(b => b.onclick = () => { mode = b.dataset.m; showMode(); });
  const pick = id => { const box = $(id); box.querySelectorAll('button').forEach(b => b.onclick = () => box.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)))); };
  pick('khDays'); pick('khPer');
  K.root().querySelectorAll('.kh-dir button').forEach(b => b.onclick = () => K.root().querySelectorAll('.kh-dir button').forEach(x => x.setAttribute('aria-pressed', String(x === b))));
  showMode();
  $('khGo').onclick = () => {
    const val = id => +K.root().querySelector(`#${id} [aria-pressed="true"]`).dataset.n;
    const was = ks.plan;
    if (mode === 'khatma') {
      const from = Math.min(604, Math.max(1, Math.round(+String($('khFrom').value).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)) || 1)));
      ks.plan = { mode, days: val('khDays'), start: ymd() }; ks.pos = from - 1;
    } else {
      const dir = K.root().querySelector('.kh-dir [aria-pressed="true"]').dataset.dir;
      const keep = was && was.mode === 'hifz' && was.dir === dir;
      ks.plan = { mode, per: val('khPer'), dir, start: keep ? was.start : ymd() }; if (!keep) ks.pos = 0;
    }
    ks.time = $('khTime').value || '05:00';
    delete ks.days[ymd()]; ksave();
    location.hash = s;
    setTimeout(() => K.ctx().toast(was ? 'حفظنا خطتك الجديدة' : 'بسم الله، بدأت رحلتك'), 300);
  };
  if ($('khStop')) $('khStop').onclick = () => { ks.plan = null; delete ks.days[ymd()]; ksave(); location.hash = s; };
}

// The last days as small squares: read, missed, today, ahead.
function strip14() {
  const out = [], d = new Date(); d.setDate(d.getDate() - 20);
  const start = ks.plan ? dayN(ks.plan.start) : 0;
  for (let i = 0; i < 28; i++) { const k = ymd(d), n = dayN(k), t = ymd(), x = ks.days[k];
    const c = x && x.ok ? 'ok' : k === t ? 'now' : n > dayN(t) ? 'ahead' : n < start ? 'before' : 'miss';
    out.push(`<i class="kh-d ${c}" title="${k}"></i>`); d.setDate(d.getDate() + 1); }
  return `<div class="kh-days" aria-label="آخر الأيام">${out.join('')}</div>`;
}
function khatmaHome(s, d) {
  const tip = d.items.length ? d.items[(dayN(ymd()) % d.items.length)] : null;
  const adab = d.items.length ? `<h2 class="x-h2">${I.leaf}قبل ما تقرأ<small>${AR(d.items.length)} وقفة</small></h2><div class="x-list">${d.items.map(e => card(s, d, e, true)).join('')}</div>` : '';
  if (!ks.plan) {
    K.root().innerHTML = `${hero(s, d)}
      <div class="kh-start"><div class="kh-start-art" aria-hidden="true"><i></i><i></i><i></i></div>
        <h2>ختمة أو حفظ، بخطة تناسبك</h2>
        <p>تختار المدة أو عدد الآيات، والتطبيق يقسم لك الورد كل يوم، وتقرأه هنا صفحة صفحة، وتشوف تقدمك يكبر. ولو فاتك يوم، نوزع الباقي على الأيام الجاية بدون ما يتكدس عليك.</p>
        <a class="btn primary" href="#${s}/new">ابدأ خطتك</a></div>
      ${adab}${draftNote}`;
    return;
  }
  const p = ks.plan, x = today(), ok = doneToday(), frac = progress(), sk = streak();
  const mode = p.mode === 'khatma';
  const passed = Math.max(0, dayN(ymd()) - dayN(p.start));
  let pace = '';
  if (mode) { const left = 604 - ks.pos, dl = Math.max(0, p.days - passed); pace = left <= 0 ? 'خلّصت الختمة' : dl > 0 ? `باقي ${pagesW(left)} في ${daysW(dl)}` : `باقي ${pagesW(left)}، والمدة خلصت. نكمل بنفس الورد`; }
  else pace = `حفظت ${ayatW(ks.pos)} من ${AR(TOTAL_V)}`;
  const finished = !x && !ok;
  const rv = !mode ? reviews() : [];
  const tk = ks.days[ymd()] || {};
  K.root().innerHTML = `<div class="kh-top" style="${hue(SEC[s].hue)}">
      <div class="x-top"><a class="round" href="#sections" aria-label="الأقسام">${I.back}</a><span class="x-top-act"><a class="round" href="#${s}/new" aria-label="غيّر الخطة">${I.swap}</a></span></div>
      <div class="kh-dash"><div class="kh-big">${ring(frac, true)}<span><b>${AR(Math.round(frac * 100))}٪</b><small>${mode ? 'من المصحف' : 'من الحفظ'}</small></span></div>
        <div class="kh-dash-in"><span class="kh-k">${mode ? `ختمة في ${daysW(p.days)}` : `حفظ ${KH_PER.find(z => z[0] === p.per)[1]} في اليوم`}${ks.done ? ` · ختمت ${plural(ks.done, 'مرة', 'مرتين', 'مرات', 'مرة')}` : ''}</span>
          <b class="kh-pace">${pace}</b><span class="kh-streak">${ic.flag}${sk ? `${daysW(sk)} ورا بعض` : 'ابدأ سلسلتك اليوم'}</span></div></div>
      ${strip14()}
    </div>
    ${finished ? `<div class="kh-today done-all"><h2>${mode ? 'ختمت القرآن، ما شاء الله تبارك الله' : 'حفظت كل الخطة، ما شاء الله'}</h2><p>الله يجعله شاهد لك. تبي تبدأ ختمة جديدة؟</p><a class="btn primary" href="#${s}/new">خطة جديدة</a></div>` : `
    <div class="kh-today${ok ? ' ok' : ''}" style="${hue(SEC[s].hue)}"><span class="kh-today-k">${ok ? 'خلّصت وردك اليوم' : 'وردك اليوم'}</span>
      <h2>${esc(portionLabel(x))}</h2>
      <p>${mode ? `${pagesW(x.to - x.from + 1)} · ${x.from === x.to ? '' : `تبدأ من ${esc(pageLabel(x.from))} · `}الجزء ${AR(juzOfPage(x.from))}` : ayatW(x.to - x.from + 1) + ' جديدة'}</p>
      <div class="kh-today-act"><a class="btn primary" href="#${s}/read">${ic.open}${ok ? 'اقرأه مرة ثانية' : 'اقرأ وردك'}</a>${ok ? `<span class="kh-ok-badge">${ic.check}تم</span>` : `<button class="btn ghost" id="khMark" type="button">${ic.check}قرأته من مصحفي</button>`}</div>
    </div>`}
    ${rv.length && !finished ? `<div class="kh-rev">${rv.map(r => `<label class="kh-rev-i${tk[r.k] ? ' on' : ''}"><input type="checkbox" data-k="${r.k}"${tk[r.k] ? ' checked' : ''}><span class="u-do-box">${ic.check}</span><span class="kh-rev-in"><b>${r.t}</b><small>${esc(vRange(r.from, r.to))}</small></span><a class="kh-rev-go" href="#${s}/read/${r.k}" aria-label="اقرأ">${ic.open}</a></label>`).join('')}</div>` : ''}
    ${tip && !finished ? `<a class="kh-tip" href="#${s}/e/${tip.id}" style="${hue(SEC[s].hue)}"><span class="kh-tip-k">${I.leaf}وقفة اليوم</span><b>${esc(tip.t)}</b>${tip.tip ? `<span>${esc(tip.tip)}</span>` : ''}</a>` : ''}
    <div class="kh-remind" style="${hue(SEC[s].hue)}"><h2 class="x-h2">${ic.bell}التذكير<small>الساعة ${esc(ks.time)}</small></h2>
      <p class="x-sub">التطبيق ما يقدر يذكّرك وهو مسكّر، فأضف التذكير لتقويم جوالك مرة وحدة، ويجيك كل يوم بنفس الوقت.</p>
      <div class="kh-remind-act"><button class="btn ghost small" id="khIcs" type="button">${ic.cal}أضف التذكير لتقويمك</button>${'Notification' in window ? `<button class="btn ghost small" id="khNotif" type="button" aria-pressed="${!!ks.remind}">${ic.bell}${ks.remind ? 'التنبيه داخل التطبيق شغّال' : 'نبّهني لما أفتح التطبيق'}</button>` : ''}</div></div>
    ${adab}${draftNote}`;
  if ($('khMark')) $('khMark').onclick = () => finishToday(s);
  K.root().querySelectorAll('.kh-rev input').forEach(c => c.onchange = () => { const t = ks.days[ymd()]; t[c.dataset.k] = c.checked ? 1 : 0; ksave(); c.closest('.kh-rev-i').classList.toggle('on', c.checked); });
  $('khIcs').onclick = () => { downloadIcs(); K.ctx().toast('افتح الملف واختر «إضافة للتقويم»'); };
  if ($('khNotif')) $('khNotif').onclick = async () => {
    if (ks.remind) { ks.remind = false; ksave(); khatmaHome(s, d); return; }
    let ok2 = Notification.permission === 'granted';
    if (!ok2 && Notification.permission !== 'denied') ok2 = (await Notification.requestPermission()) === 'granted';
    if (!ok2) { K.ctx().toast('التنبيهات مقفلة من إعدادات المتصفح'); return; }
    ks.remind = true; ksave(); K.ctx().toast('بننبهك إذا فتحت التطبيق بعد الساعة ' + ks.time + ' وما قرأت وردك'); khatmaHome(s, d);
  };
  if (!still()) { const v = K.root().querySelector('.kh-big .kh-ring-v'); if (v) v.animate([{ strokeDashoffset: v.style.getPropertyValue('--c') }, { strokeDashoffset: v.getAttribute('stroke-dashoffset') }], { duration: 1100, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
}
function finishToday(s) {
  const x = today(); if (!x) return;
  const t = ks.days[ymd()]; if (t.ok) return;
  t.ok = 1; ks.pos = Math.max(ks.pos, x.to);
  const end = ks.plan.mode === 'khatma' ? ks.pos >= 604 : ks.pos >= TOTAL_V;
  if (end && ks.plan.mode === 'khatma') ks.done = (ks.done || 0) + 1;
  ksave();
  const c = K.ctx();
  c.confetti(end ? ['#E4572E', '#FFB547', '#2EC4B6', '#5B8DEF'] : ['#2EC4B6', '#FFB547']);
  c.toast(end ? (ks.plan.mode === 'khatma' ? 'ختمت القرآن، الله يتقبل منك' : 'خلّصت خطة الحفظ، ما شاء الله') : 'الله يتقبل منك، نشوفك بكرة');
  if (location.hash !== '#' + s) location.hash = s; else EXTRA.show(s);
}

// The day's portion inside the app, page after page. Hifz: the verses can be hidden to test yourself.
const chunk = {};
const getChunk = c => (chunk[c] ||= fetch(`extra/khatma-t${c}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete chunk[c]; throw e; }));
async function pagesText(from, to) { const cs = [...new Set([...Array(to - from + 1)].map((_, i) => Math.ceil((from + i) / 20)))]; const got = await Promise.all(cs.map(getChunk)); const all = Object.assign({}, ...got); return [...Array(to - from + 1)].map((_, i) => [from + i, all[from + i]]); }
const verseHtml = ([s, a, t], test) => `${a === 1 ? `<span class="kh-sura"><b>سورة ${NAMES[s - 1]}</b>${s !== 1 && s !== 9 ? '<span>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</span>' : ''}</span>` : ''}<span class="kh-v${test ? ' hide' : ''}"${test ? ' tabindex="0" role="button" aria-label="اضغط عشان تشوف الآية"' : ''}>${esc(t)}</span> <span class="kh-n">${AR(a)}</span> `;
async function readScreen(s, d, which) {
  const p = ks.plan; if (!p) { location.hash = s; return; }
  const x = today(); if (!x && !which) { location.hash = s; return; }
  const R = K.root(); R.innerHTML = '<div class="x-loading" aria-live="polite"><i></i><i></i><i></i></div>';
  let html = '', title = '';
  try {
    if (p.mode === 'khatma') {
      const pages = await pagesText(x.from, x.to);
      title = portionLabel(x);
      html = pages.map(([pg, vs], i) => `<section class="kh-page" data-pg="${pg}" style="--i:${i}"><header><span>صفحة ${AR(pg)}</span><span>الجزء ${AR(juzOfPage(pg))}</span></header><p class="kh-text">${vs.map(v => verseHtml(v)).join('')}</p>
        ${pg < x.to ? `<button class="kh-here" type="button" data-pg="${pg}">${ic.flag}وقفت هنا</button>` : ''}</section>`).join('');
    } else {
      const r = which ? reviews().find(z => z.k === which) : x; if (!r) { location.hash = s; return; }
      const o = ord(), vs = o.slice(r.from - 1, r.to);
      const pgs = [...new Set(vs.map(([s1, a1]) => pageOf(s1, a1)))], pages = Object.fromEntries((await pagesText(Math.min(...pgs), Math.max(...pgs))).map(([pg, list]) => [pg, list]));
      const text = vs.map(([s1, a1]) => pages[pageOf(s1, a1)].find(v => v[0] === s1 && v[1] === a1));
      title = which ? r.t : portionLabel(x);
      html = `<div class="kh-test"><button class="btn ghost small" id="khTest" type="button" aria-pressed="false">${ic.eye}اختبر نفسك: اخفِ الآيات</button><small>اقرأ من حفظك، واضغط على أي آية عشان تتأكد.</small></div>
        <section class="kh-page"><header><span>${esc(vRange(r.from, r.to))}</span></header><p class="kh-text" id="khText">${text.map(v => verseHtml(v)).join('')}</p></section>`;
    }
  } catch (e) { R.innerHTML = `<div class="x-empty"><p>ما قدرنا نجيب الصفحات. تأكد من النت وجرّب مرة ثانية.</p></div>`; return; }
  if (decodeURIComponent(location.hash.slice(1)) !== `${s}/read${which ? '/' + which : ''}`) return;
  const ok = doneToday();
  R.innerHTML = `<div class="kh-read" style="${hue(SEC[s].hue)}"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
    <span class="kh-today-k">${which ? 'مراجعة' : p.mode === 'khatma' ? 'وردك اليوم' : 'حفظك اليوم'}</span><h1 class="x-h1">${esc(title)}</h1>
    ${html}
    ${which ? `<button class="btn primary kh-fin" id="khRevDone" type="button">${ic.check}راجعتها</button>` : ok ? `<p class="kh-fin-ok">${ic.check}خلّصت وردك اليوم، الله يتقبل منك</p>` : `<button class="btn primary kh-fin" id="khFin" type="button">${ic.check}خلّصت وردي</button>`}
    <p class="kh-fine">نص الآيات بالرسم الإملائي المشكول، والصفحات على ترقيم مصحف المدينة. للتلاوة الأدق اقرأ من مصحف مطبوع أو برسم المصحف.</p></div>`;
  window.scrollTo(0, 0);
  if ($('khFin')) $('khFin').onclick = () => finishToday(s);
  if ($('khRevDone')) $('khRevDone').onclick = () => { const t = ks.days[ymd()] || (ks.days[ymd()] = {}); t[which] = 1; ksave(); K.ctx().toast('زين، الله يثبته في قلبك'); location.hash = s; };
  R.querySelectorAll('.kh-here').forEach(b => b.onclick = () => { ks.pos = Math.max(ks.pos, +b.dataset.pg); ksave(); K.ctx().toast(`حفظنا مكانك: صفحة ${AR(b.dataset.pg)}`); b.classList.add('on'); });
  const tst = $('khTest');
  if (tst) {
    const box = $('khText'), vs = [...box.querySelectorAll('.kh-v')];
    tst.onclick = () => { const on = tst.getAttribute('aria-pressed') !== 'true'; tst.setAttribute('aria-pressed', String(on)); vs.forEach(v => { v.classList.toggle('hide', on); v.classList.remove('show'); v.tabIndex = on ? 0 : -1; }); };
    vs.forEach(v => { const reveal = () => { if (v.classList.contains('hide')) v.classList.toggle('show'); }; v.onclick = reveal; v.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); reveal(); } }; });
  }
  if (!still()) R.querySelectorAll('.kh-page').forEach(pg => pg.classList.add('in'));
}
UI.khatma = {
  route(s, d, kind, id) {
    MUS = d.mushaf; NAMES = d.names;
    if (kind === 'e' || kind === 'saved') return false;
    if (kind === 'new') setupScreen(s, d);
    else if (kind === 'read') readScreen(s, d, id);
    else khatmaHome(s, d);
    return true;
  },
};

// ======================================================================================================
// التفسير الموضوعي: twelve topics, each a road of stations; the station knows where it stands on its road
// ======================================================================================================
const stations = (d, g) => d.items.filter(e => e.g === g).sort((a, b) => a.st - b.st);
UI.mawdui = {
  home(s, d) {
    const S = SEC[s], used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
    const tiles = used.map(([k, t, h, line], i) => { const list = stations(d, k), r = list.filter(e => isRead(s, e.id)).length;
      return `<a class="md-tile" href="#${s}/t/${k}" style="${hue(h)};--i:${i}"><span class="md-tile-dots" aria-hidden="true">${list.map(e => `<i class="${isRead(s, e.id) ? 'on' : ''}"></i>`).join('')}</span>
        <b>${esc(t)}</b><small>${esc(line)}</small><span class="md-tile-n">${r ? `قرأت ${AR(r)} من ${AR(list.length)}` : `${AR(list.length)} محطات`}</span></a>`; }).join('');
    return `${hero(s, d)}<p class="x-sub md-intro">التفسير العادي يمشي مع المصحف آية آية. هنا العكس: نختار موضوع، ونجمع كل اللي قاله القرآن عنه من كل السور، ونمشي معه محطة محطة لين تطلع وعندك الصورة كاملة.</p>
      ${searchBox()}<div id="xMain"><h2 class="x-h2">${esc(S.ask)}</h2><div class="md-tiles">${tiles}</div>${d.ayat ? `<a class="md-all" href="#${s}/ayat">${ic.open}كل آيات المواضيع (${AR(d.ayat)} آية)${I.chev}</a>` : ''}${savedLink(s)}${draftNote}</div>`;
  },
  route(s, d, kind, id) {
    if (kind !== 't') return false;
    const g = d.group[id]; if (!g) { K.notFound(s); return true; }
    const list = stations(d, id);
    const next = list.find(e => !isRead(s, e.id)) || list[0];
    K.root().innerHTML = `<div class="md-topic" style="${hue(g.h)}"><div class="x-top"><a class="round" href="#${s}" aria-label="المواضيع">${I.back}</a></div>
      <span class="md-k">${ic.route}موضوع</span><h1 class="x-h1">${esc(g.t)}</h1><p class="x-sub">${esc(g.line)}</p>
      <a class="btn primary md-go" href="#${s}/e/${next.id}">${ic.play}${list.some(e => isRead(s, e.id)) ? 'كمّل من المحطة ' + AR(next.st) : 'ابدأ الرحلة'}</a>
      <ol class="md-road">${list.map((e, i) => `<li class="${isRead(s, e.id) ? 'done' : ''}${e === next ? ' cur' : ''}" style="--i:${i}"><a href="#${s}/e/${e.id}"><span class="md-st">${AR(e.st)}</span><span class="md-st-in"><b>${esc(e.t)}</b>${e.h ? `<small>${esc(e.h)}</small>` : ''}</span></a></li>`).join('')}</ol>
      ${d.ayat ? `<a class="md-all" href="#${s}/ayat/${id}">${ic.open}كل آيات «${esc(g.t)}» في القرآن${I.chev}</a>` : ''}${draftNote}</div>`;
    return true;
  },
  head(s, d, e) {
    const list = stations(d, e.g);
    return `<div class="md-where"><span>المحطة ${AR(e.st)} من ${AR(list.length)}</span><span class="md-where-dots" aria-hidden="true">${list.map(x => `<a href="#${s}/e/${x.id}" class="${x === e ? 'cur' : isRead(s, x.id) ? 'on' : ''}"></a>`).join('')}</span></div>`;
  },
  after(s, d, e) {
    const list = stations(d, e.g), nx = list[list.indexOf(e) + 1];
    return nx ? `<a class="md-next" href="#${s}/e/${nx.id}"><small>المحطة الجاية</small><b>${esc(nx.t)}</b>${I.chev}</a>`
      : `<a class="md-next end" href="#${s}/t/${e.g}"><small>وصلت آخر محطة في «${esc(d.group[e.g].t)}»</small><b>ارجع لخريطة الموضوع</b>${I.chev}</a>`;
  },
};

// ======================================================================================================
// أسماء الله الحسنى: a sky of names; each name with its meaning, the names it comes with, and what it changes in you
// ======================================================================================================
const nameOf = e => (e.nm && e.nm[0]) || e.t;
const findName = (d, w) => d.items.find(e => (e.nm || []).some(n => strip(n).replace(/^ال/, '').replace(/[ٌٍُِ]$/, '') === strip(w).replace(/^ال/, '').replace(/[ٌٍُِ]$/, '')));
UI.asma = {
  home(s, d) {
    const day = d.items[Math.floor(Date.now() / 864e5) % d.items.length];
    const used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
    const sky = d.items.map((e, i) => `<a class="as-n${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" data-g="${e.g}" style="${hue(d.group[e.g].h)};--i:${i};--d:${(i * 0.37) % 4}s">${esc(nameOf(e))}</a>`).join('');
    return `${hero(s, d)}${day ? `<a class="as-day" href="#${s}/e/${day.id}" style="${hue(d.group[day.g].h)}"><small>اسم اليوم</small><b>${esc(nameOf(day))}</b><span>${esc(day.mean || day.h)}</span></a>` : ''}
      ${searchBox()}<div id="xMain"><h2 class="x-h2">${I.spark}سماء الأسماء</h2><p class="x-sub">التسعة والتسعون كما جمعها ابن عثيمين من القرآن والسنة. اضغط على أي اسم، أو اختر باب تحت عشان يلمع.</p>
      <div class="as-tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-g="">الكل</button>${used.map(([k, t, h]) => `<button type="button" role="tab" aria-selected="false" data-g="${k}" style="${hue(h)}">${esc(t)}</button>`).join('')}</div>
      <div class="as-sky" id="asSky">${sky}</div>
      ${used.map(([k, t, h]) => `<h2 class="x-h2" id="xg-${k}" style="${hue(h)}"><span class="x-h2-ic">${I.spark}</span>${esc(t)}</h2><div class="x-list">${d.items.filter(e => e.g === k).map(e => card(s, d, e, true)).join('')}</div>`).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    const sky = $('asSky'); if (!sky) return;
    K.root().querySelectorAll('.as-tabs button').forEach(b => b.onclick = () => {
      K.root().querySelectorAll('.as-tabs button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      sky.querySelectorAll('.as-n').forEach(n => n.classList.toggle('dim', !!b.dataset.g && n.dataset.g !== b.dataset.g));
    });
  },
  head: (s, d, e) => `<div class="as-head"><b class="as-big">${esc(nameOf(e))}</b>${(e.nm || []).length > 1 ? `<span class="as-also">${e.nm.slice(1).map(esc).join(' · ')}</span>` : ''}${e.mean ? `<p>${esc(e.mean)}</p>` : ''}</div>`,
  mid(s, d, e) {
    const pairs = (e.pair || []).map(w => { const x = findName(d, w); return x && x !== e ? `<a class="as-pair" href="#${s}/e/${x.id}">${esc(w)}</a>` : `<span class="as-pair">${esc(w)}</span>`; }).join('');
    return pairs ? `<div class="as-pairs"><small>يجي في القرآن كثير مع</small><div>${pairs}</div></div>` : '';
  },
  after(s, d, e) {
    return `${e.athar ? `<div class="as-athar"><h2 class="x-h2">${I.leaf}أثره عليك</h2>${e.athar.map((t, k) => `<p style="--k:${k}"><span>${AR(k + 1)}</span>${esc(t)}</p>`).join('')}</div>` : ''}
      ${e.dua ? `<div class="as-dua"><small>ادعُ ربك بهالاسم، بدعاء من القرآن</small>${fig(d, e.dua)}</div>` : ''}`;
  },
};

// ======================================================================================================
// خواتيم الآيات: the ending is hidden until you guess it; and a round of eight from the whole section
// ======================================================================================================
const ending = (d, e, k) => { const x = e.end, opts = shuffle([x.end, ...x.alt]);
  return `<div class="kw-guess" id="kwG${k}" data-k="${k}"><small class="kw-k">${I.spark}خمّن الختام قبل ما تقرأ</small>
    <p class="kw-lead">${esc(x.lead)} <span class="kw-blank" aria-label="فراغ">${'<i></i>'.repeat(3)}</span></p>
    <div class="kw-opts">${opts.map(o => `<button type="button" data-ok="${o === x.end ? 1 : 0}">${esc(o)}</button>`).join('')}</div>
    <p class="kw-where">سورة ${d.names[x.s - 1]} · ${ayahLabel(x.a)}</p></div>`; };
function wireGuess(box, x, done) {
  box.querySelectorAll('.kw-opts button').forEach(b => b.onclick = () => {
    if (box.classList.contains('solved')) return;
    const right = b.dataset.ok === '1';
    box.classList.add('solved', right ? 'right' : 'wrong'); b.classList.add('picked');
    box.querySelectorAll('.kw-opts button').forEach(o => { o.disabled = true; if (o.dataset.ok === '1') o.classList.add('the'); });
    box.querySelector('.kw-blank').outerHTML = `<mark class="kw-end">${esc(x.end)}</mark>`;
    if (!right && !still()) b.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 320 });
    done && done(right);
  });
}
const KW = () => (st.kw ||= {}); // id -> 1 right, 0 wrong (last try)
UI.khawatim = {
  home(s, d) {
    const n = d.items.filter(e => e.end).length, sc = KW(), got = Object.values(sc).filter(v => v === 1).length;
    return `${hero(s, d)}<a class="kw-play" href="#${s}/play" style="${hue(SEC[s].hue)}"><span class="kw-play-ic">${I.spark}</span><span><b>العب: خمّن الختام</b><small>${AR(Math.min(8, n))} آيات، كل وحدة ناقصها آخرها. ${got ? `عرفت ${AR(got)} من ${AR(n)} لين الحين` : 'تعرف تكملها؟'}</small></span>${I.chev}</a>
      ${defaultHome(s, d).replace(/^[\s\S]*?<label class="x-search">/, '<label class="x-search">')}`;
  },
  verses(s, d, e) { return (e.end ? ending(d, e, 0) : '') + versesBlock(d, e); },
  wireEntry(s, d, e) {
    const box = $('kwG0'); if (!box) return;
    const body = K.root().querySelector('.x-body'); body.classList.add('kw-wait');
    const open = () => body.classList.remove('kw-wait');
    body.insertAdjacentHTML('beforebegin', '<button class="btn ghost small kw-skip" id="kwSkip" type="button">وريني الشرح بدون ما أخمّن</button>');
    $('kwSkip').onclick = () => { open(); $('kwSkip').remove(); };
    wireGuess(box, e.end, right => { KW()[e.id] = right ? 1 : 0; save(); open(); if ($('kwSkip')) $('kwSkip').remove(); K.ctx().toast(right ? 'صح عليك' : 'قريب، اقرأ ليش'); });
  },
  route(s, d, kind) {
    if (kind !== 'play') return false;
    const pool = d.items.filter(e => e.end), sc = KW();
    const round = shuffle(pool).sort((a, b) => (sc[a.id] === 1) - (sc[b.id] === 1)).slice(0, 8);
    let i = 0, right = 0;
    const step = () => {
      if (i >= round.length) {
        K.ctx().confetti(right >= round.length - 1 ? ['#E4572E', '#FFB547', '#2EC4B6', '#5B8DEF'] : ['#2EC4B6']);
        K.root().innerHTML = `<div class="kw-end-screen" style="${hue(SEC[s].hue)}"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a></div>
          <b class="kw-score">${AR(right)}<small>من ${AR(round.length)}</small></b><h1 class="x-h1">${right === round.length ? 'كلها صح، ما شاء الله' : right >= round.length / 2 ? 'عينك صارت تلقط الختام' : 'كل مرة بتلقطها أسرع'}</h1>
          <p class="x-sub">الختام مو زينة: له علاقة بالكلام اللي قبله. اقرأ شرح أي وحدة غلطت فيها وشوف ليش.</p>
          <div class="x-list">${round.map(e => card(s, d, e)).join('')}</div>
          <div class="x-pager"><a class="btn primary" href="#${s}/play" id="kwAgain">جولة ثانية</a><a class="btn ghost" href="#${s}">كل الخواتيم</a></div></div>`;
        $('kwAgain').onclick = ev => { ev.preventDefault(); UI.khawatim.route(s, d, 'play'); };
        return;
      }
      const e = round[i];
      K.root().innerHTML = `<div class="kw-round" style="${hue(SEC[s].hue)}"><div class="x-top"><a class="round" href="#${s}" aria-label="رجوع">${I.back}</a><span class="kw-prog">${round.map((_, k) => `<i class="${k < i ? 'on' : k === i ? 'cur' : ''}"></i>`).join('')}</span></div>
        ${ending(d, e, 1)}<div class="kw-after" id="kwAfter" hidden><a class="kw-why" href="#${s}/e/${e.id}">${I.book}ليش هالختام؟ ${esc(e.t)}</a><button class="btn primary" id="kwNext" type="button">${i + 1 < round.length ? 'اللي بعدها' : 'النتيجة'}</button></div></div>`;
      wireGuess($('kwG1'), e.end, ok => { if (ok) right++; KW()[e.id] = ok ? 1 : 0; save(); $('kwAfter').hidden = false; $('kwNext').focus(); });
      $('kwNext').onclick = () => { i++; step(); };
    };
    step();
    return true;
  },
};

// ======================================================================================================
// أخلاق القرآن والأسرة: by trait or by role; the scene where it was lived; and «جرّبها اليوم»
// ======================================================================================================
UI.akhlaq = {
  home(s, d) {
    const used = d.groups.filter(([k]) => d.items.some(e => e.g === k));
    const roles = g => d.items.filter(e => e.g === g).map(e => `<a class="ak-role${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" style="${hue(d.group[g].h)}">${esc(e.role || e.t)}</a>`).join('');
    return `${hero(s, d)}${searchBox()}<div id="xMain">
      <div class="u-seg ak-seg" role="tablist" aria-label="اختر">${used.map(([k, t], i) => `<button type="button" role="tab" data-g="${k}" aria-selected="${!i}">${esc(t)}</button>`).join('')}</div>
      ${used.map(([k, t, h, line], i) => `<div class="ak-pane" data-g="${k}"${i ? ' hidden' : ''} style="${hue(h)}"><p class="x-sub">${esc(line)}</p><div class="ak-roles">${roles(k)}</div><div class="x-list">${d.items.filter(e => e.g === k).map(e => card(s, d, e, true)).join('')}</div></div>`).join('')}
      ${savedLink(s)}${draftNote}</div>`;
  },
  wire(s, d) {
    K.root().querySelectorAll('.ak-seg button').forEach(b => b.onclick = () => {
      K.root().querySelectorAll('.ak-seg button').forEach(x => x.setAttribute('aria-selected', String(x === b)));
      K.root().querySelectorAll('.ak-pane').forEach(p => { p.hidden = p.dataset.g !== b.dataset.g; if (!p.hidden && !still()) p.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' }); });
    });
  },
  head: (s, d, e) => e.role ? `<div class="x-meta one"><span><small>${e.g === 'khuluq' ? 'الخُلق' : 'الدور'}</small><b>${esc(e.role)}</b></span></div>` : '',
  mid: (s, d, e) => e.scene ? `<div class="ak-scene"><small>${I.spark}المشهد في القرآن</small>${fig(d, e.scene)}</div>` : '',
  after: (s, d, e) => e.do ? UI.ahkam.after(s, d, e).replace('في يومك', 'جرّبها اليوم') : '',
  wireEntry: (s, d, e) => UI.ahkam.wireEntry(s, d, e),
};

// ======================================================================================================
// السيرة: the years from the first revelation to the last day, with this section's events and the stations of
// رحلة النزول on one line; the places on the map of أماكن القرآن
// ======================================================================================================
const yrLabel = y => { const r = Math.round(y); return r === 0 ? 'سنة الهجرة' : r < 0 ? `قبل الهجرة بـ${plural(-r, 'سنة', 'سنتين', 'سنين', 'سنة')}`.replace('بـ١ سنة', 'بسنة') : `السنة ${AR(r)} للهجرة`; };
let nuzul = null;
const getNuzul = () => (nuzul ||= fetch(`extra/nuzul.json?v=${VERSION}`).then(r => r.ok ? r.json() : { items: [] }).catch(() => ({ items: [] })));
// same projection as أماكن القرآن (src/extra.js), zoomed on the Hijaz where the events happened
const mapXY = (m, lon, lat) => [(lon - m.box.w) * m.k * m.s, (m.box.n - lat) * m.s];
const HIJAZ = [37.6, 41.4, 20.4, 25.2];
const hijazVB = m => { const [x1, y1] = mapXY(m, HIJAZ[0], HIJAZ[3]), [x2, y2] = mapXY(m, HIJAZ[1], HIJAZ[2]); return [x1, y1, x2 - x1, y2 - y1]; };
UI.sira = {
  home(s, d) {
    const S = SEC[s];
    const ev = d.items.slice().sort((a, b) => a.yr - b.yr);
    const pos = y => ((y + 13) / 24 * 100).toFixed(2);
    const ticks = [-13, -10, -5, 0, 5, 10].map(y => `<span class="sr-tick" style="--at:${pos(y)}%">${y === 0 ? 'الهجرة' : y < 0 ? `${AR(-y)} قبل` : `${AR(y)} بعد`}</span>`).join('');
    // each dot takes the lowest of three rows where it doesn't touch the dot before it, so close events stack instead of hiding
    const last = [-99, -99, -99], row = ev.map(e => { let r = last.findIndex(y => e.yr - y >= 0.6); if (r < 0) r = last.indexOf(Math.min(...last)); last[r] = e.yr; return r; });
    const dots = ev.map((e, i) => `<a class="sr-dot${isRead(s, e.id) ? ' read' : ''}" href="#${s}/e/${e.id}" data-id="${e.id}" style="--at:${pos(e.yr)}%;--row:${row[i]};${hue(d.group[e.g].h)}" aria-label="${esc(e.t)}، ${esc(e.when)}"></a>`).join('');
    const pins = d.map && d.places ? [...new Set(ev.map(e => e.place).filter(Boolean))].map(p => { const P = d.places[p]; const [x, y] = mapXY(d.map, P.lon, P.lat);
      return `<g class="x-pin sr-pin" data-p="${p}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(P.t)}"><circle class="x-pin-ring" r="9"/><circle class="x-pin-dot" r="4.5"/></g>`; }).join('') : '';
    return `${hero(s, d)}<p class="x-sub sr-intro">ثلاث وعشرين سنة من أول ما نزل «اقرأ» لين آخر يوم. اسحب على الخط واضغط على أي نقطة. النقاط الكبيرة أحداث هالقسم، والصغيرة محطات «رحلة النزول».</p>
      <div class="sr-line-box" style="${hue(S.hue)}"><div class="sr-line" id="srLine"><span class="sr-axis"></span><span class="sr-hijra" style="--at:${pos(0)}%"></span>${ticks}${dots}<span id="srNz"></span></div></div>
      <div class="sr-peek" id="srPeek" aria-live="polite"><p>اضغط على نقطة وشوف وش صار فيها.</p></div>
      ${pins ? `<h2 class="x-h2">${ic.map}على الخريطة<small>الحجاز</small></h2><div class="x-map sr-map"><svg class="x-map-svg" id="srSvg" viewBox="${hijazVB(d.map).map(v => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="خريطة الحجاز"><rect x="-50" y="-50" width="${d.map.w + 100}" height="${d.map.h + 100}" class="x-map-sea"/><path d="${d.map.land}" class="x-map-land"/><path d="${d.map.borders}" class="x-map-border"/>${pins}</svg></div><div class="sr-place" id="srPlace" aria-live="polite"><p>اضغط على أي مكان.</p></div>` : ''}
      ${searchBox()}<div id="xMain">${d.groups.filter(([k]) => ev.some(e => e.g === k)).map(([k, t, h]) => `<h2 class="x-h2" style="${hue(h)}"><span class="x-h2-ic">${ic.route}</span>${esc(t)}</h2><ol class="sr-list">${ev.filter(e => e.g === k).map(e => `<li style="${hue(h)}"><a href="#${s}/e/${e.id}" class="${isRead(s, e.id) ? 'read' : ''}"><small>${esc(e.when)}</small><b>${esc(e.t)}</b></a></li>`).join('')}</ol>`).join('')}${savedLink(s)}${draftNote}</div>`;
  },
  async wire(s, d) {
    const peek = $('srPeek'), byId = d.byId;
    const show = e => { peek.innerHTML = `<a class="sr-peek-in" href="#${s}/e/${e.id}" style="${hue(d.group[e.g].h)}"><small>${esc(e.when)}${e.place && d.places[e.place] ? ' · ' + esc(d.places[e.place].t) : ''}</small><b>${esc(e.t)}</b><span>${esc(e.h)}</span>${I.chev}</a>`;
      K.root().querySelectorAll('.sr-dot').forEach(x => x.classList.toggle('on', x.dataset.id === e.id)); };
    // the first events sit a quarter of the way along the line: open the line on the first one, not on empty years
    requestAnimationFrame(() => { const line = K.root().querySelector('.sr-line-box'), first = K.root().querySelector('.sr-dot'); if (!line || !first) return;
      const b = line.getBoundingClientRect(), r = first.getBoundingClientRect(), rtl = getComputedStyle(line).direction === 'rtl';
      line.scrollLeft += rtl ? Math.min(0, r.right - (b.right - 28)) : Math.max(0, r.left - (b.left + 28)); });
    K.root().querySelectorAll('.sr-dot').forEach(a => { a.onclick = ev => { if (!a.classList.contains('on')) { ev.preventDefault(); show(byId[a.dataset.id]); } }; });
    const svg = $('srSvg');
    if (svg) { const z = hijazVB(d.map)[2] / (svg.clientWidth || 360) * 1.25; svg.querySelectorAll('.sr-pin').forEach(p => p.setAttribute('transform', p.getAttribute('transform') + ` scale(${z.toFixed(3)})`)); }
    K.root().querySelectorAll('.sr-pin').forEach(g => { const go = () => { const list = d.items.filter(e => e.place === g.dataset.p).sort((a, b) => a.yr - b.yr);
      K.root().querySelectorAll('.sr-pin').forEach(x => x.classList.toggle('on', x === g));
      $('srPlace').innerHTML = `<b>${esc(d.places[g.dataset.p].t)}</b>${list.map(e => `<a href="#${s}/e/${e.id}"><small>${esc(e.when)}</small>${esc(e.t)}</a>`).join('')}<a class="sr-more" href="#places/e/${g.dataset.p}">${I.book}قصة المكان في «أماكن القرآن»</a>`; };
      g.onclick = go; g.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }; });
    // the stations of رحلة النزول, as small dots under the line
    const nz = await getNuzul(); const box = $('srNz'); if (!box) return;
    const pos = y => ((y + 13) / 24 * 100).toFixed(2);
    box.outerHTML = (nz.items || []).filter(e => typeof e.yr === 'number').map(e => `<a class="sr-nz" href="#nuzul/e/${e.id}" style="--at:${pos(e.yr)}%" title="${esc(e.t)}" aria-label="من رحلة النزول: ${esc(e.t)}"></a>`).join('');
    // start the line where the story starts: the far right (the first year) in a right-to-left page
    if (!still()) K.root().querySelectorAll('.sr-dot').forEach((x, i) => x.style.animationDelay = (i * 40) + 'ms');
  },
  head(s, d, e) {
    const P = e.place && d.places && d.places[e.place];
    return `<div class="x-meta"><span><small>متى</small><b>${esc(e.when)}</b></span>${P ? `<span><small>وين</small><b><a href="#places/e/${e.place}">${esc(P.t)}</a></b></span>` : ''}</div>`;
  },
  after(s, d, e) {
    const ev = d.items.slice().sort((a, b) => a.yr - b.yr), k = ev.indexOf(e), a = ev[k - 1], b = ev[k + 1];
    return `<div class="sr-near">${a ? `<a href="#${s}/e/${a.id}"><small>قبلها · ${esc(a.when)}</small><b>${esc(a.t)}</b></a>` : '<span></span>'}${b ? `<a href="#${s}/e/${b.id}"><small>بعدها · ${esc(b.when)}</small><b>${esc(b.t)}</b></a>` : '<span></span>'}</div>
      <a class="md-all" href="#prophets">${I.book}سيرته كاملة كما حكاها القرآن في «قصص الأنبياء»${I.chev}</a>`;
  },
};

return { home: homeCard };
})();
