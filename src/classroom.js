// وضع المعلم، الجزء اللي فيه حساب: حقائب المعلم، ومشاركتها برابط، والفصل الافتراضي، ودفتر الطالب.
// Routes (inside #teacher): me (sign in, my kits and classes), kit/new/<surah>, kit/<id> (edit a kit),
// use/<id> (teach from my kit), k/<share code> (a kit someone shared), class/new/<surah>, class/<id> (the live class).
// Students: #fasl and #fasl/<code>: join with the code and a nickname, no account, then write in their notebook.
// Talks to worker/class.js. Without the database the server answers 503 and these pages say so calmly.
const CLASSROOM = (() => {
const $ = id => document.getElementById(id);
const KEY = 'qisas-class-v1';
const st = { t: '', me: null, stu: null };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
let C = null, host = null, timer = null, gen = 0, cur = null, stuDraft = '';
const leave = () => { clearInterval(timer); timer = null; gen++; };
const current = s => cur && cur.s === s ? cur : null;
const toast = m => { const a = C.api(); if (a.toast) a.toast(m); };
const ERR = {
  email: 'اكتب إيميل صحيح.', password: 'كلمة المرور لازم تكون ٨ حروف أو أكثر.', taken: 'هالإيميل له حساب من قبل. جرّب «دخول».',
  login: 'الإيميل أو كلمة المرور غلط.', recover: 'رمز الاسترجاع أو الإيميل غلط.', wait: 'محاولات كثيرة. انتظر ربع ساعة وجرّب.',
  code: 'ما لقينا فصل مفتوح بهالرمز. تأكد من الرمز مع معلمك.', nick: 'اكتب اسمك أو لقبك.', full: 'وصلت الحد الأعلى.', closed: 'المعلم سكّر الفصل.',
  empty: 'اكتب شي أول.', 'no-db': 'هالجزء يشتغل أول ما نفعّل قاعدة البيانات. الدروس الجاهزة كلها شغالة من غيره.', net: 'ما وصلنا للسيرفر. تأكد من النت وجرّب مرة ثانية.',
};
const errText = e => ERR[e] || 'صار خطأ. جرّب مرة ثانية.';

async function call(method, path, body, token) {
  try {
    // Always from the site root: the English edition lives under /en/, and a relative "api/" would miss the server.
    const r = await fetch('/api/' + path, { method, cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
    // Anything that is not the server's JSON (an HTML page, a cut-off answer) is a failure, never a quiet success.
    if (!/json/.test(r.headers.get('Content-Type') || '')) return { ok: false, status: r.status, error: r.status === 404 || r.status === 503 ? 'no-db' : 'bad' };
    let d = {}; try { d = await r.json(); } catch (e) { return { ok: false, status: r.status, error: 'bad' }; }
    // 503: no database yet. A 404 on a route that always exists means the server has not been updated yet: same message.
    if (r.status === 503 || (r.status === 404 && /^(t\/(signup|login|recover|me|kits|classes)|c\/(join|state|entry))$/.test(path))) d.error = 'no-db';
    return { ok: r.ok, status: r.status, ...d };
  } catch (e) { return { ok: false, status: 0, error: 'net' }; }
}
const T = (method, path, body) => call(method, 't/' + path, body, st.t);
const signedOut = () => { st.t = ''; st.me = null; save(); };

const page = (title, sub, back, inner) => `${C.head(title, sub, back)}${inner}`;
const wait = () => { host.innerHTML = '<p class="rh-loading">لحظة...</p>'; };
const noDb = back => page('قريبًا', 'وضع المعلم', back || '#teacher', `<div class="cl-card cl-soft"><p>${ERR['no-db']}</p><a class="btn primary" href="#teacher">رجوع للدروس</a></div>`);
const fail = (r, back) => { host.innerHTML = r.error === 'no-db' ? noDb(back) : page('ما زبطت', 'وضع المعلم', back || '#teacher', `<div class="cl-card cl-soft"><p>${errText(r.error)}</p></div>`); };
const when = ms => new Date(ms).toLocaleDateString('ar-u-ca-gregory-nu-arab', { day: 'numeric', month: 'long' });
const surahName = s => C.NAME[s] ? 'سورة ' + C.NAME[s] : '';
const ago = ms => { const m = Math.round((Date.now() - ms) / 6e4); return m < 1 ? 'الحين' : m < 60 ? 'قبل ' + C.AR(m) + ' د' : when(ms); };

// ---------- sign in ----------
let authTab = 'new';
function renderAuth(note) {
  const tabs = [['new', 'حساب جديد'], ['in', 'دخول'], ['lost', 'استرجاع']];
  const f = {
    new: `<label>اسمك مثل ما يشوفه الطلاب<input name="name" maxlength="60" autocomplete="name" placeholder="أ. سارة"></label>
      <label>الإيميل<input name="email" type="email" required autocomplete="email" dir="ltr"></label>
      <label>كلمة المرور (٨ حروف أو أكثر)<input name="password" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>
      <button class="btn primary">سوّ الحساب</button>`,
    in: `<label>الإيميل<input name="email" type="email" required autocomplete="email" dir="ltr"></label>
      <label>كلمة المرور<input name="password" type="password" required autocomplete="current-password" dir="ltr"></label>
      <button class="btn primary">ادخل</button>`,
    lost: `<p class="cl-help">ما عندنا رسائل إيميل. لما سوّيت الحساب عطيناك <b>رمز استرجاع</b>، اكتبه هنا مع كلمة مرور جديدة.</p>
      <label>الإيميل<input name="email" type="email" required autocomplete="email" dir="ltr"></label>
      <label>رمز الاسترجاع<input name="recovery" required autocomplete="off" dir="ltr" placeholder="XXXX-XXXX-XXXX"></label>
      <label>كلمة مرور جديدة<input name="password" type="password" required minlength="8" autocomplete="new-password" dir="ltr"></label>
      <button class="btn primary">غيّر كلمة المرور</button>`,
  };
  host.innerHTML = page('حقائبك وفصولك', 'وضع المعلم', '', `${C.nav('me')}
    <div class="cl-intro"><p>الدروس الجاهزة ما تحتاج حساب. الحساب لشيئين: <b>حقيبة</b> ترتب فيها الدرس على كيفك وتضيف له فقراتك وتشاركها، و<b>فصل افتراضي</b> يدخله طلابك برمز ويكتبون في دفترهم.</p></div>
    ${note ? `<p class="cl-note">${note}</p>` : ''}
    <div class="cl-card"><div class="cl-tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" data-tab="${k}" aria-selected="${k === authTab}">${t}</button>`).join('')}</div>
    <form class="cl-form" id="clAuth">${f[authTab]}<p class="cl-err" id="clErr" role="alert"></p></form></div>
    <p class="draft-note">حسابك: إيميل وكلمة مرور بس. كلمة المرور تنحفظ مشفّرة، وما نرسل لك أي رسائل.</p>`);
  host.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { authTab = b.dataset.tab; renderAuth(note); });
  $('clAuth').onsubmit = async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(ev.target)), btn = ev.target.querySelector('button.primary');
    btn.disabled = true;
    const r = await call('POST', 't/' + ({ new: 'signup', in: 'login', lost: 'recover' })[authTab], fd);
    btn.disabled = false;
    if (!r.ok) { $('clErr').textContent = errText(r.error); return; }
    st.t = r.token; st.me = r.teacher; save();
    if (r.recovery) return renderRecovery(r.recovery, authTab === 'lost');
    goBackOrMe();
  };
}
let after = ''; // where to go once signed in (a kit to copy, a lesson to make a kit from)
const goBackOrMe = () => { const a = after; after = ''; if (a && location.hash !== a) location.hash = a; else show('me', C); };
function needLogin(back) { after = location.hash; authTab = 'in'; renderAuth('سجّل دخولك أول، أو سوّ حساب بدقيقة.'); }

function renderRecovery(code, renewed) {
  host.innerHTML = page('رمز الاسترجاع', renewed ? 'تغيّرت كلمة المرور' : 'حسابك جاهز', '', `<div class="cl-card cl-rec">
    <p>${renewed ? 'الرمز القديم انتهى. هذا رمزك الجديد' : 'لو نسيت كلمة المرور، هذا الرمز هو الطريقة الوحيدة ترجع فيها لحسابك'}. انسخه واحفظه في مكان آمن. <b>ما راح يطلع لك مرة ثانية.</b></p>
    <p class="cl-code" dir="ltr">${C.esc(code)}</p>
    <div class="cl-row"><button class="btn ghost small" type="button" id="clCopy">انسخ الرمز</button></div>
    <label class="cl-check"><input type="checkbox" id="clSaved"> حفظته</label>
    <button class="btn primary" type="button" id="clGo" disabled>كمّل</button></div>`);
  $('clCopy').onclick = () => { try { navigator.clipboard.writeText(code).then(() => toast('انتسخ الرمز.')); } catch (e) {} };
  $('clSaved').onchange = e => { $('clGo').disabled = !e.target.checked; };
  $('clGo').onclick = goBackOrMe;
}

// ---------- my kits and classes ----------
async function renderMe() {
  if (!st.t) return renderAuth();
  wait(); const g = gen;
  const [k, c] = await Promise.all([T('GET', 'kits'), T('GET', 'classes')]);
  if (g !== gen) return;
  if (k.status === 401) { signedOut(); return renderAuth('انتهت جلستك. ادخل مرة ثانية.'); }
  if (!k.ok) return fail(k);
  const opts = C.D.map(x => `<option value="${x.s}">${C.esc(C.NAME[x.s])}</option>`).join('');
  host.innerHTML = page('حقائبك وفصولك', 'أهلًا ' + C.esc((st.me && st.me.name) || ''), '', `${C.nav('me')}
    <h2 class="tc-h2">فصولك <small>طلابك يدخلون برمز ولقب، بدون حساب</small></h2>
    <div class="cl-list">${(c.classes || []).map((x, i) => `<a class="cl-item" href="#teacher/class/${x.id}" style="--i:${i}"><span class="cl-dot ${x.open ? 'on' : ''}"></span><span><b>${C.esc(x.name)}</b><small>${surahName(x.s)} · ${C.AR(x.n)} ${x.n === 1 ? 'طالب' : 'طلاب'} · ${x.open ? 'مفتوح، الرمز ' + C.AR(x.code) : 'مسكّر'}</small></span></a>`).join('') || '<p class="empty">ما عندك فصول للحين.</p>'}</div>
    <form class="cl-new" id="clNewClass"><select name="s" aria-label="السورة">${opts}</select><input name="name" maxlength="60" placeholder="اسم الفصل، مثل: رابع ب" aria-label="اسم الفصل"><button class="btn primary small">${C.I.people}افتح فصل</button></form>
    <h2 class="tc-h2">حقائبك <small>درس جاهز رتّبته على كيفك</small></h2>
    <div class="cl-list">${(k.kits || []).map((x, i) => `<div class="cl-item" style="--i:${i}"><a class="cl-main" href="#teacher/use/${x.id}"><span class="tc-les-art cl-art">${artSVG(x.s)}</span><span><b>${C.esc(x.title || C.NAME[x.s])}</b><small>${surahName(x.s)} · ${C.AR((x.own || []).length)} من فقراتك${x.share ? ' · مشارَكة' : ''}</small></span></a><a class="btn ghost small" href="#teacher/kit/${x.id}">${C.I.pen}عدّل</a></div>`).join('') || '<p class="empty">ما عندك حقائب. افتح أي درس واضغط «خصّصه في حقيبتك».</p>'}</div>
    <div class="cl-out"><button class="btn ghost small" type="button" id="clOut">اطلع من حسابك</button></div>`);
  $('clNewClass').onsubmit = ev => { ev.preventDefault(); const fd = new FormData(ev.target); newClass(+fd.get('s'), fd.get('name')); };
  $('clOut').onclick = async () => { await T('POST', 'logout'); signedOut(); renderAuth(); };
}

// ---------- the kit editor ----------
// Reviewed parts come from the lesson: they can be hidden or moved, never edited. The teacher's own cards are free text.
function draftKit(L) { return { s: L.s, title: 'درس ' + C.NAME[L.s], order: C.segments(L).map(x => x.id).concat('qs'), hidden: [], own: [] }; }
function editor(L, kit) {
  const segs = Object.fromEntries(C.segments(L).map(x => [x.id, x]));
  segs.qs = { id: 'qs', k: 'الأسئلة والمسابقة', s: 'بنك الأسئلة ومسابقة الفريقين', m: 0 };
  const draw = () => {
    const ids = kit.order.filter(id => segs[id] || kit.own.some(c => c.id === id));
    for (const id of Object.keys(segs)) if (!ids.includes(id)) ids.push(id);
    kit.order = ids;
    const total = ids.filter(id => !kit.hidden.includes(id)).reduce((n, id) => n + (segs[id] ? segs[id].m : (kit.own.find(c => c.id === id).m || 5)), 0);
    host.innerHTML = page(kit.id ? 'عدّل حقيبتك' : 'حقيبة جديدة', surahName(L.s) + ' · ' + C.AR(total) + ' دقيقة', kit.id ? '#teacher/use/' + kit.id : '#teacher/l/' + L.s, `
      <label class="cl-title">اسم الحقيبة<input id="kTitle" maxlength="80" value="${C.esc(kit.title)}"></label>
      <p class="cl-help">${C.I.lock}الفقرات اللي من التطبيق مقفولة: تقدر تخفيها أو تغيّر مكانها بس. فقراتك انت تكتبها مثل ما تبي، وتطلع للطلاب بعلامة «من المعلم».</p>
      <ol class="cl-parts">${ids.map((id, i) => { const own = kit.own.find(c => c.id === id), x = segs[id], off = kit.hidden.includes(id);
        return `<li class="cl-part${own ? ' own' : ''}${off ? ' off' : ''}" data-id="${id}">
          <div class="cl-ph"><span class="cl-move"><button type="button" data-up aria-label="فوق"${i ? '' : ' disabled'}>${C.I.up}</button><button type="button" data-down aria-label="تحت"${i < ids.length - 1 ? '' : ' disabled'}>${C.I.down}</button></span>
          ${own ? `<span class="cl-pt"><span class="pill cl-mine">من المعلم</span><input data-t maxlength="120" value="${C.esc(own.t)}" placeholder="عنوان الفقرة" aria-label="عنوان الفقرة"></span><label class="cl-min"><input data-m type="number" min="1" max="60" value="${own.m || 5}" aria-label="الدقائق"> د</label><button type="button" class="cl-del" data-del aria-label="احذف الفقرة">${C.I.x}</button>`
            : `<span class="cl-pt"><b>${C.I.lock}${x.k}</b><small>${C.esc(x.s)}</small></span>${x.m ? `<span class="cl-min">${C.AR(x.m)} د</span>` : ''}<button type="button" class="cl-eye" data-hide aria-pressed="${off}" aria-label="${off ? 'أظهرها' : 'اخفها'}">${C.I.eye}<span>${off ? 'مخفية' : 'ظاهرة'}</span></button>`}</div>
          ${own ? `<textarea data-b rows="3" maxlength="2000" placeholder="وش تبي تقول أو تسوي مع الطلاب هنا؟">${C.esc(own.body)}</textarea>` : ''}</li>`; }).join('')}</ol>
      <button class="btn ghost small cl-add" type="button" id="kAdd">+ أضف فقرة منك</button>
      <div class="tc-acts"><button class="btn primary" type="button" id="kSave">${C.I.check}احفظ الحقيبة</button>${kit.id ? `<a class="btn ghost" href="#teacher/use/${kit.id}">افتحها</a>` : ''}</div>
      ${kit.id ? `<div class="cl-card cl-share"><h3>شاركها مع معلم ثاني</h3>${kit.share ? `<p>أي أحد عنده هالرابط يقدر يشوف الحقيبة وينسخها لحسابه:</p><p class="cl-link" dir="ltr">${C.esc(shareURL(kit.share))}</p><div class="cl-row"><button class="btn ghost small" type="button" id="kCopy">انسخ الرابط</button><button class="btn ghost small" type="button" id="kUnshare">وقّف المشاركة</button></div>` : `<p>تطلع لك رابط تعطيه لزميلك، وتقدر توقفه متى ما بغيت.</p><button class="btn ghost small" type="button" id="kShare">سوّ رابط مشاركة</button>`}</div>
      <div class="cl-out"><button class="btn ghost small cl-danger" type="button" id="kDel">احذف الحقيبة</button></div>` : ''}`);
    const li = el => el.closest('.cl-part').dataset.id;
    const keep = () => { // copy what was typed before redrawing
      host.querySelectorAll('.cl-part.own').forEach(el => { const c = kit.own.find(x => x.id === el.dataset.id); c.t = el.querySelector('[data-t]').value; c.body = el.querySelector('[data-b]').value; c.m = Math.max(1, Math.min(60, parseInt(el.querySelector('[data-m]').value, 10) || 5)); });
      kit.title = $('kTitle').value;
    };
    const mv = (id, d) => { keep(); const i = kit.order.indexOf(id), j = i + d; if (j < 0 || j >= kit.order.length) return; [kit.order[i], kit.order[j]] = [kit.order[j], kit.order[i]]; draw(); };
    host.querySelectorAll('[data-up]').forEach(b => b.onclick = () => mv(li(b), -1));
    host.querySelectorAll('[data-down]').forEach(b => b.onclick = () => mv(li(b), 1));
    host.querySelectorAll('[data-hide]').forEach(b => b.onclick = () => { keep(); const id = li(b); kit.hidden = kit.hidden.includes(id) ? kit.hidden.filter(x => x !== id) : kit.hidden.concat(id); draw(); });
    host.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { keep(); const id = li(b); kit.own = kit.own.filter(c => c.id !== id); kit.order = kit.order.filter(x => x !== id); draw(); });
    $('kAdd').onclick = () => { keep(); const id = 'o' + Math.random().toString(36).slice(2, 9); kit.own.push({ id, t: '', body: '', m: 5 }); const at = kit.order.indexOf('close'); kit.order.splice(at < 0 ? kit.order.length : at, 0, id); draw(); const el = host.querySelector(`[data-id="${id}"] [data-t]`); if (el) el.focus(); };
    $('kSave').onclick = async () => {
      keep(); const b = $('kSave'); b.disabled = true;
      const body = { s: kit.s, title: kit.title, order: kit.order, hidden: kit.hidden, own: kit.own };
      const r = kit.id ? await T('PUT', 'kits/' + kit.id, body) : await T('POST', 'kits', body);
      b.disabled = false;
      if (r.status === 401) { signedOut(); return needLogin(); }
      if (!r.ok) return toast(errText(r.error));
      toast('انحفظت الحقيبة.');
      if (!kit.id) { location.replace('#teacher/kit/' + r.kit.id); return; }
      Object.assign(kit, r.kit); draw();
    };
    if (!kit.id) return;
    const sh = async (m) => { keep(); const r = await T(m, `kits/${kit.id}/share`); if (!r.ok) return toast(errText(r.error)); kit.share = m === 'POST' ? r.share : null; draw(); };
    if ($('kShare')) $('kShare').onclick = () => sh('POST');
    if ($('kUnshare')) $('kUnshare').onclick = () => sh('DELETE');
    if ($('kCopy')) $('kCopy').onclick = () => { try { navigator.clipboard.writeText(shareURL(kit.share)).then(() => toast('انتسخ الرابط.')); } catch (e) {} };
    $('kDel').onclick = async () => {
      const b = $('kDel');
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'متأكد؟ اضغط مرة ثانية للحذف'; return; }
      const r = await T('DELETE', 'kits/' + kit.id); if (!r.ok) return toast(errText(r.error));
      toast('انحذفت الحقيبة.'); location.hash = '#teacher/me';
    };
  };
  draw();
}
const shareURL = code => location.origin + location.pathname + '#teacher/k/' + code;

async function openKit(id, edit) {
  if (!st.t) return needLogin();
  wait(); const g = gen;
  const r = await T('GET', 'kits/' + id);
  if (g !== gen) return;
  if (r.status === 401) { signedOut(); return needLogin(); }
  if (!r.ok) return fail(r, '#teacher/me');
  if (!C.BY[r.kit.s]) return fail({ error: 'x' }, '#teacher/me');
  const L = await C.load(r.kit.s);
  if (g !== gen) return;
  if (edit) return editor(L, { hidden: [], own: [], order: [], ...r.kit });
  cur = { ...r.kit, back: '#teacher/use/' + id };
  C.renderLesson(L, cur, { back: '#teacher/me', acts: `<a class="btn ghost" href="#teacher/kit/${id}">${C.I.pen}عدّل الحقيبة</a><a class="btn ghost" href="#teacher/class/new/${L.s}">${C.I.people}درّسها في فصل افتراضي</a>` });
}
async function sharedKit(code) {
  wait(); const g = gen;
  const r = await call('GET', 'kit/' + code);
  if (g !== gen) return;
  if (r.status === 404) { host.innerHTML = page('الرابط ما يشتغل', 'حقيبة مشارَكة', '#teacher', '<div class="cl-card cl-soft"><p>يمكن صاحبها وقّف المشاركة. الدروس الجاهزة كلها موجودة في وضع المعلم.</p><a class="btn primary" href="#teacher">افتح الدروس</a></div>'); return; }
  if (!r.ok) return fail(r);
  if (!C.BY[r.kit.s]) return fail({ error: 'x' });
  const L = await C.load(r.kit.s);
  if (g !== gen) return;
  cur = { ...r.kit, back: location.hash };
  C.renderLesson(L, cur, { by: r.by || 'معلم', back: '#teacher', acts: `<button class="btn ghost" type="button" id="kTake">${C.I.check}انسخها لحقائبي</button>` });
  $('kTake').onclick = async () => {
    if (!st.t) return needLogin();
    const k = await T('POST', 'kits', r.kit);
    if (k.status === 401) { signedOut(); return needLogin(); }
    if (!k.ok) return toast(errText(k.error));
    toast('انضافت لحقائبك.'); location.hash = '#teacher/kit/' + k.kit.id;
  };
}

// ---------- the live class (teacher) ----------
async function newClass(s, name) {
  if (!st.t) return needLogin();
  const r = await T('POST', 'classes', { s, name: String(name || '').trim() || ('فصل ' + C.NAME[s]) });
  if (r.status === 401) { signedOut(); return needLogin(); }
  if (!r.ok) return fail(r, '#teacher/me');
  location.replace('#teacher/class/' + r.class.id);
}
function classNew(s) {
  if (!st.t) return needLogin();
  host.innerHTML = page('فصل افتراضي', surahName(s), '#teacher/l/' + s, `<div class="cl-card"><p>تفتح فصل، ويطلع لك رمز من ٦ أرقام. طلابك يدخلون من جوالاتهم بالرمز ولقب يختارونه، بدون حساب. وانت تمشي بالدرس خطوة خطوة، وتسألهم، وتشوف وش كتبوا.</p>
    <form class="cl-form" id="clCN"><label>اسم الفصل<input name="name" maxlength="60" placeholder="مثل: رابع ب"></label><button class="btn primary">${C.I.people}افتح الفصل</button></form></div>`);
  $('clCN').onsubmit = ev => { ev.preventDefault(); newClass(s, new FormData(ev.target).get('name')); };
}
async function liveClass(id) {
  if (!st.t) return needLogin();
  wait(); const g = gen;
  let r = await T('GET', 'classes/' + id);
  if (g !== gen) return;
  if (r.status === 401) { signedOut(); return needLogin(); }
  if (!r.ok) return fail(r, '#teacher/me');
  const L = C.BY[r.class.s] ? await C.load(r.class.s) : null;
  if (g !== gen) return;
  const steps = L ? C.segments(L) : [];
  const joinURL = location.origin + location.pathname + '#fasl';
  const paint = () => {
    const c = r.class, nick = Object.fromEntries(r.students.map(x => [x.id, x.nick]));
    host.innerHTML = page(C.esc(c.name), surahName(c.s) + ' · فصل افتراضي', '#teacher/me', `
      <div class="cl-join ${c.open ? '' : 'shut'}">${c.open ? `<p>الطلاب يفتحون <b dir="ltr">${C.esc(joinURL.replace(/^https?:\/\//, ''))}</b> ويكتبون الرمز</p><p class="cl-big" dir="ltr">${C.AR(c.code)}</p>` : '<p class="cl-big sm">الفصل مسكّر</p><p>ما أحد يقدر يدخل أو يكتب. دفاترهم محفوظة.</p>'}
        <p class="cl-count"><b id="clN">${C.AR(r.students.length)}</b> ${r.students.length === 1 ? 'طالب دخل' : 'طلاب دخلوا'}</p></div>
      ${steps.length ? `<h2 class="tc-h2">وين وصلتوا؟ <small>اضغط الخطوة، وتطلع عند الطلاب</small></h2>
      <div class="cl-steps">${steps.map((x, i) => `<button type="button" class="cl-step c-${x.c}" data-step="${i}" aria-pressed="${c.step === i}"><b>${C.AR(i + 1)}</b><span>${x.k}<small>${C.esc(x.s)}</small></span></button>`).join('')}</div>
      <div class="cl-row"><a class="btn ghost small" href="#teacher/show/${c.s}">${C.I.screen}اعرض الدرس على الشاشة</a><a class="btn ghost small" href="#teacher/l/${c.s}">خطة الدرس</a></div>` : ''}
      <h2 class="tc-h2">سؤال للطلاب <small>يطلع لهم ويكتبون جوابهم في دفترهم</small></h2>
      <form class="cl-ask" id="clAsk"><textarea name="ask" rows="2" maxlength="400" placeholder="مثل: وش أكثر كلمة لفتتك في السورة؟">${C.esc(c.ask || '')}</textarea><button class="btn primary small">أرسل السؤال</button></form>
      ${L && L.discuss ? `<button type="button" class="cl-suggest" id="clSug">اقتراح من الدرس: «${C.esc(L.discuss.q.replace(/«|»/g, ''))}»</button>` : ''}
      <h2 class="tc-h2">وش كتبوا <small>${C.AR(r.entries.length)} ${r.entries.length === 1 ? 'فكرة' : 'أفكار'} · تتحدث لحالها</small></h2>
      <div class="cl-feed" id="clFeed">${r.entries.slice().reverse().map(e => `<div class="cl-entry"><b>${C.esc(nick[e.student] || 'طالب')}</b><p>${C.esc(e.text)}</p><small>${stepName(steps, e.ref)}${ago(e.at)}</small></div>`).join('') || '<p class="empty">لسه ما كتب أحد. أرسل لهم سؤال.</p>'}</div>
      <div class="cl-out"><button class="btn ghost small" type="button" id="clOpen">${c.open ? 'سكّر الفصل' : 'افتح الفصل من جديد'}</button><button class="btn ghost small cl-danger" type="button" id="clDel">احذف الفصل ودفاتره</button></div>`);
    const patch = async body => { const p = await T('PATCH', 'classes/' + id, body); if (!p.ok) { toast(errText(p.error)); return false; } r.class = { ...r.class, ...p.class }; paint(); return true; };
    host.querySelectorAll('[data-step]').forEach(b => b.onclick = () => patch({ step: +b.dataset.step }));
    $('clAsk').onsubmit = ev => { ev.preventDefault(); patch({ ask: new FormData(ev.target).get('ask') }).then(ok => { if (ok) toast('وصل السؤال للطلاب.'); }); };
    if ($('clSug')) $('clSug').onclick = () => { host.querySelector('#clAsk textarea').value = L.discuss.q.replace(/«|»/g, ''); };
    $('clOpen').onclick = () => patch({ open: !r.class.open });
    $('clDel').onclick = async () => {
      const b = $('clDel');
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'متأكد؟ تنحذف دفاتر الطلاب كلها. اضغط مرة ثانية'; return; }
      const d = await T('DELETE', 'classes/' + id); if (!d.ok) return toast(errText(d.error));
      toast('انحذف الفصل.'); location.hash = '#teacher/me';
    };
  };
  paint();
  // New students and new ideas show up on their own, without wiping what the teacher is typing.
  timer = setInterval(async () => {
    if (g !== gen || document.hidden) return;
    const n = await T('GET', 'classes/' + id);
    if (g !== gen || !n.ok) return;
    const typing = document.activeElement && document.activeElement.closest && document.activeElement.closest('#clAsk');
    const changed = n.entries.length !== r.entries.length || n.students.length !== r.students.length;
    r = n; if (changed && !typing) paint();
  }, 5000);
}
const stepName = (steps, ref) => { const m = /^step(\d+)$/.exec(ref || ''); return m && steps[+m[1]] ? steps[+m[1]].k + ' · ' : ''; };

// ---------- the student ----------
function joinForm(code, note) {
  host.innerHTML = `<div class="cl-stu">${C.head('ادخل فصلك', 'دفتر الفصل', '#home')}
    <div class="cl-card"><p>اكتب الرمز اللي عطاك إياه معلمك، واختر اسم أو لقب يشوفه المعلم. ما تحتاج حساب.</p>
    ${note ? `<p class="cl-note">${note}</p>` : ''}
    <form class="cl-form" id="clJoin"><label>رمز الفصل<input name="code" inputmode="numeric" maxlength="12" required autocomplete="off" dir="ltr" class="cl-codein" value="${C.esc(code || '')}"></label>
      <label>اسمك أو لقبك<input name="nick" maxlength="24" required autocomplete="off" placeholder="مثل: نورة"></label>
      <button class="btn primary">ادخل</button><p class="cl-err" id="clErr" role="alert"></p></form></div>
    <p class="draft-note">اللي تكتبه في الفصل يشوفه معلمك بس.</p></div>`;
  $('clJoin').onsubmit = async ev => {
    ev.preventDefault();
    const fd = Object.fromEntries(new FormData(ev.target)), b = ev.target.querySelector('button');
    b.disabled = true; const r = await call('POST', 'c/join', fd); b.disabled = false;
    if (!r.ok) { $('clErr').textContent = errText(r.error); return; }
    st.stu = { token: r.token, nick: r.student.nick }; save();
    if (location.hash !== '#fasl') location.replace('#fasl'); else notebook();
  };
}
async function notebook() {
  wait(); const g = gen;
  let r = await call('GET', 'c/state', null, st.stu.token);
  if (g !== gen) return;
  if (r.status === 401) { st.stu = null; save(); return joinForm('', 'انتهى دخولك لهالفصل. ادخل من جديد بالرمز.'); }
  if (!r.ok) return fail(r, '#home');
  const L = C.BY[r.class.s] ? await C.load(r.class.s).catch(() => null) : null;
  if (g !== gen) return;
  const steps = L ? C.segments(L) : [];
  const top = () => {
    const c = r.class, x = steps[c.step];
    return `<div class="cl-now">${x ? `<p class="pill">الحين: ${x.k}</p><p class="cl-now-s">${C.esc(x.s)}</p>` : ''}${c.ask ? `<div class="tc-say"><small>سؤال المعلم</small>${C.esc(c.ask)}</div>` : '<p class="cl-help">لما يرسل معلمك سؤال، يطلع لك هنا.</p>'}</div>`;
  };
  const list = () => r.entries.slice().reverse().map(e => `<div class="cl-entry mine"><p>${C.esc(e.text)}</p><small>${stepName(steps, e.ref)}${ago(e.at)}</small></div>`).join('') || '<p class="empty">دفترك لسه فاضي. اكتب أول فكرة.</p>';
  host.innerHTML = `<div class="cl-stu">${C.head(C.esc(r.class.name), surahName(r.class.s) + ' · أهلًا ' + C.esc(r.student.nick), '#home')}
    <div id="clTop">${top()}</div>
    ${r.class.open ? `<form class="cl-ask" id="clWrite"><textarea name="text" rows="3" maxlength="1500" required placeholder="اكتب فكرتك أو جوابك">${C.esc(stuDraft)}</textarea><button class="btn primary small">احفظ في دفتري</button></form>` : '<p class="cl-note">المعلم سكّر الفصل. دفترك محفوظ هنا تقدر تقراه.</p>'}
    <h2 class="tc-h2">دفتري في هالفصل</h2><div class="cl-feed" id="clMine">${list()}</div>
    <div class="cl-out"><button class="btn ghost small" type="button" id="clLeave">اطلع من الفصل</button></div></div>`;
  // What the student is writing survives the notebook being drawn again (the teacher opens or closes the class).
  if ($('clWrite')) $('clWrite').querySelector('textarea').oninput = ev => { stuDraft = ev.target.value; };
  if ($('clWrite')) $('clWrite').onsubmit = async ev => {
    ev.preventDefault();
    const ta = ev.target.querySelector('textarea'), b = ev.target.querySelector('button');
    b.disabled = true; const p = await call('POST', 'c/entry', { text: ta.value, ref: 'step' + r.class.step }, st.stu.token); b.disabled = false;
    if (!p.ok) return toast(errText(p.error));
    r.entries.push({ ...p.entry, at: Date.now() }); ta.value = ''; stuDraft = ''; $('clMine').innerHTML = list(); toast('انحفظت في دفترك.');
  };
  $('clLeave').onclick = () => { st.stu = null; save(); joinForm(); };
  timer = setInterval(async () => {
    if (g !== gen || document.hidden) return;
    const n = await call('GET', 'c/state', null, st.stu && st.stu.token);
    if (g !== gen || !n.ok) return;
    const was = r.class; r = { ...r, class: n.class, entries: n.entries };
    if (n.class.open !== was.open) return notebook();
    if (n.class.step !== was.step || n.class.ask !== was.ask) { $('clTop').innerHTML = top(); $('clTop').classList.remove('cl-ping'); void $('clTop').offsetWidth; $('clTop').classList.add('cl-ping'); }
  }, 6000);
}

// ---------- entry ----------
function show(sub, ctx) {
  C = ctx; host = C.host(); leave();
  let m;
  if (sub === 'fasl' || sub.startsWith('fasl/')) {
    document.title = 'دفتر الفصل';
    let code = sub.slice(5); try { code = decodeURIComponent(code); } catch (e) {}
    code = code.replace(/[٠-٩۰-۹]/g, d => String((d.charCodeAt(0) & 0xF) % 10)).replace(/\D/g, '').slice(0, 6);
    if (st.stu && !code) return notebook();
    return joinForm(code, st.stu && code ? 'عندك فصل ثاني مفتوح. لو دخلت هذا، يطلع لك هو بداله.' : '');
  }
  if (sub === 'me') return renderMe();
  if ((m = /^kit\/new\/(\d+)$/.exec(sub)) && C.BY[m[1]]) { if (!st.t) return needLogin(); wait(); const g = gen; return C.load(+m[1]).then(L => { if (g === gen) editor(L, draftKit(L)); }); }
  if ((m = /^kit\/(k[a-f0-9]{16})$/.exec(sub))) return openKit(m[1], true);
  if ((m = /^use\/(k[a-f0-9]{16})$/.exec(sub))) return openKit(m[1], false);
  if ((m = /^k\/([a-f0-9]{8})$/.exec(sub))) return sharedKit(m[1]);
  if ((m = /^class\/new\/(\d+)$/.exec(sub)) && C.BY[m[1]]) return classNew(+m[1]);
  if ((m = /^class\/(c[a-f0-9]{16})$/.exec(sub))) return liveClass(m[1]);
  location.replace('#teacher');
}
return { show, leave, current };
})();
