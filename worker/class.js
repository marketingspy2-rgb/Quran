// وضع المعلم، الجزء اللي يحتاج سيرفر: حسابات المعلمين، والحقائب، والفصل الافتراضي، ودفاتر الطلاب.
// Storage: Cloudflare D1 bound as DB (schema in worker/schema.sql). Without DB every route answers 503,
// so the rest of the app keeps working before the database exists.
//
// Teachers: email + password (PBKDF2-SHA256, 100k rounds, per-user salt) and a one-time recovery code shown
// once at sign-up (no email service). Sessions: random token, only its SHA-256 is stored, 30 days.
// Students: no account. They join a class with its 6-digit code and a nickname and get a token for that
// class only. Teachers see what their students write; students see only their own notebook.
// Kits: a teacher's arrangement of a ready lesson. Reviewed lesson cards are referenced by id and can be
// hidden or reordered, never edited; the teacher's own cards are stored as text and marked «من المعلم».

import { tries, addTry } from './store.js';

const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
const rand = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const now = () => Date.now();
const DAY = 864e5;
const SESSION_DAYS = 30, STUDENT_DAYS = 120;
const ROUNDS = 100000;
// Lesson card ids a kit may reference (the sections of a ready lesson).
const CARDS = ['hook', 'story', 'words', 'latifa', 'discuss', 'events', 'close', 'qs'];

const s = (v, max) => typeof v === 'string' ? v.trim().slice(0, max) : '';
// Arabic and Persian digits count as 0-9, as everywhere else in the app.
const digits = v => String(v || '').replace(/[٠-٩۰-۹]/g, d => String((d.charCodeAt(0) & 0xF) % 10)).replace(/\D/g, '');
const emailOk = e => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(e);

async function pbkdf2(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: ROUNDS }, key, 256));
}
function same(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
// Recovery code: 12 letters/digits in three groups, easy to copy by hand (no 0/O/1/I).
function recoveryCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(12));
  const c = [...b].map(x => A[x % A.length]).join('');
  return c.slice(0, 4) + '-' + c.slice(4, 8) + '-' + c.slice(8);
}
const normRecovery = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// A few failures in a row from one address lock that action for 15 minutes (counted like the PIN limit: worker/store.js).
async function limited(env, req, what, fail) {
  if (!env.APP && !env.DB) return false;
  const k = 'rl:' + what + ':' + (req.headers.get('CF-Connecting-IP') || 'local');
  const n = fail ? await addTry(env, k, 900) - 1 : await tries(env, k);
  return n >= (what === 'join' ? 20 : 8);
}

const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results || [];
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();

async function newSession(db, tid) {
  const token = rand(24);
  await run(db, 'INSERT INTO sessions (h, teacher, exp) VALUES (?, ?, ?)', await sha(token), tid, now() + SESSION_DAYS * DAY);
  return token;
}
const bearer = req => (req.headers.get('Authorization') || '').replace(/^Bearer\s+/, '');
async function teacherOf(req, db) {
  const t = bearer(req); if (!/^[a-f0-9]{48}$/.test(t)) return null;
  const r = await one(db, 'SELECT t.id, t.email, t.name FROM sessions s JOIN teachers t ON t.id = s.teacher WHERE s.h = ? AND s.exp > ?', await sha(t), now());
  return r || null;
}
async function studentOf(req, db) {
  const t = bearer(req); if (!/^[a-f0-9]{48}$/.test(t)) return null;
  return (await one(db, 'SELECT st.id, st.nick, st.class, c.name AS cname, c.s, c.step, c.open, c.ask FROM students st JOIN classes c ON c.id = st.class WHERE st.h = ? AND st.exp > ?', await sha(t), now())) || null;
}

async function body(req) { try { return await req.json(); } catch (e) { return {}; } }

function cleanKit(b) {
  const sNo = +b.s;
  if (!(sNo >= 1 && sNo <= 114)) return null;
  const own = (Array.isArray(b.own) ? b.own : []).slice(0, 20).map(c => ({ id: /^o[a-z0-9]{1,12}$/.test(c && c.id) ? c.id : 'o' + rand(4), t: s(c && c.t, 120), body: s(c && c.body, 2000), m: Number.isInteger(c && c.m) && c.m >= 1 && c.m <= 60 ? c.m : 5 })).filter(c => c.t || c.body);
  const ids = new Set([...CARDS, ...own.map(c => c.id)]);
  const order = [...new Set((Array.isArray(b.order) ? b.order : []).filter(x => ids.has(x)))];
  for (const id of ids) if (!order.includes(id)) order.push(id);
  const hidden = [...new Set((Array.isArray(b.hidden) ? b.hidden : []).filter(x => CARDS.includes(x)))];
  return { s: sNo, title: s(b.title, 80), order, hidden, own };
}
const kitOut = r => ({ id: r.id, ...JSON.parse(r.data), share: r.share || null, at: r.at });

// A 6-digit class code that no open class uses.
async function classCode(db) {
  for (let i = 0; i < 20; i++) {
    const c = String(crypto.getRandomValues(new Uint32Array(1))[0] % 900000 + 100000);
    if (!(await one(db, 'SELECT id FROM classes WHERE code = ? AND open = 1', c))) return c;
  }
  throw new Error('no free code');
}

export async function classApi(req, env, url) {
  const db = env.DB;
  if (!db) return json({ error: 'no-db' }, 503);
  const p = url.pathname, m = req.method;

  // ---- teacher accounts
  if (p === '/api/t/signup' && m === 'POST') {
    if (await limited(env, req, 'signup', false)) return json({ error: 'wait' }, 429);
    const b = await body(req);
    const email = s(b.email, 254).toLowerCase(), name = s(b.name, 60), pw = String(b.password || '');
    if (!emailOk(email)) return json({ error: 'email' }, 400);
    if (pw.length < 8 || pw.length > 200) return json({ error: 'password' }, 400);
    if (await one(db, 'SELECT id FROM teachers WHERE email = ?', email)) { await limited(env, req, 'signup', true); return json({ error: 'taken' }, 409); }
    const id = 't' + rand(8), salt = rand(16), rec = recoveryCode();
    await run(db, 'INSERT INTO teachers (id, email, name, salt, pw, rec, at) VALUES (?, ?, ?, ?, ?, ?, ?)', id, email, name, salt, await pbkdf2(pw, salt), await pbkdf2(normRecovery(rec), salt), now());
    return json({ token: await newSession(db, id), recovery: rec, teacher: { id, email, name } });
  }
  if (p === '/api/t/login' && m === 'POST') {
    if (await limited(env, req, 'login', false)) return json({ error: 'wait' }, 429);
    const b = await body(req), email = s(b.email, 254).toLowerCase();
    const t = await one(db, 'SELECT id, email, name, salt, pw FROM teachers WHERE email = ?', email);
    const ok = t && same(await pbkdf2(String(b.password || ''), t.salt), t.pw);
    if (!ok) { await limited(env, req, 'login', true); await new Promise(r => setTimeout(r, 400)); return json({ error: 'login' }, 401); }
    return json({ token: await newSession(db, t.id), teacher: { id: t.id, email: t.email, name: t.name } });
  }
  if (p === '/api/t/recover' && m === 'POST') {
    if (await limited(env, req, 'login', false)) return json({ error: 'wait' }, 429);
    const b = await body(req), email = s(b.email, 254).toLowerCase(), pw = String(b.password || '');
    const t = await one(db, 'SELECT id, email, name, salt, rec FROM teachers WHERE email = ?', email);
    const ok = t && same(await pbkdf2(normRecovery(b.recovery), t.salt), t.rec);
    if (!ok) { await limited(env, req, 'login', true); await new Promise(r => setTimeout(r, 400)); return json({ error: 'recover' }, 401); }
    if (pw.length < 8 || pw.length > 200) return json({ error: 'password' }, 400);
    // A used recovery code is spent: a new one replaces it, and every old session ends.
    const salt = rand(16), rec = recoveryCode();
    await run(db, 'UPDATE teachers SET salt = ?, pw = ?, rec = ? WHERE id = ?', salt, await pbkdf2(pw, salt), await pbkdf2(normRecovery(rec), salt), t.id);
    await run(db, 'DELETE FROM sessions WHERE teacher = ?', t.id);
    return json({ token: await newSession(db, t.id), recovery: rec, teacher: { id: t.id, email: t.email, name: t.name } });
  }

  // ---- shared kits: anyone with the link can read one (to copy it, or to teach from it)
  let k = p.match(/^\/api\/kit\/([a-z0-9]{8})$/);
  if (k && m === 'GET') {
    const r = await one(db, 'SELECT k.data, t.name FROM kits k JOIN teachers t ON t.id = k.teacher WHERE k.share = ?', k[1]);
    return r ? json({ kit: JSON.parse(r.data), by: r.name || '' }) : json({ error: 'not found' }, 404);
  }

  // ---- students: join with the class code and a nickname, then write in their notebook
  if (p === '/api/c/join' && m === 'POST') {
    if (await limited(env, req, 'join', false)) return json({ error: 'wait' }, 429);
    const b = await body(req), code = digits(b.code), nick = s(b.nick, 24);
    if (!nick) return json({ error: 'nick' }, 400);
    const c = await one(db, 'SELECT id, name, s FROM classes WHERE code = ? AND open = 1', code);
    if (!c) { await limited(env, req, 'join', true); return json({ error: 'code' }, 404); }
    const n = await one(db, 'SELECT COUNT(*) AS n FROM students WHERE class = ?', c.id);
    if (n.n >= 200) return json({ error: 'full' }, 400);
    const token = rand(24), id = 'u' + rand(8);
    await run(db, 'INSERT INTO students (id, class, nick, h, exp, at) VALUES (?, ?, ?, ?, ?, ?)', id, c.id, nick, await sha(token), now() + STUDENT_DAYS * DAY, now());
    return json({ token, student: { id, nick }, class: { name: c.name, s: c.s } });
  }
  if (p.startsWith('/api/c/')) {
    const st = await studentOf(req, db);
    if (!st) return json({ error: 'login' }, 401);
    if (p === '/api/c/state' && m === 'GET') {
      const mine = await all(db, 'SELECT id, ref, text, at FROM entries WHERE student = ? ORDER BY at', st.id);
      return json({ student: { id: st.id, nick: st.nick }, class: { name: st.cname, s: st.s, step: st.step, open: !!st.open, ask: st.ask || '' }, entries: mine });
    }
    if (p === '/api/c/entry' && m === 'POST') {
      if (!st.open) return json({ error: 'closed' }, 403);
      const b = await body(req), text = s(b.text, 1500), ref = s(b.ref, 40);
      if (!text) return json({ error: 'empty' }, 400);
      const n = await one(db, 'SELECT COUNT(*) AS n FROM entries WHERE student = ?', st.id);
      if (n.n >= 300) return json({ error: 'full' }, 400);
      const id = 'e' + rand(8);
      await run(db, 'INSERT INTO entries (id, class, student, ref, text, at) VALUES (?, ?, ?, ?, ?, ?)', id, st.class, st.id, ref, text, now());
      return json({ ok: true, entry: { id, ref, text } });
    }
    return json({ error: 'not found' }, 404);
  }

  // ---- everything below needs a signed-in teacher
  if (!p.startsWith('/api/t/')) return json({ error: 'not found' }, 404);
  const me = await teacherOf(req, db);
  if (!me) return json({ error: 'login' }, 401);

  if (p === '/api/t/me' && m === 'GET') return json({ teacher: me });
  if (p === '/api/t/logout' && m === 'POST') { await run(db, 'DELETE FROM sessions WHERE h = ?', await sha(bearer(req))); return json({ ok: true }); }

  if (p === '/api/t/kits' && m === 'GET') return json({ kits: (await all(db, 'SELECT id, data, share, at FROM kits WHERE teacher = ? ORDER BY at DESC', me.id)).map(kitOut) });
  if (p === '/api/t/kits' && m === 'POST') {
    const kit = cleanKit(await body(req)); if (!kit) return json({ error: 'invalid' }, 400);
    const n = await one(db, 'SELECT COUNT(*) AS n FROM kits WHERE teacher = ?', me.id);
    if (n.n >= 200) return json({ error: 'full' }, 400);
    const id = 'k' + rand(8);
    await run(db, 'INSERT INTO kits (id, teacher, data, at) VALUES (?, ?, ?, ?)', id, me.id, JSON.stringify(kit), now());
    return json({ kit: { id, ...kit, share: null } });
  }
  k = p.match(/^\/api\/t\/kits\/(k[a-f0-9]{16})(\/share)?$/);
  if (k) {
    const row = await one(db, 'SELECT id, data, share, at FROM kits WHERE id = ? AND teacher = ?', k[1], me.id);
    if (!row) return json({ error: 'not found' }, 404);
    if (k[2] && m === 'POST') {
      const code = row.share || rand(4);
      await run(db, 'UPDATE kits SET share = ? WHERE id = ?', code, row.id);
      return json({ share: code });
    }
    if (k[2] && m === 'DELETE') { await run(db, 'UPDATE kits SET share = NULL WHERE id = ?', row.id); return json({ ok: true }); }
    if (m === 'PUT') {
      const kit = cleanKit(await body(req)); if (!kit) return json({ error: 'invalid' }, 400);
      await run(db, 'UPDATE kits SET data = ?, at = ? WHERE id = ?', JSON.stringify(kit), now(), row.id);
      return json({ kit: { id: row.id, ...kit, share: row.share || null } });
    }
    if (m === 'DELETE') { await run(db, 'DELETE FROM kits WHERE id = ?', row.id); return json({ ok: true }); }
    if (m === 'GET') return json({ kit: kitOut(row) });
  }

  if (p === '/api/t/classes' && m === 'GET') {
    const rows = await all(db, 'SELECT c.id, c.name, c.code, c.s, c.step, c.open, c.ask, c.at, (SELECT COUNT(*) FROM students st WHERE st.class = c.id) AS n FROM classes c WHERE c.teacher = ? ORDER BY c.at DESC', me.id);
    return json({ classes: rows.map(r => ({ ...r, open: !!r.open, code: r.open ? r.code : null })) });
  }
  if (p === '/api/t/classes' && m === 'POST') {
    const b = await body(req), name = s(b.name, 60) || 'فصل', sNo = +b.s;
    if (!(sNo >= 1 && sNo <= 114)) return json({ error: 'invalid' }, 400);
    const n = await one(db, 'SELECT COUNT(*) AS n FROM classes WHERE teacher = ?', me.id);
    if (n.n >= 100) return json({ error: 'full' }, 400);
    const id = 'c' + rand(8), code = await classCode(db);
    await run(db, 'INSERT INTO classes (id, teacher, name, code, s, step, open, ask, at) VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?)', id, me.id, name, code, sNo, '', now());
    return json({ class: { id, name, code, s: sNo, step: 0, open: true, ask: '', n: 0 } });
  }
  k = p.match(/^\/api\/t\/classes\/(c[a-f0-9]{16})$/);
  if (k) {
    const c = await one(db, 'SELECT id, name, code, s, step, open, ask, at FROM classes WHERE id = ? AND teacher = ?', k[1], me.id);
    if (!c) return json({ error: 'not found' }, 404);
    if (m === 'GET') {
      const students = await all(db, 'SELECT id, nick, at FROM students WHERE class = ? ORDER BY at', c.id);
      const entries = await all(db, 'SELECT id, student, ref, text, at FROM entries WHERE class = ? ORDER BY at', c.id);
      return json({ class: { ...c, open: !!c.open, code: c.open ? c.code : null }, students, entries });
    }
    if (m === 'PATCH') {
      const b = await body(req);
      const step = Number.isInteger(b.step) && b.step >= 0 && b.step < 50 ? b.step : c.step;
      const ask = typeof b.ask === 'string' ? s(b.ask, 400) : c.ask;
      const open = typeof b.open === 'boolean' ? (b.open ? 1 : 0) : c.open;
      // Reopening a closed class needs a code no other open class holds.
      const code = open && !c.open ? await classCode(db) : c.code;
      await run(db, 'UPDATE classes SET step = ?, ask = ?, open = ?, code = ? WHERE id = ?', step, ask, open, code, c.id);
      return json({ class: { ...c, step, ask, open: !!open, code: open ? code : null } });
    }
    if (m === 'DELETE') {
      await run(db, 'DELETE FROM entries WHERE class = ?', c.id);
      await run(db, 'DELETE FROM students WHERE class = ?', c.id);
      await run(db, 'DELETE FROM classes WHERE id = ?', c.id);
      return json({ ok: true });
    }
  }
  return json({ error: 'not found' }, 404);
}
