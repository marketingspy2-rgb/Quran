// The admin Worker's control panel API (admin/worker.js): login needed, writes need the panel's header,
// settings are cleaned to what the app understands, two saves can't silently overwrite each other.
import test from 'node:test';
import assert from 'node:assert';
import admin from '../admin/worker.js';
import app from '../worker/index.js';
import { memoryKV } from './worker-server.mjs';

const CAT = { doors: [{ id: 'qisas', sections: ['prophets'] }, { id: 'yawm', sections: ['tadabbur'] }], sections: [{ id: 'prophets', t: 'قصص الأنبياء' }, { id: 'tadabbur', t: 'تدبّر' }],
  surahs: [{ num: 114, name: 'الناس', slugs: ['an-nas'] }, { num: 113, name: 'الفلق', slugs: ['al-falaq'] }, { num: 2, name: 'البقرة', slugs: ['al-baqarah-1', 'al-baqarah-2'] }] };
const PW = 'test-password-1';
async function setup() {
  const APP = memoryKV(), DATA = memoryKV();
  await APP.put('f:catalog.json', JSON.stringify(CAT));
  const env = { APP, DATA, ADMIN_PASSWORD: PW, DEPLOY_KEY: 'k'.repeat(20) };
  const form = new FormData(); form.set('password', PW);
  const r = await admin.fetch(new Request('https://a.test/login?next=/control', { method: 'POST', body: form }), env);
  assert.strictEqual(r.headers.get('Location'), '/control');
  const cookie = r.headers.get('Set-Cookie').split(';')[0];
  const call = (method, path, body, extra = {}) => admin.fetch(new Request('https://a.test' + path, { method, headers: { Cookie: cookie, 'X-Qisas-Control': '1', 'Content-Type': 'application/json', ...extra }, body: body ? JSON.stringify(body) : undefined }), env);
  return { env, call };
}

test('the API needs the login, and writes need the panel header', async () => {
  const { env, call } = await setup();
  assert.strictEqual((await admin.fetch(new Request('https://a.test/api/control'), env)).status, 401);
  assert.strictEqual((await admin.fetch(new Request('https://a.test/control'), env)).headers.get('Location'), '/login?next=/control');
  assert.strictEqual((await call('PUT', '/api/control', { base: 0, site: {} }, { 'X-Qisas-Control': '' })).status, 403);
  const g = await (await call('GET', '/api/control')).json();
  assert.strictEqual(g.catalog.sections.length, 2);
});

test('saving cleans the settings, keeps a log, and the app sees them', async () => {
  const { env, call } = await setup();
  const r = await call('PUT', '/api/control', { base: 0, what: 'جرّبنا', site: {
    sections: { prophets: { s: 'soon', d: '١٧ ديسمبر', at: '2027-01-01T17:00:00+03:00' }, tadabbur: { s: 'off' }, made_up: { s: 'off' }, x: { s: 'weird' } },
    doors: ['yawm', 'nope', 'qisas'], order: ['tadabbur'], surahs: { hidden: [2, 999, '113'], at: { 113: 'not a date' } },
    banner: { on: true, text: 'جديد', link: 'javascript:alert(1)', linkText: 'شوف' }, editOpen: 1, extra: 'dropped' }, admin: { approved: { 114: '2026-12-01', 500: 'x' } } });
  assert.strictEqual(r.status, 200);
  const { site, admin: ad } = await r.json();
  assert.deepStrictEqual(Object.keys(site.sections).sort(), ['prophets', 'tadabbur']);
  assert.strictEqual(site.sections.prophets.at, '2027-01-01T14:00:00.000Z');
  assert.deepStrictEqual(site.doors, ['yawm', 'qisas']);
  assert.deepStrictEqual(site.surahs.hidden, [113, 2]);
  assert.deepStrictEqual(site.surahs.slugs[2], ['al-baqarah-1', 'al-baqarah-2']);
  assert.deepStrictEqual(site.surahs.at, {});
  assert.strictEqual(site.banner.link, '');
  assert.strictEqual(site.editOpen, true);
  assert.strictEqual(site.extra, undefined);
  assert.deepStrictEqual(Object.keys(ad.approved), ['114']);
  assert.strictEqual(ad.log[0].what, 'جرّبنا');
  // the app Worker reads the same KV
  const pub = await (await app.fetch(new Request('https://app.test/api/site'), { APP: env.APP })).json();
  assert.deepStrictEqual(pub.surahs.hidden, [113, 2]);
  assert.strictEqual((await app.fetch(new Request('https://app.test/stories/al-baqarah-2.html'), { APP: env.APP })).status, 404);
});

test('an old copy of the settings can\'t overwrite a newer save, and hiding every surah is refused', async () => {
  const { call } = await setup();
  const first = await (await call('PUT', '/api/control', { base: 0, site: {} })).json();
  assert.strictEqual((await call('PUT', '/api/control', { base: 0, site: {} })).status, 409);
  assert.strictEqual((await call('PUT', '/api/control', { base: first.site.v, site: {} })).status, 200);
  const cur = await (await call('GET', '/api/control')).json();
  const r = await call('PUT', '/api/control', { base: cur.site.v, site: { surahs: { hidden: [114, 113, 2] } } });
  assert.strictEqual(r.status, 400);
});

test('messages from the contact page are listed newest first and can be removed', async () => {
  const { env, call } = await setup();
  const send = (text, ip) => app.fetch(new Request('https://app.test/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip }, body: JSON.stringify({ text }) }), { APP: env.APP });
  await send('الرسالة الأولى', '1.1.1.1'); await new Promise(r => setTimeout(r, 1100)); await send('الرسالة الثانية', '2.2.2.2');
  const { messages } = await (await call('GET', '/api/messages')).json();
  assert.deepStrictEqual(messages.map(m => m.text), ['الرسالة الثانية', 'الرسالة الأولى']);
  assert.strictEqual((await call('DELETE', '/api/messages/' + messages[0].id)).status, 200);
  assert.strictEqual((await (await call('GET', '/api/messages')).json()).messages.length, 1);
});

test('the control page is uploaded with the deploy key under its own name', async () => {
  const { env, call } = await setup();
  const html = '<!doctype html>' + 'x'.repeat(2000);
  const r = await admin.fetch(new Request('https://a.test/__deploy', { method: 'PUT', headers: { 'X-Deploy-Key': 'k'.repeat(20), 'X-Name': 'control.html' }, body: html }), env);
  assert.strictEqual(r.status, 200);
  assert.strictEqual(await (await call('GET', '/control')).text(), html);
  assert.strictEqual(await env.DATA.get('index.html'), null, 'the dashboard page is untouched');
});
