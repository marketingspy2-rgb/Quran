// Teacher accounts, kits and the virtual class (worker/class.js) against a node:sqlite stand-in for D1.
import test from 'node:test';
import assert from 'node:assert';
import worker from '../worker/index.js';
import { memoryKV, memoryD1 } from './worker-server.mjs';

let ip = 0;
const env = async () => ({ APP: memoryKV(), DB: await memoryD1(), EDITOR_PIN: '482915' });
const call = async (e, method, path, body, token, from) => {
  const r = await worker.fetch(new Request('https://app.test' + path, { method,
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': from || '9.9.9.' + (ip++ % 250), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined }), e);
  return { status: r.status, ...(await r.json()) };
};
const signup = (e, email = 'teacher@school.test', password = 'long enough pw') => call(e, 'POST', '/api/t/signup', { email, name: 'أ. سارة', password });

test('without a database the class routes say so and the rest of the app still works', async () => {
  const e = { APP: memoryKV() };
  assert.strictEqual((await call(e, 'POST', '/api/t/login', { email: 'a@b.cc', password: 'x' })).status, 503);
  assert.strictEqual((await call(e, 'GET', '/api/notes')).status, 200);
});

test('sign up, log in, wrong password, and the recovery code resets the password once', async () => {
  const e = await env();
  const a = await signup(e);
  assert.strictEqual(a.status, 200); assert.match(a.recovery, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.strictEqual((await signup(e)).status, 409, 'same email twice');
  assert.strictEqual((await signup(e, 'x@y.zz', 'short')).status, 400);
  assert.strictEqual((await call(e, 'GET', '/api/t/me', null, a.token)).teacher.email, 'teacher@school.test');
  assert.strictEqual((await call(e, 'POST', '/api/t/login', { email: 'Teacher@School.test', password: 'wrong one!!' })).status, 401);
  const l = await call(e, 'POST', '/api/t/login', { email: 'Teacher@School.test', password: 'long enough pw' });
  assert.strictEqual(l.status, 200);
  // nothing secret is stored in the clear
  const row = e.DB.raw.prepare('SELECT * FROM teachers').get();
  assert.ok(!JSON.stringify(row).includes('long enough pw') && !JSON.stringify(row).includes(a.recovery.replace(/-/g, '')));
  const r = await call(e, 'POST', '/api/t/recover', { email: 'teacher@school.test', recovery: a.recovery.toLowerCase().replace(/-/g, ' '), password: 'a brand new pw' });
  assert.strictEqual(r.status, 200); assert.notStrictEqual(r.recovery, a.recovery);
  assert.strictEqual((await call(e, 'GET', '/api/t/me', null, l.token)).status, 401, 'old sessions end');
  assert.strictEqual((await call(e, 'POST', '/api/t/recover', { email: 'teacher@school.test', recovery: a.recovery, password: 'again again' })).status, 401, 'a used code is spent');
  assert.strictEqual((await call(e, 'POST', '/api/t/login', { email: 'teacher@school.test', password: 'a brand new pw' })).status, 200);
  await call(e, 'POST', '/api/t/logout', null, r.token);
  assert.strictEqual((await call(e, 'GET', '/api/t/me', null, r.token)).status, 401);
});

test('repeated wrong passwords from one address are slowed down', async () => {
  const e = await env(); await signup(e);
  let last;
  for (let i = 0; i < 10; i++) last = await call(e, 'POST', '/api/t/login', { email: 'teacher@school.test', password: 'nope nope' }, null, '5.5.5.5');
  assert.strictEqual(last.status, 429);
});

test('kits keep reviewed cards locked: they can be hidden or moved, only the teacher\'s own cards hold text', async () => {
  const e = await env(); const { token } = await signup(e);
  const k = await call(e, 'POST', '/api/t/kits', { s: 105, title: 'الفيل للصف الرابع', hidden: ['events', 'nope'], order: ['story', 'hook', 'o1'], own: [{ id: 'o1', t: 'نشاط', body: 'ارسموا' }], story: { text: ['changed!'] } }, token);
  assert.strictEqual(k.status, 200);
  assert.deepStrictEqual(k.kit.hidden, ['events']);
  assert.deepStrictEqual(k.kit.order.slice(0, 3), ['story', 'hook', 'o1']);
  assert.strictEqual(k.kit.order.length, 9, 'every reviewed card is still there');
  assert.strictEqual(k.kit.story, undefined, 'no way to send reviewed text');
  assert.strictEqual((await call(e, 'POST', '/api/t/kits', { s: 200 }, token)).status, 400);
  const other = await signup(e, 'other@school.test');
  assert.strictEqual((await call(e, 'GET', '/api/t/kits/' + k.kit.id, null, other.token)).status, 404, 'another teacher cannot see it');
  assert.strictEqual((await call(e, 'DELETE', '/api/t/kits/' + k.kit.id, null, other.token)).status, 404);
  const sh = await call(e, 'POST', `/api/t/kits/${k.kit.id}/share`, null, token);
  const pub = await call(e, 'GET', '/api/kit/' + sh.share);
  assert.strictEqual(pub.kit.title, 'الفيل للصف الرابع'); assert.strictEqual(pub.by, 'أ. سارة');
  const copy = await call(e, 'POST', '/api/t/kits', pub.kit, other.token);
  assert.strictEqual(copy.status, 200);
  await call(e, 'DELETE', `/api/t/kits/${k.kit.id}/share`, null, token);
  assert.strictEqual((await call(e, 'GET', '/api/kit/' + sh.share)).status, 404, 'unshared link stops working');
  assert.strictEqual((await call(e, 'GET', '/api/t/kits', null, other.token)).kits.length, 1);
});

test('a class: students join with code and nickname, write only while open, see only their own notebook', async () => {
  const e = await env(); const { token } = await signup(e);
  const c = (await call(e, 'POST', '/api/t/classes', { name: 'رابع ب', s: 105 }, token)).class;
  assert.match(c.code, /^\d{6}$/);
  const arabic = c.code.replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const a = await call(e, 'POST', '/api/c/join', { code: arabic, nick: 'نورة' });
  const b = await call(e, 'POST', '/api/c/join', { code: c.code, nick: 'ريم' });
  assert.strictEqual(a.status, 200); assert.strictEqual(a.class.s, 105);
  assert.strictEqual((await call(e, 'POST', '/api/c/join', { code: '000000', nick: 'x' })).status, 404);
  await call(e, 'PATCH', '/api/t/classes/' + c.id, { step: 3, ask: 'وش أكثر شي لفتك؟' }, token);
  const st = await call(e, 'GET', '/api/c/state', null, a.token);
  assert.strictEqual(st.class.step, 3); assert.strictEqual(st.class.ask, 'وش أكثر شي لفتك؟');
  assert.strictEqual((await call(e, 'POST', '/api/c/entry', { ref: 'step3', text: 'الطير الأبابيل' }, a.token)).status, 200);
  await call(e, 'POST', '/api/c/entry', { ref: 'step3', text: 'فكرة ريم' }, b.token);
  assert.deepStrictEqual((await call(e, 'GET', '/api/c/state', null, a.token)).entries.map(x => x.text), ['الطير الأبابيل']);
  const view = await call(e, 'GET', '/api/t/classes/' + c.id, null, token);
  assert.strictEqual(view.students.length, 2); assert.strictEqual(view.entries.length, 2);
  const other = await signup(e, 'other@school.test');
  assert.strictEqual((await call(e, 'GET', '/api/t/classes/' + c.id, null, other.token)).status, 404);
  assert.strictEqual((await call(e, 'GET', '/api/t/classes/' + c.id, null, a.token)).status, 401, 'a student token is not a teacher token');
  await call(e, 'PATCH', '/api/t/classes/' + c.id, { open: false }, token);
  assert.strictEqual((await call(e, 'POST', '/api/c/entry', { text: 'late' }, a.token)).status, 403);
  assert.strictEqual((await call(e, 'POST', '/api/c/join', { code: c.code, nick: 'late' })).status, 404, 'a closed class takes no one new');
  assert.strictEqual((await call(e, 'GET', '/api/t/classes', null, token)).classes[0].code, null);
  await call(e, 'DELETE', '/api/t/classes/' + c.id, null, token);
  assert.strictEqual((await call(e, 'GET', '/api/c/state', null, a.token)).status, 401, 'deleting the class removes its students');
  assert.strictEqual(e.DB.raw.prepare('SELECT COUNT(*) AS n FROM entries').get().n, 0);
});
