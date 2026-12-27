// قصص السور: the app's Worker (qisas-app).
// - Serves the built app (dist/) from KV: key "f:<path>", metadata { t: content type, h: hash }.
//   Files are uploaded through the admin Worker (qisas-admin /__app), which shares the same KV.
// - Optional reader password (secret APP_PASSWORD): while the stories await religious review the
//   whole app can sit behind it. Fonts, icons and the manifest stay open so the login page looks right.
// - Extra explanations ("notes") that the editor adds from inside the app: one D1 row each (worker/store.js), copied to KV "notes".
//   Reading them is open to anyone who can open the app. Writing needs a short-lived token that
//   POST /api/unlock hands out only for the right PIN (secret EDITOR_PIN). The PIN never reaches
//   the browser's storage, only the token does.
// - Teacher accounts, kits and the virtual class: worker/class.js (D1 binding DB, optional). Closed (503 "off") while the
//   control panel has وضع المعلم switched off or not open yet.
// - The «تواصل معنا» form: POST /api/contact keeps each message in KV ("msg:<time>-<id>"); they are read only on the
//   admin Worker's /messages page and the control panel (no email).
// - Platform settings (KV key "site"), written by the admin control panel (qisas-admin /api/control): which sections
//   show, hide or say «قريبًا», their order, hidden surahs, a home banner, and editing without the PIN. They are put into
//   every index.html as it is served (var SITE_CFG=...), so the app opens already right. Story files of a hidden surah
//   answer 404. A section or surah given an opening time opens by itself once it passes.
// - Text corrections from the control panel («تعديل النصوص», KV "text-edits") are applied to a story or section file as it
//   is served; any correction also renames the offline cache in sw.js so phones fetch the corrected files.
// - A story's own address, /s/<slug> (and /en/s/<slug>): the same app, served with that story's title, picture and first
//   lines in the page (worker/page.js), so the link shows a real preview when it is sent and opens on the story itself.
//   /kids (and /en/kids) does the same for ركن الصغار: its own title and picture in the preview.
// - The anonymous count (worker/count.js, POST /api/count): daily totals only, no cookie, no visitor id, no address kept.
// Bindings: APP (KV), DB (D1, optional). Secrets: EDITOR_PIN, APP_PASSWORD (optional).

import { classApi } from './class.js';
import { giftApi } from './gift.js';
import { countApi } from './count.js';
import { findBlock, storyBlock, sectionBlock, bootOf, inScript } from './page.js';
import { getNotes, saveNote, tries, addTry, undoTry } from './store.js';
import { scriptPolicy, basePolicy } from './csp.js';

const enc = new TextEncoder(), dec = new TextDecoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
// Phones with an Arabic keyboard type ٠١٢٣٤٥٦٧٨٩ (or Persian ۰-۹). Treat them as 0-9 so the same PIN or password works.
const asciiDigits = v => String(v || '').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, d => String((d.charCodeAt(0) & 0xF) % 10)).replace(/[\s\u200B-\u200F\u061C\u2066-\u2069\uFEFF]+/g, '');
// The PIN is digits only, so anything else a keyboard slips in (spaces, direction marks) is dropped.
const pinDigits = v => asciiDigits(v).replace(/\D/g, '');
function safeEq(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function cookie(req, name) { const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)')); return m ? m[1] : ''; }
const json = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
// The page may not be framed by another site, and no page may change the base URL or load plugins. An HTML page of the
// app also gets a script policy made from the page as it is sent (worker/csp.js).
const SEC = { 'X-Robots-Tag': 'noindex, nofollow', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': basePolicy, 'X-Frame-Options': 'DENY' };

const TOKEN_HOURS = 12;
const READER_COOKIE = 'qa_reader';
const SLUG = /^[a-z0-9-]{2,40}$/;
const NOTE_ID = /^[a-z0-9]{6,24}$/;
const GLOSS_ID = /^[a-z0-9_-]{2,40}$/;

async function readerToken(env) { return hmac(env.APP_PASSWORD, 'qisas-reader-v1'); }
async function editorToken(env, exp) { return exp + '.' + await hmac(env.EDITOR_PIN, 'qisas-editor-v1:' + exp); }
// EDITING_OPEN=1 (a plain variable) drops the PIN: anyone past the reader password can edit. For while the content is still being revised.
// The control panel can also open editing (site.editOpen) without touching the Worker's variables.
// Settings are read at most every few seconds per Worker instance (KV itself may take up to a minute to show a new value everywhere).
const siteCache = new WeakMap();
async function getSite(env) {
  const c = siteCache.get(env.APP);
  if (c && Date.now() - c.at < 5000) return c.s;
  let s = null; try { s = await env.APP.get('site', { type: 'json', cacheTtl: 30 }); } catch (e) {}
  s = s && typeof s === 'object' ? s : {};
  siteCache.set(env.APP, { s, at: Date.now() });
  return s;
}
const editingOpen = async env => env.EDITING_OPEN === '1' || !!(await getSite(env)).editOpen;
async function editorOk(req, env) {
  if (await editingOpen(env)) return true;
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '');
  const [exp] = t.split('.');
  if (!env.EDITOR_PIN || !/^\d{10,}$/.test(exp || '') || +exp < Date.now()) return false;
  return safeEq(t, await editorToken(env, exp));
}

// A few wrong PINs in a row lock unlocking for that address for 15 minutes (counters: worker/store.js).
const PIN_TRIES = 5;

// Text corrections from the control panel (KV "text-edits", written by the admin Worker's /api/text/edits): each one replaces
// the n-th `from` with `to` in one file as it is served, so a later deploy can't wipe it. Same rule as admin/worker.js applyEdits.
const editsCache = new WeakMap();
async function getEdits(env) {
  const c = editsCache.get(env.APP);
  if (c && Date.now() - c.at < 5000) return c.d;
  let d = null; try { d = await env.APP.get('text-edits', { type: 'json', cacheTtl: 30 }); } catch (e) {}
  d = d && d.files ? d.files : {};
  editsCache.set(env.APP, { d, at: Date.now() });
  return d;
}
function nthIndex(text, from, n) { let i = -1; for (let k = 0; k <= n; k++) { i = text.indexOf(from, i + 1); if (i < 0) return -1; } return i; }
export function applyEdits(text, list) {
  for (const e of Array.isArray(list) ? list : []) { if (!e || typeof e.from !== 'string' || typeof e.to !== 'string') continue; const i = nthIndex(text, e.from, e.n || 0); if (i >= 0) text = text.slice(0, i) + e.to + text.slice(i + e.from.length); }
  return text;
}

function cleanNote(id, b) {
  const s = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
  const n = { id, slug: s(b.slug, 40), text: s(b.text, 3000), src: s(b.src, 400), at: new Date().toISOString() };
  if (!SLUG.test(n.slug) || !n.text) return null;
  if (b.gid) { // replaces the meaning of a built-in glossary word
    n.gid = s(b.gid, 40); if (!GLOSS_ID.test(n.gid)) return null;
    n.quote = s(b.quote, 120);
  } else { // a phrase the editor highlighted in the story
    n.quote = typeof b.quote === 'string' ? b.quote.slice(0, 400) : '';
    n.prefix = typeof b.prefix === 'string' ? b.prefix.slice(-60) : '';
    n.suffix = typeof b.suffix === 'string' ? b.suffix.slice(0, 60) : '';
    if (!n.quote.trim()) return null;
  }
  return n;
}

// What the app may see of the settings (the panel keeps its own notes elsewhere).
const due = (at, now) => typeof at === 'string' && !isNaN(Date.parse(at)) && Date.parse(at) <= now;
function effective(s, now = Date.now()) {
  s = s || {};
  const sections = {};
  for (const [id, x] of Object.entries(s.sections || {})) if (x && (x.s === 'off' || x.s === 'soon') && !due(x.at, now)) sections[id] = { s: x.s, ...(x.d ? { d: x.d } : {}) };
  const su = s.surahs || {}, at = su.at || {};
  const hidden = (su.hidden || []).filter(n => !due(at[n], now));
  const slugs = hidden.flatMap(n => (su.slugs && su.slugs[n]) || []);
  return { sections, hidden, slugs };
}
function publicSite(s) {
  const { doors, order, banner, v } = s || {};
  const e = effective(s);
  return { v: v || 0, sections: e.sections, doors: doors || [], order: order || [], surahs: { hidden: e.hidden }, banner: banner || null };
}
const withEdits = (pub, edits) => {
  const edited = Object.keys(edits).map(k => (/^extra\/([a-z]+)\.json$/.exec(k) || [])[1]).filter(Boolean).sort();
  // Titles and short texts the first page keeps copies of (front/, its own script): each file's corrections as [as it was, as it is].
  const fix = Object.fromEntries(Object.entries(edits).filter(([k]) => /^(extra|prophets|tadabbur|lataif|words)\/|^wonders\.json$/.test(k)).map(([k, l]) => [k, (Array.isArray(l) ? l : []).filter(e => e && typeof e.was === 'string' && typeof e.now === 'string' && e.was && e.now && e.was !== e.now && e.was.length < 400 && e.now.length < 400).map(e => [e.was, e.now])]).filter(([, l]) => l.length));
  return edited.length || Object.keys(fix).length ? { ...pub, ...(edited.length ? { edited } : {}), ...(Object.keys(fix).length ? { fix } : {}) } : pub;
};
// A short fingerprint of what the page will carry (it changes when a scheduled opening passes, not only on saves).
const fp = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };

async function api(req, env, url) {
  const p = url.pathname;
  if (p === '/api/notes' && req.method === 'GET') return json(await editingOpen(env) ? { ...(await getNotes(env)), open: true } : await getNotes(env));
  if (p === '/api/site' && req.method === 'GET') return json(publicSite(await getSite(env)));
  if (p === '/api/unlock' && req.method === 'POST') {
    const ip = req.headers.get('CF-Connecting-IP') || 'local';
    // Each try is counted before the PIN is checked, so tries sent all at once can't slip past the limit; a right PIN gives its try back.
    const rk = 'rl:' + ip;
    if (await tries(env, rk) >= PIN_TRIES || await addTry(env, rk, 900) > PIN_TRIES) return json({ error: 'wait' }, 429);
    let raw = '', pin = '';
    try { raw = String((await req.json()).pin || ''); pin = pinDigits(raw); } catch (e) {}
    const ok = !!env.EDITOR_PIN && await safeEqHash(pin, pinDigits(env.EDITOR_PIN));
    // For Workers Logs: why an unlock failed, never the PIN itself.
    console.log(JSON.stringify({ unlock: ok ? 'ok' : env.EDITOR_PIN ? 'wrong' : 'no-pin-set', typed: raw.length, digits: pin.length, nonAscii: /[^\x20-\x7e]/.test(raw), letters: /[^0-9\u0660-\u0669\u06F0-\u06F9\s]/.test(raw) }));
    if (ok) await undoTry(env, rk);
    else {
      await new Promise(r => setTimeout(r, 700));
      return json({ error: 'pin' }, 401);
    }
    const exp = Date.now() + TOKEN_HOURS * 3600e3;
    return json({ token: await editorToken(env, exp), exp });
  }
  const m = p.match(/^\/api\/notes\/([a-z0-9]+)$/);
  if (m && (req.method === 'PUT' || req.method === 'DELETE')) {
    if (!(await editorOk(req, env))) return json({ error: 'locked' }, 401);
    if (!NOTE_ID.test(m[1])) return json({ error: 'id' }, 400);
    let note = null;
    if (req.method === 'PUT') {
      let b = {}; try { b = await req.json(); } catch (e) {}
      note = cleanNote(m[1], b);
      if (!note) return json({ error: 'invalid' }, 400);
    }
    const r = await saveNote(env, m[1], note, 5000);
    if (r.error) return json({ error: r.error }, 400);
    return json({ ok: true, note, v: r.v });
  }
  if (p === '/api/contact' && req.method === 'POST') return contact(req, env);
  return json({ error: 'not found' }, 404);
}

// ---------- contact form ----------
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i;
const CONTACT_KINDS = ['note', 'error', 'idea', 'other'];
// The editions a contact message can come from (i18n/langs.json).
const LANG_CODES = ['ar', 'en', 'id', 'ur', 'tr', 'fr', 'bn', 'ms'];
export function cleanMessage(b) {
  const s = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '';
  const m = { name: s(b.name, 80), email: s(b.email, 200), kind: CONTACT_KINDS.includes(b.kind) ? b.kind : 'other', text: s(b.text, 4000), page: s(b.page, 200), lang: LANG_CODES.includes(b.lang) ? b.lang : 'ar' };
  if (m.text.length < 5) return { error: 'text' };
  if (m.email && !EMAIL.test(m.email)) return { error: 'email' };
  return { m };
}
async function contact(req, env) {
  let b = {}; try { b = await req.json(); } catch (e) {}
  // Bots fill the hidden field, or send faster than a person can type: pretend it worked and keep nothing.
  if (b.website || (typeof b.ms === 'number' && b.ms < 2500)) return json({ ok: true });
  const { m, error } = cleanMessage(b);
  if (error) return json({ error }, 400);
  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  const rk = 'rc:' + (await hmac('contact-ip', ip)).slice(0, 16);
  if (await addTry(env, rk, 3600) > 5) return json({ error: 'wait' }, 429);
  const at = new Date().toISOString();
  const id = at.replace(/[-:.TZ]/g, '') + '-' + crypto.randomUUID().slice(0, 8);
  await env.APP.put('msg:' + id, JSON.stringify({ ...m, at }), { expirationTtl: 60 * 60 * 24 * 365 });
  return json({ ok: true });
}
// Compare without leaking length or content through timing.
async function safeEqHash(a, b) { return safeEq(await hmac('pin-compare', a), await hmac('pin-compare', b)); }

function loginPage(err) {
  return new Response(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>قصص السور</title>
<style>@font-face{font-family:V;font-weight:400 800;src:url(/fonts/vazirmatn-arabic-700.woff2) format("woff2")}
:root{--bg:#F4F4F6;--card:#fff;--ink:#121216;--muted:#686A73;--line:rgba(18,18,22,.1);--brand:#E4572E}@media(prefers-color-scheme:dark){:root{--bg:#0C0C0F;--card:#17171C;--ink:#F2F2F5;--muted:#A0A2AC;--line:rgba(255,255,255,.1);--brand:#FF7A50}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font-family:V,system-ui,sans-serif;padding:16px;box-sizing:border-box}
form{background:var(--card);border-radius:24px;padding:30px 24px;width:100%;max-width:360px;box-shadow:0 10px 30px -12px rgba(20,20,40,.28)}
h1{font-size:26px;margin:0 0 6px}p{color:var(--muted);margin:0 0 20px;font-size:15px;line-height:1.8}
input{width:100%;box-sizing:border-box;height:50px;padding:0 16px;border-radius:14px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-size:16px;margin-bottom:12px}
button{width:100%;height:50px;border:0;border-radius:999px;background:var(--brand);color:#fff;font:700 16px V,system-ui,sans-serif;cursor:pointer}.err{color:var(--brand);font-size:14px;margin-bottom:10px}</style></head>
<body><form method="post" action="/__login"><h1>قصص السور</h1><p>التطبيق في مرحلة التجربة. اكتب كلمة المرور اللي وصلتك.</p>${err ? '<div class="err">كلمة المرور غلط، جرّب مرة ثانية.</div>' : ''}
<input type="password" name="password" autocomplete="current-password" autofocus required aria-label="كلمة المرور"><button>ادخل</button></form></body></html>`,
    { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...SEC } });
}

async function serveFile(req, env, path) {
  // A folder ("/", "/en/", "/id/") is its own index.html. Any other address without a file extension is a page of the
  // app: its language edition's own shell (/en/..., /id/...), the Arabic one everywhere else.
  let key = path.slice(1);
  if (key === '' || key.endsWith('/')) key += 'index.html';
  const lang = /^([a-z]{2})(\/|$)/.exec(key), shellKey = lang ? lang[1] + '/index.html' : 'index.html';
  const site = await getSite(env);
  const story = /^(?:[a-z]{2}\/)?stories\/([a-z0-9-]+)\./.exec(key);
  if (story && effective(site).slugs.includes(story[1])) return new Response('not found', { status: 404, headers: { ...SEC, 'Cache-Control': 'no-store' } });
  let { value, metadata } = await env.APP.getWithMetadata('f:' + key, 'arrayBuffer');
  if (!value && (!/\.[a-z0-9]+$/i.test(key) || /^[a-z]{2}\/index\.html$/.test(key))) {
    // A page of a language edition (/en/..., /id/...) opens that edition's shell when it exists, else the Arabic one.
    if (shellKey !== 'index.html') ({ value, metadata } = await env.APP.getWithMetadata('f:' + (key = shellKey), 'arrayBuffer'));
    if (!value) ({ value, metadata } = await env.APP.getWithMetadata('f:' + (key = 'index.html'), 'arrayBuffer'));
  }
  if (!value) return new Response('not found', { status: 404, headers: SEC });
  const type = (metadata && metadata.t) || 'application/octet-stream';
  let etag = '"' + ((metadata && metadata.h) || value.byteLength) + '"';
  const edits = await getEdits(env);
  if (edits[key]) {
    value = new TextEncoder().encode(applyEdits(new TextDecoder().decode(value), edits[key])).buffer;
    etag = '"' + ((metadata && metadata.h) || '') + '-e' + fp(JSON.stringify(edits[key])) + '"';
  }
  // Any correction gives the offline copy a new name, so phones that keep stories offline fetch the corrected ones.
  if (/(^|\/)sw\.js$/.test(key) && Object.keys(edits).length) {
    const tag = fp(JSON.stringify(edits));
    value = new TextEncoder().encode(new TextDecoder().decode(value).replace(/const CACHE = '([^']+)'/, (m, c) => `const CACHE = '${c}-e${tag}'`)).buffer;
    etag = '"' + ((metadata && metadata.h) || '') + '-e' + tag + '"';
  }
  // classic.html: the app as it was before the mushaf came first; the new one still shows some of its places in a frame
  const classic = key === 'classic.html';
  if (/(^|\/)index\.html$/.test(key) || classic) {
    // The settings go into the page itself; "<" is escaped so no text in them can close the script. The first page reads
    // its sections from files of its own (front/): withEdits tells it which sections hold a correction, to read those whole.
    const pubSite = withEdits(publicSite(site), edits);
    const pub = JSON.stringify(pubSite), cfg = inScript(pubSite);
    const origin = new URL(req.url).origin, dir = key.replace(/[^/]*$/, '');
    // A correction to the first story also corrects its first lines kept in the page.
    const info = await getInfo(env, dir), firstKey = info && dir + 'stories/' + info.first + '.html';
    const boot = firstKey && edits[firstKey] ? bootOf(info, info.first, applyEdits((await env.APP.get('f:' + firstKey, 'text')) || '', edits[firstKey])) : null;
    const done = patchShell(value, b => {
      b = b.replace('var SITE_CFG=null;', () => 'var SITE_CFG=' + cfg + ';').replace(/(property="og:image" content=")(?:\.\.\/)?og\//, (m, a) => a + origin + '/og/');
      return boot && !b.includes('var BOOT=null;') ? b.replace(/var BOOT=[\s\S]*?;<\/script>/, () => 'var BOOT=' + inScript(boot) + ';</script>') : b;
    });
    // (a shell built before the page had its own block: the settings are swapped in the old way)
    value = done ? done.value : enc.encode(dec.decode(value).replace('var SITE_CFG=null;', () => 'var SITE_CFG=' + cfg + ';')).buffer;
    etag = '"' + ((metadata && metadata.h) || '') + '-' + fp(pub) + (boot ? '-b' + fp(boot.html) : '') + '"';
  }
  const fresh = classic || /(^|\/)(index\.html|sw\.js)$/.test(key) || key.endsWith('.webmanifest') || /^(en\/)?stories\//.test(key);
  // app.<version>.js / .css never change under their name: kept for a year (a new version has a new name).
  return respond(req, env, value, type, etag, /(^|\/)app\.[0-9a-f]+\.(js|css)$/.test(key) && !edits[key] ? 'immutable' : fresh, classic);
}

// framed: a page the app shows inside itself (never inside another site)
async function respond(req, env, value, type, etag, fresh, framed) {
  // Behind the reader password nothing may sit in a shared cache (a proxy or CDN would hand it to anyone).
  const cache = fresh === 'immutable' ? (env.APP_PASSWORD ? 'private' : 'public') + ', max-age=31536000, immutable'
    : env.APP_PASSWORD ? (fresh ? 'private, no-cache' : 'private, max-age=300') : fresh ? 'no-cache' : 'public, max-age=300';
  const head = { 'Content-Type': type, ETag: etag, 'Accept-Ranges': 'bytes', 'Cache-Control': cache, ...SEC };
  if (type.startsWith('text/html')) head['Content-Security-Policy'] = (await scriptPolicy(dec.decode(value))).replace("frame-ancestors 'none'", framed ? "frame-ancestors 'self'" : '$&');
  if (framed) head['X-Frame-Options'] = 'SAMEORIGIN';
  if (req.headers.get('If-None-Match') === etag) return new Response(null, { status: 304, headers: head });
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('Range') || '');
  if (range) {
    const size = value.byteLength;
    let a = range[1] === '' ? size - +range[2] : +range[1];
    let b = range[1] !== '' && range[2] !== '' ? +range[2] : size - 1;
    a = Math.max(0, a); b = Math.min(size - 1, b);
    if (a > b) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}`, ...SEC } });
    return new Response(value.slice(a, b + 1), { status: 206, headers: { ...head, 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': String(b - a + 1) } });
  }
  return new Response(req.method === 'HEAD' ? null : value, { headers: head });
}

// The page's own block near the top of the shell (worker/page.js) is rewritten as bytes: `make` gets the block's text
// and gives back the new one, and the megabyte after it goes out untouched. null: the shell has no block (an older build).
function patchShell(buf, make) {
  const u = new Uint8Array(buf), at = findBlock(u);
  if (!at) return null;
  const block = make(dec.decode(u.subarray(at.a, at.b))), head = enc.encode(block);
  const out = new Uint8Array(at.a + head.length + u.length - at.b);
  out.set(u.subarray(0, at.a)); out.set(head, at.a); out.set(u.subarray(at.b), at.a + head.length);
  return { value: out.buffer, block };
}

// An edition's story list (og.json, written by the build): titles for link previews, and the real slugs for the count.
// Read at most once a minute per Worker instance.
const infoCache = new WeakMap();
async function getInfo(env, dir) {
  let m = infoCache.get(env.APP); if (!m) infoCache.set(env.APP, m = new Map());
  const c = m.get(dir);
  if (c && Date.now() - c.at < 60000) return c.d;
  let d = null; try { d = await env.APP.get('f:' + dir + 'og.json', { type: 'json', cacheTtl: 60 }); } catch (e) {}
  d = d && d.stories ? d : null;
  m.set(dir, { d, at: Date.now() });
  return d;
}

// A story's own address (slug), or a section's (page, e.g. "kids"). An address the edition does not know, a surah
// hidden from the control panel, or a section that is closed goes to the app itself, which knows what to show for it.
async function ownPage(req, env, url, lang, slug, page) {
  let dir = lang ? lang + '/' : '';
  let info = await getInfo(env, dir);
  if (!info && dir) { dir = ''; lang = ''; info = await getInfo(env, ''); }
  const site = await getSite(env), eff = effective(site);
  const away = () => new Response(null, { status: 302, headers: { Location: '/' + dir + url.search + '#' + (slug || page), 'Cache-Control': 'no-store', ...SEC } });
  if (!info || (slug ? !info.stories[slug] || eff.slugs.includes(slug) : !(info.pages && info.pages[page]) || eff.sections[page])) return away();
  const sKey = slug && dir + 'stories/' + slug + '.html', shellKey = dir + 'index.html';
  const [shell, story, edits] = await Promise.all([env.APP.getWithMetadata('f:' + shellKey, 'arrayBuffer'), slug ? env.APP.get('f:' + sKey, 'text') : '', getEdits(env)]);
  if (!shell.value || story == null) return away();
  let value = shell.value;
  if (edits[shellKey]) value = enc.encode(applyEdits(dec.decode(value), edits[shellKey])).buffer;
  const opt = { origin: url.origin, lang, cfg: inScript(withEdits(publicSite(site), edits)) };
  const done = patchShell(value, () => slug ? storyBlock(info, slug, edits[sKey] ? applyEdits(story, edits[sKey]) : story, opt) : sectionBlock(info, page, opt));
  if (!done) return away();
  return respond(req, env, done.value, 'text/html; charset=utf-8', '"' + ((shell.metadata && shell.metadata.h) || '') + '-s' + fp(done.block) + '"', true);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    // Older copies of a language edition asked for "/en/api/...": that is the same server API.
    if (/^\/[a-z]{2}\/api\//.test(url.pathname)) url.pathname = url.pathname.slice(3);
    const p = url.pathname;
    if (env.APP_PASSWORD) {
      if (p === '/__login' && req.method === 'POST') {
        const f = await req.formData();
        if (!safeEq(asciiDigits(f.get('password')), asciiDigits(env.APP_PASSWORD))) { await new Promise(r => setTimeout(r, 700)); return loginPage(true); }
        return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': `${READER_COOKIE}=${await readerToken(env)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000`, ...SEC } });
      }
      const open = /^\/(fonts|icons)\//.test(p) || p === '/manifest.webmanifest';
      const editorCall = !(await editingOpen(env)) && (p === '/api/unlock' || (/^\/api\/notes\/[a-z0-9]+$/.test(p) && req.headers.has('Authorization')));
      if (!open && !editorCall && !safeEq(cookie(req, READER_COOKIE), await readerToken(env))) {
        if (p.startsWith('/api/')) { console.log(JSON.stringify({ api: p, blocked: 'reader-login' })); return json({ error: 'login' }, 401); }
        return (req.headers.get('Accept') || '').includes('text/html') || p === '/' ? loginPage(false) : new Response('login', { status: 401, headers: SEC });
      }
    }
    // وضع المعلم switched off (or not open yet) in the control panel: its accounts, kits and classes take nothing in either.
    if (/^\/api\/(t|c|kit)\//.test(p)) return effective(await getSite(env)).sections.teacher ? json({ error: 'off' }, 503) : classApi(req, env, url);
    if (p.startsWith('/api/g/')) return giftApi(req, env, url);
    if (p === '/api/count') return countApi(req, env, async lang => { const i = await getInfo(env, lang === 'ar' ? '' : lang + '/'); return i && i.stories; });
    if (p.startsWith('/api/')) return api(req, env, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('method', { status: 405 });
    // a story link typed with capitals, or carrying the full stop of the chat message it was pasted from: send it to its plain form
    // (served as it is, the app would open at /s/… where its own files don't load)
    let dp = p; try { dp = decodeURIComponent(p); } catch (e) {}
    const loose = /^\/(?:([a-z]{2})\/)?s\/([A-Za-z0-9-]{2,60})[^A-Za-z0-9-\/]*\/?$/.exec(dp);
    if (loose && !/^\/(?:[a-z]{2}\/)?s\/[a-z0-9-]{2,60}\/?$/.test(p)) return new Response(null, { status: 301, headers: { Location: `${loose[1] ? '/' + loose[1] : ''}/s/${loose[2].toLowerCase()}${url.search}`, ...SEC } });
    const sm = /^\/(?:([a-z]{2})\/)?(?:s\/([a-z0-9-]{2,60})|(kids))\/?$/.exec(p);
    if (sm) return ownPage(req, env, url, sm[1] || '', sm[2], sm[3]);
    return serveFile(req, env, decodeURIComponent(p));
  }
};
