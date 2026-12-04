// لوحة متابعة الإدارة: بوابة كلمة مرور + تقديم الصفحة من KV.
// الأسرار: ADMIN_PASSWORD (للدخول) و DEPLOY_KEY (لرفع نسخة جديدة). الربط: DATA (KV)، و APP (KV تطبيق قصص السور، يشاركه عامل qisas-app).
// رفع ملفات التطبيق: PUT /__app (X-Path, X-Type, X-Hash) و DELETE /__app (X-Path) و GET /__app (قائمة الملفات)، كلها بمفتاح الرفع.
// الشروح الإضافية اللي يكتبها المحرر من داخل التطبيق: GET /__notes (بمفتاح الرفع) و /notes (صفحة للإدارة بعد الدخول).
// رسائل «تواصل معنا» من التطبيق (مفاتيح msg:… في APP): /messages (صفحة للإدارة بعد الدخول)، والحذف POST /messages/delete.
// لوحة التحكم بالمنصة: /control (الصفحة محفوظة في DATA باسم control.html، تنرفع بـ PUT /__deploy مع X-Name: control.html)،
// و /api/control (قراءة وحفظ إعدادات المنصة في APP: "site" يقرأه التطبيق، و "site-admin" للإدارة بس: الاعتمادات والسجل)،
// و /api/messages (رسائل صفحة «تواصل معنا»: مفاتيح msg:). كلها بعد الدخول، والكتابة تحتاج الترويسة X-Qisas-Control.
// النسخ الاحتياطية: قبل كل حفظة تنحفظ الإعدادات اللي كانت قبلها في "site-history" (آخر ٣٠)، و GET /api/history يعرضها،
// و POST /api/restore يرجّع وحدة منها (ويحفظ اللي قبله بعد، فالرجوع نفسه يتراجع عنه).
// الأرقام: GET /api/stats?days=N يقرأ جدول العدّ المجهول (counts) اللي يكتبه التطبيق (worker/count.js)، من قاعدة D1 نفسها (الربط: DB).
// المصدر في مستودع التطبيق: admin/worker.js و admin/control.html (مع اختبارات test/admin.test.mjs).
const COOKIE = 'qa_session';
const enc = new TextEncoder();
async function sessionToken(env) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('qisas-admin-session-v1'));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function getCookie(req, name) { const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)')); return m ? m[1] : ''; }
const SEC = { 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-store' };
function loginPage(err, toControl) {
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>دخول الإدارة</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
<style>:root{--bg:#F4F2EE;--card:#fff;--ink:#1A1C27;--muted:#737789;--line:#E6E2DA;--accent:#E0533D}@media(prefers-color-scheme:dark){:root{--bg:#12131A;--card:#1B1D27;--ink:#F1EFEA;--muted:#9295A6;--line:#2C2F3D;--accent:#FF7A63}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font-family:"Vazirmatn",sans-serif;padding:16px;box-sizing:border-box}
form{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:32px 28px;width:100%;max-width:360px;box-shadow:0 10px 40px rgba(0,0,0,.08)}
.logo{width:48px;height:48px;border-radius:14px;background:linear-gradient(135deg,#E0533D,#7A4FD6);color:#fff;display:grid;place-items:center;font:600 22px "Vazirmatn";margin-bottom:16px}
h1{font:600 22px "Vazirmatn";margin:0 0 4px}p{color:var(--muted);margin:0 0 20px;font-size:14px}
input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;margin-bottom:12px;direction:ltr;text-align:left}
button{width:100%;padding:12px;border:0;border-radius:12px;background:var(--ink);color:var(--card);font:600 15px "Vazirmatn";cursor:pointer}.err{color:var(--accent);font-size:13.5px;margin-bottom:10px}</style></head>
<body><form method="post" action="/login${toControl ? '?next=/control' : ''}"><div class="logo">ق</div><h1>${toControl ? 'لوحة التحكم بالمنصة' : 'لوحة متابعة القصص'}</h1><p>للإدارة فقط. اكتب كلمة المرور.</p>${err ? '<div class="err">كلمة المرور غلط، جرّب مرة ثانية.</div>' : ''}
<input type="password" name="password" autocomplete="current-password" autofocus required placeholder="••••••••"><button>دخول</button></form></body></html>`,
    { status: err ? 401 : 200, headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
}
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ISO = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(\.\d+)?(Z|[+-]\d\d:\d\d)$/.test(v) && !isNaN(Date.parse(v)) ? new Date(Date.parse(v)).toISOString() : '';
const str = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
// Only what the panel may set, in the shape the app expects. Unknown sections, doors or surahs are dropped.
function cleanSite(b, cat) {
  b = b && typeof b === 'object' ? b : {};
  const secIds = new Set((cat.sections || []).map(x => x.id)), doorIds = new Set((cat.doors || []).map(x => x.id));
  const surahs = new Map((cat.surahs || []).map(x => [x.num, x]));
  const out = { sections: {}, doors: [], order: [], surahs: { hidden: [], at: {}, slugs: {} } };
  for (const [id, x] of Object.entries(b.sections || {})) {
    if (!secIds.has(id) || !x || (x.s !== 'off' && x.s !== 'soon')) continue;
    const e = { s: x.s }, d = str(x.d, 60), at = ISO(x.at);
    if (d) e.d = d; if (at) e.at = at;
    out.sections[id] = e;
  }
  out.doors = [...new Set((b.doors || []).filter(id => doorIds.has(id)))];
  out.order = [...new Set((b.order || []).filter(id => secIds.has(id)))];
  const hid = [...new Set(((b.surahs && b.surahs.hidden) || []).map(Number).filter(n => surahs.has(n)))].sort((x, y) => y - x);
  if (hid.length >= surahs.size && surahs.size) throw new Error('all-hidden');
  for (const n of hid) {
    out.surahs.hidden.push(n);
    out.surahs.slugs[n] = surahs.get(n).slugs || [];
    const at = ISO(b.surahs.at && b.surahs.at[n]); if (at) out.surahs.at[n] = at;
  }
  const bn = b.banner || {};
  if (str(bn.text, 300) || str(bn.textEn, 300)) {
    const link = str(bn.link, 300);
    out.banner = { on: !!bn.on, id: str(bn.id, 30) || Date.now().toString(36), text: str(bn.text, 300), textEn: str(bn.textEn, 300),
      link: /^(#[a-z0-9/-]*|https:\/\/[^\s"<>]+)$/i.test(link) ? link : '', linkText: str(bn.linkText, 40), linkTextEn: str(bn.linkTextEn, 40),
      tone: ['news', 'calm', 'warn'].includes(bn.tone) ? bn.tone : 'news' };
  }
  out.editOpen = !!b.editOpen;
  return out;
}
function cleanAdmin(b, cat) {
  b = b && typeof b === 'object' ? b : {};
  const nums = new Set((cat.surahs || []).map(x => String(x.num))), secIds = new Set((cat.sections || []).map(x => x.id)), out = {};
  for (const [k, ok] of [['approved', nums], ['reviewed', nums], ['approvedSec', secIds]]) {
    out[k] = {};
    for (const [n, d] of Object.entries(b[k] || {})) if (ok.has(n)) out[k][n] = str(d, 30) || new Date().toISOString().slice(0, 10);
  }
  out.gate = !!b.gate;
  out.note = str(b.note, 2000);
  return out;
}
// «اللي ما اعتُمد يبقى مخفي»: with the gate on, a section that isn't approved can't be shown (it shows «قريبًا» instead),
// a surah that isn't approved stays hidden, and neither can open by itself on a date.
function gateSite(site, admin, cat) {
  if (!admin.gate) return site;
  for (const { id } of cat.sections || []) {
    if (admin.approvedSec[id]) continue;
    const e = site.sections[id] || { s: 'soon' };
    delete e.at; site.sections[id] = e;
  }
  const hid = new Set(site.surahs.hidden);
  for (const x of cat.surahs || []) {
    if (admin.approved[x.num]) continue;
    hid.add(x.num); site.surahs.slugs[x.num] = x.slugs || []; delete site.surahs.at[x.num];
  }
  if (hid.size >= (cat.surahs || []).length && hid.size) throw new Error('gate-none');
  site.surahs.hidden = [...hid].sort((x, y) => y - x);
  return site;
}
// ---------- backups ----------
const HIST = 'site-history', KEEP = 30;
const adminCore = a => ({ approved: (a && a.approved) || {}, reviewed: (a && a.reviewed) || {}, approvedSec: (a && a.approvedSec) || {}, gate: !!(a && a.gate), note: (a && a.note) || '' });
const summary = x => { x = x || {}; const sec = Object.values(x.sections || {}); return { off: sec.filter(e => e.s === 'off').length, soon: sec.filter(e => e.s === 'soon').length, hidden: ((x.surahs && x.surahs.hidden) || []).length, banner: !!(x.banner && x.banner.on && x.banner.text) }; };
// Keeps what was there before a save (the panel's settings and the admin's marks, not the log), newest first.
async function remember(env, site, admin, what) {
  const h = (await env.APP.get(HIST, 'json')) || [];
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  h.unshift({ id, at: new Date().toISOString(), what: str(what, 400), site: site || {}, admin: adminCore(admin) });
  await env.APP.put(HIST, JSON.stringify(h.slice(0, KEEP)));
}
// ---------- text corrections (تعديل النصوص) ----------
// A correction never rewrites the uploaded file: it is kept as a small «replace this with that» in KV "text-edits"
// ({ files: { path: [{ id, from, to, n, at, was, now }] } }) and the app Worker applies it as it serves the file, so the next
// deploy can't wipe it. `n` picks which occurrence of `from` (0 = first) in the text as the earlier edits left it.
// scripts/pull-panel-edits.mjs copies them into the repo's own content so they become part of the source too.
const EDITS = 'text-edits';
// Only these text files can be corrected; never the mushaf (quran/), the shells, the search index or anything binary.
const EDITABLE = /^(en\/)?(stories|prophets|kids|extra|tadabbur|lataif|words|teacher)\/[A-Za-z0-9._\/-]+\.(html|json)$|^(en\/)?wonders\.json$/;
const okPath = p => typeof p === 'string' && p.length < 200 && !p.includes('..') && EDITABLE.test(p);
// The Qur'an itself is never edited from here: inside <span class="v"> in a story, a verse field of a section file,
// or text that carries the mushaf's full vowel marks.
const VERSE_KEYS = new Set(['v', 'verses', 'ayah', 'aya', 'ayat', 'quran']);
const marks = t => { const l = (t.match(/[ء-ي]/g) || []).length; return l ? (t.match(/[ً-ْٰۖ-ۭ]/g) || []).length / l : 0; };
function nthIndex(text, from, n) { let i = -1; for (let k = 0; k <= n; k++) { i = text.indexOf(from, i + 1); if (i < 0) return -1; } return i; }
function applyEdits(text, list) {
  for (const e of list || []) { const i = nthIndex(text, e.from, e.n || 0); if (i >= 0) text = text.slice(0, i) + e.to + text.slice(i + e.from.length); }
  return text;
}
function inVerse(raw, i, isJson) {
  if (isJson) { // the key of the string this position sits in (or of the array it belongs to)
    const before = raw.slice(0, i), q = before.lastIndexOf('":');
    const k = q < 0 ? '' : before.slice(before.lastIndexOf('"', q - 1) + 1, q);
    return VERSE_KEYS.has(k);
  }
  const open = raw.lastIndexOf('<span class="v"', i);
  return open >= 0 && raw.indexOf('</span>', open) > i;
}
async function textEdits(env) { const d = await env.APP.get(EDITS, 'json'); return d && d.files ? d : { files: {} }; }
async function textApi(req, env, url, p, m) {
  if (p === '/api/text/files' && m === 'GET') {
    const out = []; let cursor;
    do { const r = await env.APP.list({ prefix: 'f:', cursor }); for (const k of r.keys) { const f = k.name.slice(2); if (okPath(f)) out.push(f); } cursor = r.list_complete ? null : r.cursor; } while (cursor);
    return jsonRes({ files: out.sort() });
  }
  if (p === '/api/text/raw' && m === 'GET') {
    const path = url.searchParams.get('path');
    if (!okPath(path)) return jsonRes({ error: 'path' }, 400);
    const raw = await env.APP.get('f:' + path, 'text');
    return raw == null ? jsonRes({ error: 'missing' }, 404) : new Response(raw, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  if (p === '/api/text/edits' && m === 'GET') return jsonRes(await textEdits(env));
  if (p === '/api/text/edits' && m === 'POST') {
    let b = {}; try { b = await req.json(); } catch (e) { return jsonRes({ error: 'json' }, 400); }
    const { path } = b, from = typeof b.from === 'string' ? b.from : '', to = typeof b.to === 'string' ? b.to : '', n = Math.max(0, Math.min(500, +b.n || 0));
    if (!okPath(path)) return jsonRes({ error: 'path' }, 400);
    if (!from || from.length > 1500 || to.length > 3000 || from === to) return jsonRes({ error: 'size' }, 400);
    const raw = await env.APP.get('f:' + path, 'text');
    if (raw == null) return jsonRes({ error: 'missing' }, 404);
    const doc = await textEdits(env), list = doc.files[path] || [];
    const cur = applyEdits(raw, list), i = nthIndex(cur, from, n), isJson = path.endsWith('.json');
    if (i < 0) return jsonRes({ error: 'not-found' }, 409); // the file changed since the panel read it
    // no markup goes in or out: the replaced text is plain text in both
    if (/[<>]/.test(from) || /[<>]/.test(to) || (isJson && /(^|[^\\])"/.test(to))) return jsonRes({ error: 'markup' }, 400);
    if (inVerse(cur, i, isJson) || marks(from) > 0.35 || marks(to) > 0.35) return jsonRes({ error: 'verse' }, 400);
    const next = cur.slice(0, i) + to + cur.slice(i + from.length);
    if (isJson) { try { JSON.parse(next); } catch (e) { return jsonRes({ error: 'json-broken' }, 400); } }
    const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), from, to, n, at: new Date().toISOString(), was: str(b.was, 400), now: str(b.now, 400) };
    doc.files[path] = [...list, e];
    await env.APP.put(EDITS, JSON.stringify(doc));
    return jsonRes({ ok: true, edit: e, files: doc.files });
  }
  const me = p.match(/^\/api\/text\/edits\/([a-z0-9]{6,20})$/);
  if (me && m === 'DELETE') {
    const doc = await textEdits(env); let hit = false;
    for (const [f, l] of Object.entries(doc.files)) { const k = l.filter(e => e.id !== me[1]); if (k.length !== l.length) { hit = true; if (k.length) doc.files[f] = k; else delete doc.files[f]; } }
    if (!hit) return jsonRes({ error: 'no-edit' }, 404);
    await env.APP.put(EDITS, JSON.stringify(doc));
    return jsonRes({ ok: true, files: doc.files });
  }
  return null;
}
const jsonRes = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
async function appFiles(env) {
  const out = []; let cursor;
  do { const r = await env.APP.list({ prefix: 'f:', cursor }); for (const k of r.keys) out.push({ path: k.name.slice(2), h: k.metadata && k.metadata.h }); cursor = r.list_complete ? null : r.cursor; } while (cursor);
  return out;
}
function notesPage(doc) {
  const notes = (doc.notes || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const rows = notes.map(n => `<article><p class="m">${esc(n.slug)} · ${esc(String(n.at).slice(0, 16).replace('T', ' '))} UTC · ${n.gid ? 'بدل شرح كلمة' : 'شرح إضافي'}</p><h2>${esc(n.quote)}</h2><p>${esc(n.text)}</p>${n.src ? `<p class="s">المصدر: ${esc(n.src)}</p>` : ''}<p class="st">بانتظار المراجعة الشرعية</p></article>`).join('');
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>الشروح الإضافية</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
<style>:root{--bg:#F4F2EE;--card:#fff;--ink:#1A1C27;--muted:#737789;--line:#E6E2DA;--accent:#E0533D}@media(prefers-color-scheme:dark){:root{--bg:#12131A;--card:#1B1D27;--ink:#F1EFEA;--muted:#9295A6;--line:#2C2F3D;--accent:#FF7A63}}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Vazirmatn",sans-serif;padding:24px 16px;line-height:1.8}main{max-width:760px;margin:0 auto}a{color:var(--accent)}
h1{font-size:24px;margin:0 0 4px}.lead{color:var(--muted);margin:0 0 20px}article{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:0 0 12px}
article h2{font-size:19px;margin:2px 0 6px}article p{margin:0 0 6px}.m,.s{color:var(--muted);font-size:13.5px}.st{display:inline-block;font-size:12.5px;padding:2px 10px;border-radius:99px;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent);margin:4px 0 0}</style></head>
<body><main><p><a href="/">← لوحة المتابعة</a></p><h1>الشروح الإضافية من التطبيق (${notes.length})</h1><p class="lead">اللي أضفته من داخل التطبيق بعد فك القفل. تطلع للقراء فورًا، وكلها تحتاج مراجعة شرعية. القائمة هنا حية، الأحدث أول.</p>${rows || '<p class="lead">ما فيه شروح إضافية للحين.</p>'}</main></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
}
async function listMessages(env) {
  const keys = []; let cursor;
  do { const r = await env.APP.list({ prefix: 'msg:', cursor }); keys.push(...r.keys.map(k => k.name)); cursor = r.list_complete ? null : r.cursor; } while (cursor && keys.length < 1000);
  keys.sort().reverse();
  const out = [];
  for (const k of keys.slice(0, 300)) { const m = await env.APP.get(k, 'json'); if (m) out.push({ id: k.slice(4), ...m }); }
  return { list: out, total: keys.length };
}
const KINDS = { note: 'ملاحظة على المحتوى', error: 'خطأ في آية أو معلومة', idea: 'فكرة أو اقتراح', other: 'شي ثاني' };
function messagesPage({ list, total }) {
  const LANG_AR = { en: 'الإنجليزية', id: 'الإندونيسية', ur: 'الأردية', tr: 'التركية', fr: 'الفرنسية', bn: 'البنغالية', ms: 'الملايوية' }; // the edition a message came from (i18n/langs.json)
  const rows = list.map(m => `<article><p class="m">${esc(String(m.at).slice(0, 16).replace('T', ' '))} UTC · من النسخة ${LANG_AR[m.lang] || 'العربية'}${m.page ? ' · الصفحة: ' + esc(m.page) : ''}</p><p class="st">${esc(KINDS[m.kind] || m.kind)}</p><p class="t">${esc(m.text)}</p><p class="s">${esc(m.name || 'بدون اسم')}${m.email ? ` · <a href="mailto:${esc(m.email)}" dir="ltr">${esc(m.email)}</a>` : ' · ما ترك إيميل'}</p><form method="post" action="/messages/delete"><input type="hidden" name="id" value="${esc(m.id)}"><button>احذف</button></form></article>`).join('');
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>رسائل الزوار</title>
<link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700&display=swap" rel="stylesheet">
<style>:root{--bg:#F4F2EE;--card:#fff;--ink:#1A1C27;--muted:#737789;--line:#E6E2DA;--accent:#E0533D}@media(prefers-color-scheme:dark){:root{--bg:#12131A;--card:#1B1D27;--ink:#F1EFEA;--muted:#9295A6;--line:#2C2F3D;--accent:#FF7A63}}
body{margin:0;background:var(--bg);color:var(--ink);font-family:"Vazirmatn",sans-serif;padding:24px 16px;line-height:1.8}main{max-width:760px;margin:0 auto}a{color:var(--accent)}
h1{font-size:24px;margin:0 0 4px}.lead{color:var(--muted);margin:0 0 20px}article{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:0 0 12px}
article p{margin:0 0 6px}.t{white-space:pre-wrap;font-size:17px}.m,.s{color:var(--muted);font-size:13.5px}.st{display:inline-block;font-size:12.5px;padding:2px 10px;border-radius:99px;background:color-mix(in srgb,var(--accent) 14%,transparent);color:var(--accent)}
form{margin:8px 0 0}button{font:inherit;font-size:13px;border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:99px;padding:2px 14px;cursor:pointer}</style></head>
<body><main><p><a href="/">← لوحة المتابعة</a></p><h1>رسائل الزوار (${total})</h1><p class="lead">اللي وصل من صفحة «تواصل معنا» في التطبيق. الأحدث أول، وكل رسالة تنمسح تلقائيًا بعد سنة. القائمة حية، والرسالة الجديدة ممكن تتأخر دقيقة قبل ما تطلع.</p>${rows || '<p class="lead">ما وصلت رسائل للحين.</p>'}</main></body></html>`,
    { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...SEC } });
}
// «الأرقام»: the anonymous count the app keeps (worker/count.js writes it: one row per day, edition, event and key).
// daily: every event by day, with a story's reads and finishes added up under one key; stories: the same two by story.
// Days are Riyadh days, as the app files them. Nothing in the table belongs to a visitor, so there is nothing to hide.
export async function stats(env, days) {
  const n = Math.min(400, Math.max(1, parseInt(days, 10) || 30));
  const day = t => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
  const to = day(Date.now()), from = day(Date.now() - (n - 1) * 864e5);
  const out = { ok: true, days: n, from, to, daily: [], stories: [], titles: {} };
  if (!env.DB) return { ...out, ok: false, why: 'no-db' };
  try {
    const [d, s] = await Promise.all([
      env.DB.prepare("SELECT day, lang, ev, CASE WHEN ev IN ('read','done') THEN '' ELSE k END AS k, SUM(n) AS n FROM counts WHERE day >= ? GROUP BY day, lang, ev, CASE WHEN ev IN ('read','done') THEN '' ELSE k END ORDER BY day").bind(from).all(),
      env.DB.prepare("SELECT lang, ev, k, SUM(n) AS n FROM counts WHERE day >= ? AND ev IN ('read','done') GROUP BY lang, ev, k").bind(from).all(),
    ]);
    out.daily = d.results || []; out.stories = s.results || [];
  } catch (e) {
    // the app makes the table the first time it counts something: before that there is simply nothing yet
    if (!/no such table/i.test(String(e && e.message || e))) return { ...out, ok: false, why: 'db' };
  }
  if (out.stories.length && env.APP) {
    const info = await env.APP.get('f:og.json', 'json').catch(() => null);
    for (const r of out.stories) { const e = info && info.stories && info.stories[r.k]; if (e) out.titles[r.k] = e.t; }
  }
  return out;
}
async function controlApi(req, env, url) {
  if (!env.APP) return jsonRes({ error: 'no-app' }, 500);
  const p = url.pathname, m = req.method;
  // A custom header can't be sent from another site without asking first, so a stray form or link can't change anything.
  if (m !== 'GET' && req.headers.get('X-Qisas-Control') !== '1') return jsonRes({ error: 'header' }, 403);
  const catalog = async () => (await env.APP.get('f:catalog.json', 'json')) || { doors: [], sections: [], surahs: [] };
  if (p.startsWith('/api/text/')) { const r = await textApi(req, env, url, p, m); if (r) return r; }
  if (p === '/api/control' && m === 'GET') {
    const [site, admin, cat, notes, msgs] = await Promise.all([env.APP.get('site', 'json'), env.APP.get('site-admin', 'json'), catalog(),
      env.APP.get('notes', 'json'), env.APP.list({ prefix: 'msg:', limit: 1000 })]);
    return jsonRes({ site: site || {}, admin: admin || {}, catalog: cat, notes: ((notes && notes.notes) || []).length, messages: msgs.keys.length, now: new Date().toISOString() });
  }
  if (p === '/api/control' && m === 'PUT') {
    let b = {}; try { b = await req.json(); } catch (e) { return jsonRes({ error: 'json' }, 400); }
    const [cur, admin0, cat] = await Promise.all([env.APP.get('site', 'json'), env.APP.get('site-admin', 'json'), catalog()]);
    // Two tabs (or two people) saving over each other: the second one is told to reload first.
    if (((cur && cur.v) || 0) !== (+b.base || 0)) return jsonRes({ error: 'stale', site: cur }, 409);
    let site; const ad = cleanAdmin(b.admin, cat);
    try { site = gateSite(cleanSite(b.site, cat), ad, cat); } catch (e) { return jsonRes({ error: e.message }, 400); }
    site.v = Math.max(Date.now(), ((cur && cur.v) || 0) + 1); // always newer than the copy it replaces
    await remember(env, cur, admin0, str(b.what, 400) || 'تعديل الإعدادات');
    const admin = { ...ad, log: [{ at: new Date().toISOString(), what: str(b.what, 400) || 'تعديل الإعدادات' }, ...((admin0 && admin0.log) || [])].slice(0, 150) };
    await env.APP.put('site', JSON.stringify(site));
    await env.APP.put('site-admin', JSON.stringify(admin));
    return jsonRes({ ok: true, site, admin });
  }
  if (p === '/api/stats' && m === 'GET') return jsonRes(await stats(env, url.searchParams.get('days')));
  if (p === '/api/history' && m === 'GET') {
    const h = (await env.APP.get(HIST, 'json')) || [];
    return jsonRes({ list: h.map(e => ({ id: e.id, at: e.at, what: e.what, sum: summary(e.site) })), keep: KEEP });
  }
  if (p === '/api/restore' && m === 'POST') {
    let b = {}; try { b = await req.json(); } catch (e) { return jsonRes({ error: 'json' }, 400); }
    const [cur, admin0, cat, h] = await Promise.all([env.APP.get('site', 'json'), env.APP.get('site-admin', 'json'), catalog(), env.APP.get(HIST, 'json')]);
    if (((cur && cur.v) || 0) !== (+b.base || 0)) return jsonRes({ error: 'stale', site: cur }, 409);
    const e = (h || []).find(x => x.id === b.id);
    if (!e) return jsonRes({ error: 'no-backup' }, 404);
    let site; const ad = cleanAdmin(e.admin, cat);
    try { site = gateSite(cleanSite(e.site, cat), ad, cat); } catch (er) { return jsonRes({ error: er.message }, 400); }
    site.v = Math.max(Date.now(), ((cur && cur.v) || 0) + 1); // always newer than the copy it replaces
    await remember(env, cur, admin0, `الرجوع لنسخة «${e.what || 'تعديل'}»`);
    const admin = { ...ad, log: [{ at: new Date().toISOString(), what: `رجّعت الإعدادات لما كانت قبل: ${e.what || 'تعديل'}` }, ...((admin0 && admin0.log) || [])].slice(0, 150) };
    await env.APP.put('site', JSON.stringify(site));
    await env.APP.put('site-admin', JSON.stringify(admin));
    return jsonRes({ ok: true, site, admin });
  }
  if (p === '/api/messages' && m === 'GET') {
    const r = await env.APP.list({ prefix: 'msg:', limit: 300 });
    // ids start with the time they arrived, so the newest sort first
    const keys = r.keys.slice().sort((a, b) => b.name.localeCompare(a.name)).slice(0, 200);
    const vals = await Promise.all(keys.map(k => env.APP.get(k.name, 'json')));
    return jsonRes({ messages: keys.map((k, i) => ({ id: k.name.slice(4), ...(vals[i] || {}) })).filter(x => x.text) });
  }
  const mm = p.match(/^\/api\/messages\/([a-z0-9-]{4,40})$/);
  if (mm && m === 'DELETE') { await env.APP.delete('msg:' + mm[1]); return jsonRes({ ok: true }); }
  return jsonRes({ error: 'not found' }, 404);
}
export default {
  cleanSite, cleanAdmin, applyEdits, // for the tests (test/admin.test.mjs)
  async fetch(req, env) {
    const url = new URL(req.url);
    const deployOk = () => env.DEPLOY_KEY && safeEq(req.headers.get('X-Deploy-Key') || '', env.DEPLOY_KEY);
    if (url.pathname === '/__app' || url.pathname === '/__notes' || url.pathname === '/__edits') {
      if (!deployOk() || !env.APP) return new Response('forbidden', { status: 403 });
      if (url.pathname === '/__notes') return jsonRes((await env.APP.get('notes', 'json')) || { notes: [] });
      if (url.pathname === '/__edits') return jsonRes(await textEdits(env));
      if (req.method === 'GET') return jsonRes(await appFiles(env));
      const p = req.headers.get('X-Path') || '';
      if (!/^[A-Za-z0-9._\/-]{1,200}$/.test(p) || p.includes('..')) return new Response('bad path', { status: 400 });
      if (req.method === 'DELETE') { await env.APP.delete('f:' + p); return jsonRes({ ok: true }); }
      if (req.method !== 'PUT') return new Response('method', { status: 405 });
      const buf = await req.arrayBuffer();
      await env.APP.put('f:' + p, buf, { metadata: { t: req.headers.get('X-Type') || 'application/octet-stream', h: req.headers.get('X-Hash') || '' } });
      return jsonRes({ ok: true, bytes: buf.byteLength });
    }
    if (url.pathname === '/__deploy') {
      if (req.method !== 'PUT' || !env.DEPLOY_KEY || !safeEq(req.headers.get('X-Deploy-Key') || '', env.DEPLOY_KEY)) return new Response('forbidden', { status: 403 });
      const body = await req.text();
      if (body.length < 1000) return new Response('too small', { status: 400 });
      const name = req.headers.get('X-Name') === 'control.html' ? 'control.html' : 'index.html';
      await env.DATA.put(name, body, { metadata: { at: new Date().toISOString(), bytes: body.length } });
      return new Response(JSON.stringify({ ok: true, bytes: body.length }), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname === '/login' && req.method === 'POST') {
      const f = await req.formData(); const pw = String(f.get('password') || '');
      if (!safeEq(pw, env.ADMIN_PASSWORD || '\u0000')) { await new Promise(r => setTimeout(r, 800)); return loginPage(true); }
      const next = url.searchParams.get('next') === '/control' ? '/control' : '/';
      return new Response(null, { status: 303, headers: { Location: next, 'Set-Cookie': `${COOKIE}=${await sessionToken(env)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=2592000`, ...SEC } });
    }
    if (url.pathname === '/logout') return new Response(null, { status: 303, headers: { Location: '/login', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0`, ...SEC } });
    const ok = env.ADMIN_PASSWORD && safeEq(getCookie(req, COOKIE), await sessionToken(env));
    if (!ok) {
      if (url.pathname.startsWith('/api/')) return jsonRes({ error: 'login' }, 401);
      return url.pathname === '/login' ? loginPage(false, url.searchParams.get('next') === '/control') : new Response(null, { status: 303, headers: { Location: url.pathname === '/control' ? '/login?next=/control' : '/login', ...SEC } });
    }
    if (url.pathname.startsWith('/api/')) return controlApi(req, env, url);
    if (url.pathname === '/control') {
      const html = await env.DATA.get('control.html');
      return new Response(html || '<!doctype html><meta charset="utf-8"><body dir="rtl" style="font-family:sans-serif;padding:40px">لوحة التحكم ما انرفعت للحين.</body>', { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
    }
    if (url.pathname === '/messages' && env.APP) return messagesPage(await listMessages(env));
    if (url.pathname === '/messages/delete' && req.method === 'POST' && env.APP) {
      const id = String((await req.formData()).get('id') || '');
      if (/^[0-9]{14,20}-[0-9a-f]{8}$/.test(id)) await env.APP.delete('msg:' + id);
      return new Response(null, { status: 303, headers: { Location: '/messages', ...SEC } });
    }
    if (url.pathname === '/notes') return notesPage(env.APP ? ((await env.APP.get('notes', 'json')) || { notes: [] }) : { notes: [] });
    if (url.pathname !== '/' && url.pathname !== '/index.html') return new Response(null, { status: 303, headers: { Location: '/' } });
    const html = await env.DATA.get('index.html');
    return new Response(html || '<!doctype html><meta charset="utf-8"><body dir="rtl" style="font-family:sans-serif;padding:40px">اللوحة ما انرفعت للحين.</body>', { headers: { 'Content-Type': 'text/html; charset=utf-8', ...SEC } });
  }
};
