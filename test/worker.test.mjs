// The app Worker's rules: the PIN is checked on the server, edits need a valid unexpired token, bad input is refused.
import test from 'node:test';
import assert from 'node:assert';
import worker from '../worker/index.js';
import { memoryKV } from './worker-server.mjs';

const PIN = '482915';
const env = (extra = {}) => ({ APP: memoryKV(), EDITOR_PIN: PIN, ...extra });
const call = (e, method, path, body, headers = {}) => worker.fetch(new Request('https://app.test' + path, {
  method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4', ...headers }, body: body ? JSON.stringify(body) : undefined }), e);
const unlock = async (e, pin = PIN) => call(e, 'POST', '/api/unlock', { pin });
const note = { slug: 'al-mutaffifin-1', quote: 'شفت الكتاب', prefix: 'في الانشقاق ', suffix: ' يوم', text: 'شرح', src: '' };

test('the right PIN gives a token that can save, delete and is checked each time', async () => {
  const e = env();
  const r = await unlock(e); assert.strictEqual(r.status, 200);
  const { token } = await r.json();
  const auth = { Authorization: 'Bearer ' + token };
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', note, auth)).status, 200);
  const doc = await (await call(e, 'GET', '/api/notes')).json();
  assert.strictEqual(doc.notes.length, 1);
  assert.strictEqual(doc.notes[0].quote, 'شفت الكتاب');
  assert.strictEqual((await call(e, 'DELETE', '/api/notes/abc123', null, auth)).status, 200);
  assert.strictEqual((await (await call(e, 'GET', '/api/notes')).json()).notes.length, 0);
});

test('no token, a forged token, an expired token or a token for another PIN are refused', async () => {
  const e = env();
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', note)).status, 401);
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', note, { Authorization: 'Bearer 99999999999999.deadbeef' })).status, 401);
  const other = env({ EDITOR_PIN: '111111' });
  const { token } = await (await unlock(other, '111111')).json();
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', note, { Authorization: 'Bearer ' + token })).status, 401);
  const realNow = Date.now;
  const { token: t2 } = await (await unlock(e)).json();
  Date.now = () => realNow() + 13 * 3600e3;
  try { assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', note, { Authorization: 'Bearer ' + t2 })).status, 401); }
  finally { Date.now = realNow; }
});

test('a wrong PIN is refused, and after 5 tries unlocking waits', async () => {
  const e = env();
  for (let i = 0; i < 5; i++) assert.strictEqual((await unlock(e, '000000')).status, 401);
  assert.strictEqual((await unlock(e)).status, 429, 'even the right PIN waits');
  assert.strictEqual((await unlock(env({ EDITOR_PIN: '' }), '')).status, 401, 'no PIN set means no editing');
});

test('bad notes are refused', async () => {
  const e = env();
  const auth = { Authorization: 'Bearer ' + (await (await unlock(e)).json()).token };
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', { ...note, slug: '../x' }, auth)).status, 400);
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', { ...note, text: '  ' }, auth)).status, 400);
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc123', { ...note, quote: '' }, auth)).status, 400);
  assert.strictEqual((await call(e, 'PUT', '/api/notes/ab', note, auth)).status, 400);
  const r = await call(e, 'PUT', '/api/notes/glossathim', { slug: 'al-mutaffifin-1', gid: 'athim', quote: 'أَثِيمٍ', text: 'معنى' }, auth);
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await r.json()).note.gid, 'athim');
});

test('with a reader password, the app and the API stay closed until login', async () => {
  const e = env({ APP_PASSWORD: 'pass' });
  assert.strictEqual((await call(e, 'GET', '/api/notes')).status, 401);
  assert.strictEqual((await worker.fetch(new Request('https://app.test/', { headers: { Accept: 'text/html' } }), e)).status, 401);
  const fd = new FormData(); fd.set('password', 'pass');
  const r = await worker.fetch(new Request('https://app.test/__login', { method: 'POST', body: fd }), e);
  assert.strictEqual(r.status, 303);
  const cookie = r.headers.get('Set-Cookie').split(';')[0];
  assert.strictEqual((await call(e, 'GET', '/api/notes', null, { Cookie: cookie })).status, 200);
  assert.strictEqual((await call(e, 'GET', '/api/notes', null, { Cookie: 'qa_reader=nope' })).status, 401);
});

test('a PIN or password typed with Arabic or Persian digits works the same', async () => {
  const e = env();
  assert.strictEqual((await unlock(e, '٤٨٢٩١٥')).status, 200);
  assert.strictEqual((await unlock(e, '۴۸۲۹۱۵')).status, 200);
  assert.strictEqual((await unlock(e, ' 482 915 ')).status, 200);
  assert.strictEqual((await unlock(e, '٤٨٢٩١٦')).status, 401);
  const p = env({ APP_PASSWORD: 'test-1234' });
  const fd = new FormData(); fd.set('password', 'test-١٢٣٤');
  assert.strictEqual((await worker.fetch(new Request('https://app.test/__login', { method: 'POST', body: fd }), p)).status, 303);
});

test('unlocking works without the reader cookie, and invisible marks a keyboard adds are ignored', async () => {
  const e = env({ APP_PASSWORD: 'test-1234' });
  assert.strictEqual((await unlock(e, '‏٤٨٢٩١٥‎')).status, 200);
  assert.strictEqual((await unlock(e, '4829')).status, 401);
  const { token } = await (await unlock(e)).json();
  const r = await call(e, 'PUT', '/api/notes/abc123', note, { Authorization: 'Bearer ' + token });
  assert.strictEqual(r.status, 200, 'a signed edit needs no reader cookie');
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc124', note)).status, 401, 'an unsigned edit is still refused');
  assert.strictEqual((await call(e, 'GET', '/api/notes')).status, 401, 'reading still needs the login');
});

test('with EDITING_OPEN=1 anyone past the reader password can edit without a PIN', async () => {
  const e = env({ EDITING_OPEN: '1', APP_PASSWORD: 'test-1234' });
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc125', note)).status, 401, 'still needs the reader login');
  const fd = new FormData(); fd.set('password', 'test-1234');
  const cookie = (await worker.fetch(new Request('https://app.test/__login', { method: 'POST', body: fd }), e)).headers.get('Set-Cookie').split(';')[0];
  const doc = await (await call(e, 'GET', '/api/notes', null, { Cookie: cookie })).json();
  assert.strictEqual(doc.open, true);
  assert.strictEqual((await call(e, 'PUT', '/api/notes/abc125', note, { Cookie: cookie })).status, 200);
  assert.strictEqual((await call(e, 'DELETE', '/api/notes/abc125', null, { Cookie: cookie })).status, 200);
  assert.strictEqual((await (await call(env(), 'GET', '/api/notes')).json()).open, undefined, 'locked by default');
});

// ---------- contact form ----------
const msgs = e => [...e.APP.map.keys()].filter(k => k.startsWith('msg:'));
const good = { kind: 'error', text: 'في قصة الضحى كلمة ناقصة', name: 'سارة', email: 'sara@example.com', page: 'ad-duha', lang: 'ar', ms: 9000 };

test('a contact message is kept in KV and cleaned', async () => {
  const e = env();
  const r = await call(e, 'POST', '/api/contact', { ...good, kind: 'nope', extra: 'x' });
  assert.strictEqual(r.status, 200);
  const keys = msgs(e); assert.strictEqual(keys.length, 1);
  const m = JSON.parse(e.APP.map.get(keys[0]).value);
  assert.strictEqual(m.kind, 'other'); assert.strictEqual(m.text, good.text); assert.strictEqual(m.email, good.email);
  assert.ok(!('extra' in m) && !('ip' in m) && m.at);
});

test('contact: bots (hidden field or too fast) get a quiet ok and nothing is kept; bad input is refused', async () => {
  const e = env();
  assert.strictEqual((await call(e, 'POST', '/api/contact', { ...good, website: 'http://spam' })).status, 200);
  assert.strictEqual((await call(e, 'POST', '/api/contact', { ...good, ms: 300 })).status, 200);
  assert.strictEqual(msgs(e).length, 0);
  assert.strictEqual((await call(e, 'POST', '/api/contact', { ...good, text: 'hi' })).status, 400);
  assert.strictEqual((await call(e, 'POST', '/api/contact', { ...good, email: 'not-an-email' })).status, 400);
  assert.strictEqual(msgs(e).length, 0);
});

test('contact: more than five messages an hour from one address wait', async () => {
  const e = env();
  for (let i = 0; i < 5; i++) assert.strictEqual((await call(e, 'POST', '/api/contact', good)).status, 200);
  assert.strictEqual((await call(e, 'POST', '/api/contact', good)).status, 429);
  assert.strictEqual(msgs(e).length, 5);
  assert.ok(![...e.APP.map.keys()].some(k => k.includes('1.2.3.4')));
});

// From the Codex review (2026-12-01): the English edition's own shell, its API calls, framing and caching rules.
const page = async (e, k, html) => e.APP.put('f:' + k, new TextEncoder().encode(html).buffer, { metadata: { t: 'text/html; charset=utf-8', h: k.length } });
test('"/en/" and English app addresses get the English shell, never the Arabic one', async () => {
  const e = env();
  await page(e, 'index.html', '<html lang="ar">AR</html>'); await page(e, 'en/index.html', '<html lang="en">EN</html>');
  assert.match(await (await call(e, 'GET', '/en/')).text(), /EN/);
  assert.match(await (await call(e, 'GET', '/en/some-route')).text(), /EN/);
  assert.match(await (await call(e, 'GET', '/')).text(), /AR/);
  assert.match(await (await call(e, 'GET', '/some-route')).text(), /AR/);
});
test('"/en/api/..." reaches the same server API and answers JSON', async () => {
  const r = await call(env(), 'GET', '/en/api/notes');
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.get('Content-Type'), /json/);
});
test('pages cannot be framed by other sites; nothing is shared-cached behind the reader password', async () => {
  const e = env(); await page(e, 'index.html', 'x'); await page(e, 'icons/a.png', 'x');
  const r = await call(e, 'GET', '/');
  assert.match(r.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
  assert.match((await call(e, 'GET', '/icons/a.png')).headers.get('Cache-Control'), /^public/);
  const locked = env({ APP_PASSWORD: 'pw' }); await page(locked, 'icons/a.png', 'x');
  assert.match((await call(locked, 'GET', '/icons/a.png')).headers.get('Cache-Control'), /^private/);
});
