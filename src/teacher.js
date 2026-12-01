// وضع المعلم: a teacher's side of the app, no account needed. Draws everything inside <section id="teacher">.
// Routes: #teacher (lessons), #teacher/l/<surah> (the lesson plan), #teacher/show/<surah> (screen mode for a
// projector), #teacher/q/<surah> (question bank), #teacher/quiz/<surah> (two teams on screen),
// #teacher/print/<surah>/<sheet> (A4 sheets: work, cards, map), #teacher/plan (a term plan).
// Lessons come from content/teacher (checked against the stories at build time); verses come from the mushaf text.
// What the teacher chooses (level, last lesson, the plan) stays on this device.
const TEACHER = (() => {
'use strict';
const D = TEACHER_DATA; // [{ s, line, about, nv, nw, nq }]
const $ = id => document.getElementById(id);
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TASHKEEL = /[ً-ْٰ]/;
const q = t => esc(t).replace(/«([^»]*)»/g, (m, x) => `<span class="tc-q">«${x}»</span>`);
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAME = {}; for (const s of STORIES) if (!NAME[s.num]) NAME[s.num] = s.name;
const BY = Object.fromEntries(D.map(x => [x.s, x]));
const verseWord = n => n === 1 ? 'آية' : n === 2 ? 'آيتين' : n <= 10 ? AR(n) + ' آيات' : AR(n) + ' آية';
const shuffle = (a, seed = 7) => { a = a.slice(); let x = seed; for (let i = a.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor(x / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- saved state ----------
const KEY = 'qisas-teacher-v1';
const st = { level: 'shabab', last: 0, plan: { what: 'juz', weeks: 12, per: 2, level: 'shabab' }, teams: ['الصقور', 'النخيل'] };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };

const I = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  chev: '<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  screen: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a2 2 0 01-2-2v-4a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2h-2"/><rect x="7" y="14" width="10" height="6" rx="1"/></svg>',
  qs: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 113.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.01"/></svg>',
  plan: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M7 13h3M7 17h3M14 13h3"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M9 8h6M9 12h4"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  people: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14c2.4.2 4 1.7 4.5 4.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>',
  eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c.8-4 4-6 8-6s7.2 2 8 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
};
const LEVELS = [['kids', 'أطفال ٧ إلى ٩'], ['shabab', 'شباب'], ['kbar', 'كبار']];

// ---------- lesson files ----------
const cache = {};
const load = s => cache[s] || (cache[s] = fetch(`teacher/${s}.json?v=${VERSION}`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete cache[s]; throw e; }));

// The timeline of a 40-minute lesson.
function segments(L) {
  const kbar = st.level === 'kbar';
  return [
    { id: 'hook', m: 5, k: 'افتتاحية', s: 'سؤال يشد قبل القصة', c: 'sun', html: `<div class="tc-say"><small>قل للطلاب</small>«${esc(L.hook.q)}»</div>${L.hook.tip ? `<p class="tc-tip">${q(L.hook.tip)}</p>` : ''}` },
    { id: 'story', m: 12, k: 'القصة', s: L.line, c: 'sky', html: `${L.story.text.map(p => `<p>${q(p)}</p>`).join('')}<div class="tc-say"><small>اللحظة المهمة</small>«${esc(L.story.moment)}»</div>${L.story.momentNote ? `<p>${q(L.story.momentNote)}</p>` : ''}${L.story.tip ? `<p class="tc-tip">${q(L.story.tip)}</p>` : ''}` },
    { id: 'words', m: 8, k: 'الآيات والكلمات', s: `${verseWord(L.verses.length)} و${L.words.length === 2 ? 'كلمتين' : AR(L.words.length) + ' كلمات'}`, c: 'brand', html: `<p>اقروا ${L.verses.length === L.nv ? 'السورة' : 'الآيات'} مع بعض، ووقفوا عند ${L.words.length === 2 ? 'كلمتين' : AR(L.words.length) + ' كلمات'} (المعاني من ${esc(L.wordsSrc || 'التفسير الميسر')}):</p><ul class="tc-words">${L.words.map(w => `<li><b>${esc(w.w)}</b>: ${esc(w.m)}</li>`).join('')}</ul><p class="tc-tip">على الشاشة، البطاقات تنقلب بضغطة. خل كل طالب يخمّن قبل ما تقلبها.</p>` },
    L.latifa && { id: 'latifa', m: 5, k: 'لطيفة', s: L.latifa.t.replace(/«|»/g, ''), c: 'plum', html: `<p>${q(L.latifa.body)}</p>${L.latifa.ask ? `<div class="tc-say"><small>واسألهم</small>${q(L.latifa.ask)}</div>` : ''}${L.latifa.answer ? `<p class="tc-tip">الجواب اللي نوصله: ${q(L.latifa.answer)}</p>` : ''}` },
    { id: 'discuss', m: 5, k: 'نقاش', s: L.discuss.q.replace(/«|»/g, ''), c: 'leaf', html: `<div class="tc-say"><small>اسألهم</small>${q(L.discuss.q)}</div><p>اسمع منهم أول. بعدين: ${q(L.discuss.reveal)}</p>${L.discuss.kbar ? `<p class="tc-tip${kbar ? ' on' : ''}">${kbar ? '' : '<b>للكبار:</b> '}${q(L.discuss.kbar)}</p>` : ''}` },
    { id: 'events', m: 3, k: 'نشاط', s: L.orderT || 'رتّب الأحداث', c: 'sun', html: `<p>${AR(L.events.length)} بطاقات ${L.orderT ? '' : 'للأحداث'}، والطلاب يرتبونها. موجودة في <a href="#teacher/print/${L.s}/work">ورقة العمل</a>، أو على الشاشة لو عندكم جهاز.</p><ol class="tc-events">${L.events.map(e => `<li>${esc(e)}</li>`).join('')}</ol>` },
    { id: 'close', m: 2, k: 'خلاصة', s: 'فكرة يطلعون فيها', c: 'brand', html: `<div class="tc-say"><small>آخر جملة</small>«${esc(L.close.say)}»</div>${L.close.why ? `<p>${q(L.close.why)}</p>` : ''}<p class="tc-tip">وسؤالهم للأسبوع: ${q(L.close.ask)}</p>` },
  ].filter(Boolean);
}
// A teacher's kit: reviewed parts hidden or moved (never edited), plus the teacher's own cards, marked «من المعلم».
const ownHTML = c => c.body.split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('');
function arrange(items, kit, own) {
  if (!kit) return items;
  const by = Object.fromEntries(items.map(x => [x.id, x]));
  (kit.own || []).forEach(c => { by[c.id] = own(c); });
  const out = [];
  for (const id of kit.order || []) if (by[id] && !(kit.hidden || []).includes(id)) { out.push(by[id]); delete by[id]; }
  for (const x of items) if (by[x.id] && !(kit.hidden || []).includes(x.id)) out.push(x); // parts added after the kit was saved
  return out;
}
const kitSegments = (L, kit) => arrange(segments(L), kit, c => ({ id: c.id, m: c.m || 5, k: 'من المعلم', s: c.t || 'فقرة من المعلم', c: 'own', own: true, html: ownHTML(c) }));

// ---------- home ----------
function head(title, sub, back) {
  return `<header class="tc-head">${back ? `<a class="round" href="${back}" aria-label="رجوع">${I.back}</a>` : ''}<div><p class="hello">${sub}</p><h1 class="h-title">${title}</h1></div></header>`;
}
function nav(on) {
  const T = [['', 'الدروس', I.book], ['plan', 'خطة الترم', I.plan], ['me', 'حقائبي وفصولي', I.user]];
  return `<nav class="tc-nav">${T.map(([k, t, ic]) => `<a href="#teacher${k ? '/' + k : ''}"${k === on ? ' aria-current="page"' : ''}>${ic}${t}</a>`).join('')}</nav>`;
}
function renderHome() {
  const next = BY[st.last] || D[0];
  let h = head('وش بتدرّس اليوم؟', 'وضع المعلم', '#sections/sighar') + nav('');
  if (!next) { host.innerHTML = h + '<p class="empty">ما فيه دروس للحين.</p>'; return; }
  h += `<a class="tc-next" href="#teacher/l/${next.s}"><span class="tc-next-art">${artSVG(next.s)}</span><span class="tc-next-shade"></span>
    <span class="tc-next-in"><span class="pill">${st.last ? 'آخر درس فتحته' : 'ابدأ من هنا'}</span><b>${esc(NAME[next.s])}</b><span>${esc(next.about)}</span>
    <span class="tc-next-meta"><i>٤٠ دقيقة</i><i>${verseWord(next.nv)}</i><i>ورقة عمل جاهزة</i></span><span class="hero-go">افتح الدرس</span></span></a>
    <h2 class="tc-h2">دروس جزء عمّ <small>كل سورة درس جاهز · ${AR(D.length)} ${D.length > 10 ? 'درس' : 'دروس'}</small></h2>
    <div class="tc-shelf">${D.map((x, i) => `<a class="tc-les" href="#teacher/l/${x.s}" style="--i:${Math.min(i, 24)}"><span class="tc-les-art">${artSVG(x.s)}</span><b>${esc(NAME[x.s])}</b><small>${verseWord(x.nv)} · ${AR(x.nq)} سؤال</small></a>`).join('')}</div>
    <h2 class="tc-h2">أو ابنِ درسك من أقسام التطبيق</h2>
    <div class="tc-build"><a href="#library"><i>ق</i>قصة سورة</a><a href="#lataif"><i>ل</i>لطيفة</a><a href="#asila"><i>؟</i>سؤال تدبّري</a><a href="#words"><i>ك</i>كلمات وجذور</a></div>
    <p class="draft-note">الدروس مكتوبة من قصص السور في التطبيق، ومصادرها تحت كل درس. مسودة، لسه ما راجعها مختص شرعي.</p>`;
  host.innerHTML = h;
}

// ---------- one lesson ----------
// kit: a teacher's arrangement (from CLASSROOM). base: where the lesson's links point (#teacher/use/<kit> etc.).
function renderLesson(L, kit, opt = {}) {
  if (!kit) { st.last = L.s; save(); }
  const segs = kitSegments(L, kit), total = segs.reduce((n, x) => n + x.m, 0);
  const qsOn = !kit || !(kit.hidden || []).includes('qs');
  const showHref = kit ? `#teacher/show/${L.s}/kit` : `#teacher/show/${L.s}`;
  host.innerHTML = `${head((kit && kit.title ? esc(kit.title) : NAME[L.s]) + ' · ' + AR(total) + ' دقيقة', kit ? (opt.by ? 'حقيبة شاركها ' + esc(opt.by) : 'حقيبتك') + ' · سورة ' + esc(NAME[L.s]) : 'درس جاهز · جزء عمّ', opt.back || '#teacher')}
    ${opt.top || ''}
    <div class="tc-levels" role="radiogroup" aria-label="المستوى">${LEVELS.map(([k, t]) => `<button type="button" role="radio" aria-checked="${st.level === k}" data-lv="${k}">${t}</button>`).join('')}</div>
    ${st.level === 'kids' ? '<p class="tc-soon">نسخة الأطفال نكتبها الحين مع قسم الأطفال، وتنضاف هنا أول ما تجهز. لين ذاك الوقت تشوف درس الشباب.</p>' : ''}
    <div class="tc-tbar" aria-hidden="true">${segs.map((x, i) => `<i class="c-${x.c}" style="--m:${x.m};--i:${i}"></i>`).join('')}</div>
    <p class="rh-hint tc-press">اضغط على أي فقرة وتشوف وش تقول بالضبط.</p>
    <div class="tc-segs">${segs.map((x, i) => `<div class="tc-seg c-${x.c}${i === 0 ? ' open' : ''}" style="--i:${i}"><button type="button" aria-expanded="${i === 0}"><span class="tc-min"><b>${AR(x.m)}</b><small>د</small></span><span class="tc-st"><b>${x.k}</b><span>${esc(x.s)}</span></span>${I.chev}</button><div class="tc-in">${x.html}${x.own ? '<p class="tc-own-note">كتبها المعلم بنفسه، مو من محتوى التطبيق.</p>' : ''}</div></div>`).join('')}</div>
    <div class="tc-acts">
      <a class="btn primary" href="${showHref}">${I.screen}اعرضه على الشاشة</a>
      ${qsOn ? `<a class="btn ghost" href="#teacher/q/${L.s}">${I.qs}الأسئلة والمسابقة</a>` : ''}
      <a class="btn ghost" href="#teacher/print/${L.s}/work">${I.print}أوراق تنطبع</a>
      ${opt.acts != null ? opt.acts : `<a class="btn ghost" href="#teacher/kit/new/${L.s}">${I.pen}خصّصه في حقيبتك</a><a class="btn ghost" href="#teacher/class/new/${L.s}">${I.people}درّسه في فصل افتراضي</a>`}
    </div>
    <details class="tc-src"><summary>المصادر</summary><ul>${L.srcs.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p>الدرس مأخوذ من قصة السورة في التطبيق: <a href="#${STORIES.find(s => s.num === L.s).slug}">اقرأ القصة كاملة</a>. مسودة، لسه ما راجعها مختص شرعي.</p></details>`;
  host.querySelectorAll('.tc-seg>button').forEach(b => b.onclick = () => { const o = b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); });
  host.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => { st.level = b.dataset.lv; save(); renderLesson(L, kit, opt); });
}

// ---------- screen mode ----------
let timers = [];
const stopTimers = () => { timers.forEach(clearInterval); timers = []; };
function slidesOf(L, kit) {
  const S = [];
  S.push({ cls: 'title', note: `افتح الدرس بالعنوان بس. خل الطلاب يخمّنون: وش علاقة «${NAME[L.s]}» بالقصة اللي بنحكيها؟`, html: `<p class="tv-k">درس اليوم</p><h1 class="tv-big">${esc(NAME[L.s])}</h1><p class="tv-sub">${esc(L.line)}</p>` });
  S.push({ id: 'hook', note: L.hook.tip || 'انتظر ٣ إلى ٤ إجابات قبل ما تكمّل. لا تصحح أحد هنا.', html: `<p class="tv-k">قبل ما نبدأ · فكّروا</p><p class="tv-q">${esc(L.hook.q)}</p>` });
  S.push({ id: 'story', note: L.story.tip || 'احكِ القصة بصوتك، والشاشة تساعدك.', html: `<p class="tv-k">من القصة</p><p class="tv-moment">«${esc(L.story.moment)}»</p>${L.story.momentNote ? `<p class="tv-sub">${q(L.story.momentNote)}</p>` : ''}` });
  // the verses, a few at a time
  const from = L.ayat[0];
  const groups = []; let g = [], len = 0;
  L.verses.forEach((v, i) => { if (g.length && (len + v.length > 190 || g.length >= 4)) { groups.push(g); g = []; len = 0; } g.push([from + i, v]); len += v.length; });
  if (g.length) groups.push(g);
  groups.forEach((gr, k) => S.push({ id: 'words', cls: 'verses', note: k === 0 ? 'اقروها مع بعض بصوت، وبعدين خل واحد يقراها لحاله.' : 'كمّلوا القراءة.', html: `<p class="tv-k">سورة ${esc(NAME[L.s])}${groups.length > 1 ? `، الآيات ${AR(gr[0][0])} إلى ${AR(gr[gr.length - 1][0])}` : ''}</p><p class="tv-verse">${gr.map(([n, v], i) => v.split(' ').map((w, j) => `<span class="w" style="--d:${Math.min((i * 6 + j) * .07, 2.4)}s">${esc(w)}</span>`).join(' ') + ` <span class="tv-n">${AR(n)}</span>`).join(' ')}</p>` }));
  S.push({ id: 'words', cls: 'flips', note: 'اسأل عن كل كلمة قبل ما تقلبها. البطاقة الأخيرة غالبًا أصعب وحدة.', html: `<p class="tv-k">${L.words.length === 2 ? 'كلمتين' : AR(L.words.length) + ' كلمات'} · اضغط على أي بطاقة</p><div class="tv-flips">${L.words.map(w => `<button type="button" class="tv-flip${w.w.length > 7 ? ' long' : ''}"><span class="f"><b>${esc(w.w)}</b><small>وش معناها؟</small></span><span class="b"><b>${esc(w.w)}</b><span>${esc(w.m)}</span>${w.ex ? `<small>${esc(w.ex)}</small>` : ''}</span></button>`).join('')}</div><p class="tv-foot">المعاني من ${esc(L.wordsSrc || 'التفسير الميسر')}</p>` });
  if (L.latifa) S.push({ id: 'latifa', note: L.latifa.answer ? 'اسألهم قبل ما تكشف، وانتظر إجابتين على الأقل.' : 'اقرأها معهم، واسألهم وش لاحظوا.', html: `<p class="tv-k">لطيفة</p><p class="tv-q">${q(L.latifa.t)}</p>${L.latifa.ask ? `<p class="tv-sub">${q(L.latifa.ask)}</p>` : ''}${L.latifa.answer ? `<button type="button" class="tv-hide"><span class="cta">خلّهم يفكرون، وبعدين اضغط واكشف</span><span class="ans">${q(L.latifa.answer)}</span></button>` : ''}<p class="tv-foot">${esc(L.latifa.src || '')}</p>` });
  S.push({ id: 'discuss', note: 'انتظر إجابتين على الأقل قبل ما تكشف.', html: `<p class="tv-k">نقاش · ما فيه جواب غلط</p><p class="tv-q">${q(L.discuss.q)}</p><button type="button" class="tv-hide"><span class="cta">خلّهم يفكرون، وبعدين اضغط واكشف</span><span class="ans">${q(L.discuss.reveal)}</span></button>` });
  S.push({ id: 'close', cls: 'close', note: 'اختم بالسؤال، وقل لهم يكتبون جوابهم في دفترهم.', html: `<p class="tv-k">خذها معك</p><p class="tv-moment">${esc(L.close.say)}</p><p class="tv-sub">${q(L.close.ask)}</p>` });
  if (!kit) return S;
  // With a kit: same order and hiding as the lesson page (slides of one part stay together), the title first.
  const parts = []; S.slice(1).forEach(x => { const last = parts[parts.length - 1]; if (last && last.id === x.id) last.list.push(x); else parts.push({ id: x.id, list: [x] }); });
  const own = c => ({ id: c.id, list: [{ cls: 'own', note: 'فقرة كتبتها انت في حقيبتك.', html: `<p class="tv-k">من المعلم</p><p class="tv-q">${esc(c.t || '')}</p>${c.body ? `<div class="tv-sub">${ownHTML(c)}</div>` : ''}` }] });
  return [S[0], ...arrange(parts, kit, own).flatMap(x => x.list)];
}
function renderShow(L, kit) {
  stopTimers();
  const S = slidesOf(L, kit);
  host.innerHTML = `<div class="tv" id="tv" style="--h:${(L.s * 37) % 360}">
    <div class="tv-bg">${artSVG(L.s)}</div>
    <div class="tv-top"><a class="tv-btn" href="${kit ? (kit.back || '#teacher/l/' + L.s) : '#teacher/l/' + L.s}" aria-label="سكّر العرض">${I.x}</a><span>${esc(NAME[L.s])}</span><span class="tv-clock" id="tvClock">٠٠:٠٠</span><button class="tv-btn" type="button" id="tvFull" aria-label="ملء الشاشة">${I.full}</button></div>
    <div class="tv-slides">${S.map((x, i) => `<section class="tv-s ${x.cls || ''}" data-i="${i}" hidden>${x.html}</section>`).join('')}</div>
    <div class="tv-remote"><button class="tv-btn" type="button" id="tvPrev" aria-label="السابقة">${I.back}</button><div class="tv-dots">${S.map((_, i) => `<button type="button" data-d="${i}" aria-label="شريحة ${AR(i + 1)}"></button>`).join('')}</div><button class="tv-btn" type="button" id="tvNext" aria-label="التالية">${I.next}</button></div>
    <details class="tv-note" id="tvNote"><summary>ملاحظة لك (ما تطلع للطلاب لو كبّرت الشاشة)</summary><p id="tvNoteT"></p></details>
  </div>`;
  const secs = [...host.querySelectorAll('.tv-s')], dots = [...host.querySelectorAll('.tv-dots button')];
  let at = 0;
  const go = i => {
    at = Math.max(0, Math.min(S.length - 1, i));
    secs.forEach((s, k) => { s.hidden = k !== at; });
    dots.forEach((d, k) => d.classList.toggle('on', k === at));
    $('tvNoteT').textContent = S[at].note;
    secs[at].querySelectorAll('.tv-flip.open,.tv-hide.open').forEach(x => x.classList.remove('open'));
  };
  host.querySelectorAll('.tv-flip,.tv-hide').forEach(b => b.onclick = () => b.classList.toggle('open'));
  dots.forEach(d => d.onclick = () => go(+d.dataset.d));
  $('tvNext').onclick = () => go(at + 1);
  $('tvPrev').onclick = () => go(at - 1);
  $('tvFull').onclick = () => { const t = $('tv'); try { if (document.fullscreenElement) document.exitFullscreen(); else if (t.requestFullscreen) t.requestFullscreen().catch(() => {}); } catch (e) {} };
  keyHandler = ev => { if (ev.target.matches('input,textarea')) return; if (ev.key === 'ArrowLeft' || ev.key === ' ' || ev.key === 'PageDown') { ev.preventDefault(); go(at + 1); } if (ev.key === 'ArrowRight' || ev.key === 'PageUp') { ev.preventDefault(); go(at - 1); } };
  let x0 = null;
  $('tv').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  $('tv').addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) go(at + (dx > 0 ? 1 : -1)); x0 = null; }, { passive: true });
  const t0 = Date.now();
  timers.push(setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), el = $('tvClock'); if (el) el.textContent = AR(String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')); }, 1000));
  go(0);
}
let keyHandler = null;
addEventListener('keydown', e => { if (keyHandler && (sub.startsWith('show/') || sub.startsWith('quiz/'))) keyHandler(e); });

// ---------- questions ----------
// Word questions are made from the lesson's words: the right meaning and three meanings of other words.
let pool = null;
async function allWords() {
  if (pool) return pool;
  const ls = await Promise.all(D.map(x => load(x.s).catch(() => null)));
  return (pool = ls.filter(Boolean).flatMap(L => L.words.map(w => w.m)));
}
async function questions(L) {
  const others = (await allWords()).filter(m => !L.words.some(w => w.m === m));
  const kw = L.words.map((w, i) => {
    const wrong = shuffle(others.concat(L.words.filter(x => x !== w).map(x => x.m)), L.s + i).filter((m, k, a) => a.indexOf(m) === k).slice(0, 3);
    const o = shuffle([w.m, ...wrong], L.s * 3 + i);
    return { f: 'kw', q: `وش معنى «${w.w}»؟`, o, a: o.indexOf(w.m), why: `${w.m} (المعنى من ${L.wordsSrc || 'التفسير الميسر'}).` };
  });
  return kw.concat(L.qs || []);
}
const KIND = { kw: 'كلمات', fh: 'فهم', td: 'تدبّر' };
let bankF = 'all';
async function renderBank(L) {
  const Q = await questions(L);
  if (sub !== 'q/' + L.s) return;
  const list = Q.filter(x => bankF === 'all' || x.f === bankF);
  host.innerHTML = `${head('بنك الأسئلة · ' + esc(NAME[L.s]), AR(Q.length) + ' سؤال جاهز', '#teacher/l/' + L.s)}
    <div class="chips">${[['all', 'الكل'], ['kw', 'كلمات'], ['fh', 'فهم'], ['td', 'تدبّر']].map(([k, t]) => `<button class="chip" type="button" data-f="${k}" aria-selected="${bankF === k}">${t}</button>`).join('')}</div>
    <ol class="tc-bank">${list.map((x, i) => `<li style="--i:${i}"><span class="tc-kind k-${x.f}">${KIND[x.f]}</span><p>${q(x.q)}</p><ul>${x.o.map((o, k) => `<li class="${k === x.a ? 'ok' : ''}">${k === x.a ? I.check : ''}${esc(o)}</li>`).join('')}</ul><small>${q(x.why)}</small></li>`).join('')}</ol>
    <div class="tc-acts"><a class="btn primary" href="#teacher/quiz/${L.s}">${I.screen}ابدأ مسابقة الفصل على الشاشة</a></div>`;
  host.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { bankF = b.dataset.f; renderBank(L); });
}
async function renderQuiz(L) {
  stopTimers();
  const Q = shuffle(await questions(L), Date.now() % 997).slice(0, 10);
  if (sub !== 'quiz/' + L.s) return;
  const score = [0, 0]; let at = 0, turn = 0, locked = false, left = 20;
  host.innerHTML = `<div class="tv quiz" id="tv" style="--h:${(L.s * 37) % 360}"><div class="tv-bg">${artSVG(L.s)}</div>
    <div class="tv-top"><a class="tv-btn" href="#teacher/q/${L.s}" aria-label="سكّر المسابقة">${I.x}</a><span>مسابقة ${esc(NAME[L.s])}</span><span></span><button class="tv-btn" type="button" id="tvFull" aria-label="ملء الشاشة">${I.full}</button></div>
    <div class="qz-teams">${[0, 1].map(k => `<div class="qz-team t${k}" id="qzT${k}"><b contenteditable="true" spellcheck="false" data-team="${k}">فريق ${esc(st.teams[k])}</b><span id="qzS${k}">٠</span></div>`).join('<div class="qz-timer" id="qzTime">٢٠</div>')}</div>
    <div class="qz-body" id="qzBody"></div></div>`;
  host.querySelectorAll('[data-team]').forEach(el => el.onblur = () => { st.teams[+el.dataset.team] = el.textContent.replace(/^فريق\s*/, '').trim().slice(0, 20) || st.teams[+el.dataset.team]; save(); });
  $('tvFull').onclick = () => { const t = $('tv'); try { if (document.fullscreenElement) document.exitFullscreen(); else if (t.requestFullscreen) t.requestFullscreen().catch(() => {}); } catch (e) {} };
  const draw = () => {
    if (at >= Q.length) {
      stopTimers();
      const w = score[0] === score[1] ? -1 : score[0] > score[1] ? 0 : 1;
      $('qzBody').innerHTML = `<div class="qz-end"><p class="tv-k">خلصت المسابقة</p><p class="tv-moment">${w < 0 ? 'تعادل! ما شاء الله على الفريقين' : 'فاز فريق ' + esc(st.teams[w])}</p><p class="tv-sub">${AR(score[0])} مقابل ${AR(score[1])}</p><a class="btn primary" href="#teacher/l/${L.s}">رجوع للدرس</a></div>`;
      if (api.confetti && !still()) api.confetti(['#FFB08F', '#FFE08A', '#ffffff']);
      return;
    }
    const x = Q[at]; locked = false; left = 20;
    [0, 1].forEach(k => $('qzT' + k).classList.toggle('turn', k === turn));
    $('qzBody').innerHTML = `<p class="tv-k">سؤال ${AR(at + 1)} من ${AR(Q.length)} · دور فريق ${esc(st.teams[turn])} · ${KIND[x.f]}</p><p class="tv-q">${q(x.q)}</p>
      <div class="qz-opts">${x.o.map((o, k) => `<button type="button" data-o="${k}"><i>${'أبجد'[k]}</i>${esc(o)}</button>`).join('')}</div>
      <p class="qz-why" id="qzWhy" hidden></p><p class="tv-foot">المعلم يضغط على جواب الفريق</p>`;
    $('qzBody').querySelectorAll('[data-o]').forEach(b => b.onclick = () => answer(+b.dataset.o));
    stopTimers();
    timers.push(setInterval(() => { left--; const el = $('qzTime'); if (el) el.textContent = AR(Math.max(0, left)); if (left <= 0) answer(-1); }, 1000));
  };
  const answer = k => {
    if (locked) return; locked = true; stopTimers();
    const x = Q[at], ok = k === x.a;
    $('qzBody').querySelectorAll('[data-o]').forEach(b => { const i = +b.dataset.o; b.disabled = true; if (i === x.a) b.classList.add('ok'); else if (i === k) b.classList.add('no'); });
    if (ok) { score[turn]++; $('qzS' + turn).textContent = AR(score[turn]); if (!still()) $('qzS' + turn).animate([{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 400 }); }
    const why = $('qzWhy'); why.hidden = false; why.innerHTML = (ok ? 'صح! ' : k < 0 ? 'خلص الوقت. ' : 'الجواب: ') + q(x.why);
    const b = document.createElement('button'); b.className = 'btn primary qz-go'; b.type = 'button'; b.textContent = at + 1 < Q.length ? 'السؤال اللي بعده' : 'النتيجة';
    b.onclick = () => { at++; turn = 1 - turn; draw(); };
    $('qzBody').appendChild(b);
  };
  keyHandler = ev => { if (!locked && /^[1-4]$/.test(ev.key)) answer(+ev.key - 1); else if (locked && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); const g = host.querySelector('.qz-go'); if (g) g.click(); } };
  draw();
}

// ---------- printable sheets ----------
const SHEETS = [['work', 'ورقة عمل'], ['cards', 'بطاقات الكلمات'], ['map', 'خريطة القصة']];
function renderPrint(L, which) {
  const tabs = `<div class="tc-ptabs no-print">${SHEETS.map(([k, t]) => `<a href="#teacher/print/${L.s}/${k}"${k === which ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
  const foot = `<p class="pp-foot">من تطبيق قصص السور · المعاني من ${esc(L.wordsSrc || 'التفسير الميسر')}${which === 'map' && !L.orderT ? ' · أحداث القصة ومصادرها في الدرس' : ''}</p>`;
  let paper = '';
  const verseOf = w => L.verses[w.a - L.ayat[0]] || '';
  if (which === 'cards') {
    paper = `<div class="pp-head"><b>كلمات سورة ${esc(NAME[L.s])}</b><span>قص على الخط ✂</span></div><div class="pp-cards">${L.words.map(w => `<div class="pp-card"><b>${esc(w.w)}</b><p>${esc(w.m)}</p>${w.ex ? `<small>${esc(w.ex)}</small>` : ''}<em>﴿${esc(verseOf(w))}﴾</em></div>`).join('')}</div>`;
  } else if (which === 'map') {
    paper = `<div class="pp-head"><b>${L.orderT ? 'خريطة السورة' : 'خريطة القصة'} · سورة ${esc(NAME[L.s])}</b><span>اكتب وش صار في كل مربع</span></div>
      <div class="pp-map">${L.events.map((e, i) => `<div class="pp-box"><small>${AR(i + 1)}</small><span class="pp-lines"><i></i><i></i><i></i></span></div>`).join('')}</div>
      <p class="pp-hint">ساعدك: ${shuffle(L.events, L.s).map(esc).join(' · ')}</p>`;
  } else {
    const meanings = shuffle(L.words.map(w => w.m), L.s + 5);
    paper = `<div class="pp-head"><b>ورقة عمل · سورة ${esc(NAME[L.s])}</b><span>الاسم: ............................ &nbsp; التاريخ: ..............</span></div>
      <h3>١ · صِل الكلمة بمعناها</h3><div class="pp-match"><ul>${L.words.map(w => `<li>${esc(w.w)}<i></i></li>`).join('')}</ul><ul>${meanings.map(m => `<li><i></i>${esc(m)}</li>`).join('')}</ul></div>
      <h3>٢ · ${esc(L.orderT || 'رتّب الأحداث')} من ١ إلى ${AR(L.events.length)}</h3><ul class="pp-order">${shuffle(L.events, L.s + 2).map(e => `<li><i></i>${esc(e)}</li>`).join('')}</ul>
      <h3>٣ · ${q(L.close.ask)}</h3><div class="pp-lines big"><i></i><i></i><i></i><i></i></div>`;
  }
  host.innerHTML = `<div class="no-print">${head(SHEETS.find(x => x[0] === which)[1], 'أوراق تنطبع · ' + esc(NAME[L.s]), '#teacher/l/' + L.s)}</div>${tabs}
    <div class="pp-wrap"><article class="pp">${paper}${foot}</article></div>
    <div class="tc-acts no-print"><button class="btn primary" type="button" id="ppGo">${I.print}اطبعها أو احفظها PDF</button></div>
    <p class="rh-hint no-print tc-c">مقاس A4، أبيض وأسود، تنطبع على أي طابعة. من نافذة الطباعة تقدر تختار «حفظ PDF».</p>`;
  $('ppGo').onclick = () => print();
}

// ---------- term plan ----------
function renderPlan() {
  const p = st.plan;
  const n = p.weeks * p.per;
  const lessons = D.slice();
  // A review session every fourth week and a final quiz, the rest are lessons; long surahs get two sessions when there is room.
  const reviews = Math.floor(p.weeks / 4);
  let room = n - reviews - 1;
  const items = [];
  const spare = Math.max(0, room - lessons.length);
  const longs = lessons.filter(x => x.nv >= 25).slice(0, spare).map(x => x.s);
  for (const x of lessons) { if (room <= 0) break; items.push({ t: NAME[x.s], s: x.s }); room--; if (longs.includes(x.s) && room > 0) { items.push({ t: NAME[x.s] + ' (تكملة)', s: x.s }); room--; } }
  const weeks = [];
  let k = 0;
  for (let w = 1; w <= p.weeks; w++) {
    const row = [];
    for (let j = 0; j < p.per; j++) {
      if (w === p.weeks && j === p.per - 1) row.push({ t: 'مسابقة ختامية', kind: 'quiz' });
      else if (w % 4 === 0 && j === p.per - 1) row.push({ t: 'مراجعة', kind: 'rev' });
      else if (k < items.length) row.push(items[k++]);
      else row.push({ t: 'حصة حرّة', kind: 'free' });
    }
    weeks.push(row);
  }
  const covered = new Set(items.map(x => x.s)).size;
  host.innerHTML = `${head('خطة الفصل الدراسي', 'قل لنا المدة، ونوزّع لك', '')}${nav('plan')}
    <div class="tc-form">
      <label>عدد الأسابيع <b id="pW">${AR(p.weeks)}</b><input type="range" min="4" max="20" value="${p.weeks}" id="pWeeks"></label>
      <label>حصص في الأسبوع <b id="pP">${AR(p.per)}</b><input type="range" min="1" max="5" value="${p.per}" id="pPer"></label>
    </div>
    <p class="tc-sum">${AR(n)} حصة: ${AR(items.length)} درس، و${AR(reviews)} مراجعة، ومسابقة ختامية. ${covered < D.length ? `تغطي ${AR(covered)} سورة من ${AR(D.length)}. زِد الأسابيع لو تبي تغطي الكل.` : 'تغطي كل دروس جزء عمّ الجاهزة.'}</p>
    <div class="tc-weeks" id="tcWeeks">${weeks.map((row, i) => `<div class="tc-week" style="--i:${Math.min(i, 20)}"><span class="tc-wn">الأسبوع ${AR(i + 1)}</span><div>${row.map(x => x.s ? `<a href="#teacher/l/${x.s}">${esc(x.t)}</a>` : `<span class="k-${x.kind}">${x.t}</span>`).join('')}</div></div>`).join('')}</div>
    <div class="tc-acts"><button class="btn ghost" type="button" id="pPrint">${I.print}اطبع الخطة</button></div>
    <p class="draft-note">الخطة تنحفظ على هالجهاز. الترتيب نفس ترتيب التطبيق: من الناس لين النبأ.</p>`;
  const upd = () => { p.weeks = +$('pWeeks').value; p.per = +$('pPer').value; save(); renderPlan(); };
  $('pWeeks').onchange = upd; $('pPer').onchange = upd;
  $('pWeeks').oninput = () => { $('pW').textContent = AR($('pWeeks').value); };
  $('pPer').oninput = () => { $('pP').textContent = AR($('pPer').value); };
  $('pPrint').onclick = () => print();
}

// ---------- entry points used by app.js ----------
let host = null, api = {}, sub = '';
const owns = h => h === 'teacher' || h.startsWith('teacher/') || h === 'fasl' || h.startsWith('fasl/');
const CL_ROUTE = /^(me|kit\/|use\/|k\/|class\/)/;
const deep = h => /^teacher\/(show|quiz)\//.test(h);
function show(h, a) {
  api = a || {}; host = $('teacher'); stopTimers(); keyHandler = null;
  if (typeof CLASSROOM !== 'undefined') CLASSROOM.leave();
  if (h === 'fasl' || h.startsWith('fasl/')) { sub = h; host.classList.remove('tc-full', 'tc-printing'); return CLASSROOM.show(h, ctx); }
  sub = h === 'teacher' ? '' : h.slice('teacher/'.length);
  if (CL_ROUTE.test(sub)) { host.classList.remove('tc-full', 'tc-printing'); document.title = 'وضع المعلم'; return CLASSROOM.show(sub, ctx); }
  const m = /^(l|show|q|quiz|print)\/(\d+)(?:\/(\w+))?$/.exec(sub);
  host.classList.toggle('tc-full', deep(h));
  host.classList.toggle('tc-printing', !!(m && m[1] === 'print'));
  document.title = 'وضع المعلم';
  if (sub === 'plan') return renderPlan();
  if (!m || !BY[m[2]]) return renderHome();
  const s = +m[2];
  host.innerHTML = '<p class="rh-loading">لحظة...</p>';
  load(s).then(L => {
    if (!sub.includes('/' + s)) return;
    document.title = NAME[s] + ' · وضع المعلم';
    if (m[1] === 'l') renderLesson(L);
    else if (m[1] === 'show') renderShow(L, m[3] === 'kit' && typeof CLASSROOM !== 'undefined' ? CLASSROOM.current(s) : null);
    else if (m[1] === 'q') renderBank(L);
    else if (m[1] === 'quiz') renderQuiz(L);
    else renderPrint(L, SHEETS.some(x => x[0] === m[3]) ? m[3] : 'work');
  }).catch(() => { host.innerHTML = '<p class="rh-loading">ما قدرنا نحمّل الدرس. تأكد من النت وجرّب مرة ثانية.</p>'; });
}
// What the class and kits module (classroom.js) borrows from here.
const ctx = { host: () => host, api: () => api, load, renderLesson, renderShow, segments, kitSegments, head, nav, I, esc, AR, NAME, BY, D, verseWord };
return { owns, deep, show, count: D.length };
})();
