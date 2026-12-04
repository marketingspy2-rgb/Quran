// The anonymous count: what the page sends (src/count.js), what the Worker keeps (worker/count.js), and what the
// control panel reads back (admin/worker.js /api/stats). No cookie, no id: only «one more of this kind» per day.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from '../worker/index.js';
import admin, { stats } from '../admin/worker.js';
import { cleanEvents, countDay } from '../worker/count.js';
import { memoryKV, memoryD1 } from './worker-server.mjs';

const INFO = { site: 'قصص السور', storyOf: 'قصة سورة %s', first: 'an-nas', stories: { 'an-nas': { n: 114, t: 'الناس' }, 'ad-duha': { n: 93, t: 'الضحى' } }, pages: {} };
async function app({ db = true } = {}) {
  const e = { APP: memoryKV(), ...(db ? { DB: await memoryD1() } : {}) };
  await e.APP.put('f:og.json', JSON.stringify(INFO));
  await e.APP.put('f:en/og.json', JSON.stringify({ ...INFO, stories: { 'an-nas': { n: 114, t: 'An-Nas' } } }));
  return e;
}
const send = (e, body, headers = {}, method = 'POST') => worker.fetch(new Request('https://app.test/api/count', { method, headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1', ...headers }, body: method === 'POST' ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined }), e);
const rows = e => e.DB.raw.prepare('SELECT lang, ev, k, n FROM counts ORDER BY lang, ev, k').all().map(r => `${r.lang} ${r.ev} ${r.k} ${r.n}`);

test('only events the app really sends are kept, each once per request', () => {
  const known = k => ({ 'an-nas': 1 })[k];
  assert.deepStrictEqual(cleanEvents([['day', 'new:story'], ['day', 'new:story'], ['back', '7'], ['read', 'an-nas'], ['done', 'nope'], ['read', '../x'], ['day', 'new:evil'], ['share', 'link']], known),
    [['day', 'new:story'], ['back', '7'], ['read', 'an-nas'], ['share', 'link']]);
  assert.deepStrictEqual(cleanEvents([['made-up', '1'], 'text', null, ['install', 'app'], ['pwa', '1'], ['ret7', '1']], known), [['install', 'app'], ['pwa', '1'], ['ret7', '1']]);
  assert.strictEqual(cleanEvents([...Array.from({ length: 8 }, () => ['made-up', '1']), ['install', 'app']], known).length, 0, 'only the first eight of a request are looked at');
  assert.deepStrictEqual(cleanEvents('nope', known), []);
  assert.deepStrictEqual(cleanEvents([['read', 'any-slug']], null), [['read', 'any-slug']], 'without the story list a well-formed slug is taken');
});

test('a count adds one to the day\'s total, in the edition it came from', async () => {
  const e = await app();
  for (let i = 0; i < 3; i++) assert.strictEqual((await send(e, { l: 'ar', e: [['day', 'new:story'], ['read', 'an-nas']] })).status, 204);
  await send(e, { l: 'en', e: [['day', 'back:app'], ['back', '7'], ['ret7', '1'], ['done', 'an-nas'], ['done', 'ad-duha']] });
  await send(e, { l: 'zz', e: [['share', 'gift']] });
  assert.deepStrictEqual(rows(e), ['ar day new:story 3', 'ar read an-nas 3', 'ar share gift 1', 'en back 7 1', 'en day back:app 1', 'en done an-nas 1', 'en ret7 1 1'],
    'a story the edition does not have is not counted; an unknown language counts as Arabic');
  assert.strictEqual(e.DB.raw.prepare('SELECT DISTINCT day FROM counts').all()[0].day, countDay());
});

test('the day is Riyadh\'s day', () => {
  assert.strictEqual(countDay(Date.parse('2026-12-04T20:59:00Z')), '2026-12-04');
  assert.strictEqual(countDay(Date.parse('2026-12-04T21:00:00Z')), '2026-12-05');
});

test('bots, link previews and browsers that ask not to be tracked are not counted', async () => {
  const e = await app(), body = { l: 'ar', e: [['day', 'new:app']] };
  for (const h of [{ 'User-Agent': 'WhatsApp/2.23.20' }, { 'User-Agent': 'facebookexternalhit/1.1' }, { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' }, { 'User-Agent': 'Mozilla/5.0 HeadlessChrome/120' }, { 'User-Agent': 'curl/8.0' }, { DNT: '1' }, { 'Sec-GPC': '1' }]) {
    assert.strictEqual((await send(e, body, h)).status, 204);
  }
  assert.deepStrictEqual(rows(e), []);
});

test('a count never gets in a reader\'s way: bad input, no database or a missing table all answer quietly', async () => {
  const e = await app();
  assert.strictEqual((await send(e, null, {}, 'GET')).status, 405);
  for (const body of ['not json', '[]', '"x"', JSON.stringify({ l: 'ar' }), JSON.stringify({ l: 'ar', e: [['read', 'x'.repeat(2000)]] }), JSON.stringify({ l: 'ar', e: [['day', 'new:app']], pad: 'x'.repeat(1300) })]) {
    const r = await send(e, body);
    assert.strictEqual(r.status, 204);
    assert.strictEqual(r.headers.get('Cache-Control'), 'no-store');
  }
  assert.deepStrictEqual(rows(e), []);
  assert.strictEqual((await send(await app({ db: false }), { l: 'ar', e: [['day', 'new:app']] })).status, 204);
  // the table is made the first time something is counted
  const fresh = await app(); fresh.DB.raw.exec('DROP TABLE counts');
  await send(fresh, { l: 'ar', e: [['day', 'new:app']] });
  assert.deepStrictEqual(rows(fresh), ['ar day new:app 1']);
});

// ---------- the page's side ----------
function page({ lang = 'ar', nav = {}, store = {}, status = 204 } = {}) {
  const sent = [], timers = [], data = new Map(Object.entries(store));
  const ctx = vm.createContext({
    document: { documentElement: { lang } }, navigator: { webdriver: false, ...nav }, window: {}, location: { protocol: 'https:' },
    localStorage: { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k, v) => data.set(k, String(v)), removeItem: k => data.delete(k) },
    matchMedia: () => ({ matches: false }), addEventListener: () => {}, clearTimeout: () => {}, setTimeout: fn => timers.push(fn),
    fetch: (url, o) => { sent.push({ url, ...JSON.parse(o.body) }); return Promise.resolve({ status: typeof status === 'function' ? status() : status }); },
  });
  vm.runInContext(fs.readFileSync(new URL('../src/count.js', import.meta.url), 'utf8'), ctx);
  const at = iso => vm.runInContext(`Date.now = () => ${Date.parse(iso)}`, ctx);
  const run = async code => { vm.runInContext(code, ctx); await new Promise(r => setImmediate(r)); };
  return { sent, timers, data, at, run, saved: () => JSON.parse(data.get('qisas-count') || 'null') };
}

test('a first visit says «new» once; the next day it says «back», and a return within a week is said once', async () => {
  const p = page();
  p.at('2026-12-10T09:00:00Z');
  await p.run(`COUNT.open('story', false)`);
  assert.deepStrictEqual(p.sent.pop(), { url: '/api/count', l: 'ar', e: [['day', 'new:story']] });
  assert.deepStrictEqual(p.saved(), { f: '2026-12-10', l: '2026-12-10' });
  await p.run(`COUNT.open('app', false)`);
  assert.strictEqual(p.sent.length, 0, 'the same day again sends nothing');
  p.at('2026-12-11T09:00:00Z');
  await p.run(`COUNT.open('app', false)`);
  assert.deepStrictEqual(p.sent.pop().e, [['day', 'back:app'], ['back', '1'], ['ret7', '1']]);
  p.at('2026-12-15T09:00:00Z');
  await p.run(`COUNT.open('app', false)`);
  assert.deepStrictEqual(p.sent.pop().e, [['day', 'back:app'], ['back', '7']], 'the week\'s return is not said twice');
  p.at('2027-02-01T09:00:00Z');
  await p.run(`COUNT.open('kids', false)`);
  assert.deepStrictEqual(p.sent.pop().e, [['day', 'back:kids'], ['back', 'more']]);
  assert.deepStrictEqual(Object.keys(p.saved()).sort(), ['f', 'l', 'r'], 'three small facts, and nothing that names the device');
});

test('a reader from before the count is never taken for a new visitor', async () => {
  const p = page();
  p.at('2026-12-10T09:00:00Z');
  await p.run(`COUNT.open('app', true, '2026-12-08')`);
  assert.deepStrictEqual(p.sent.pop().e, [['day', 'back:app'], ['back', '7']]);
  const q = page();
  q.at('2026-12-10T09:00:00Z');
  await q.run(`COUNT.open('app', true)`);
  assert.deepStrictEqual(q.sent.pop().e, [['day', 'back:app'], ['back', 'more']]);
});

test('a visit with no connection is tried again; the home-screen app says so', async () => {
  let status = 500;
  const p = page({ status: () => status, nav: { standalone: true } });
  p.at('2026-12-10T09:00:00Z');
  await p.run(`COUNT.open('app', false)`);
  assert.deepStrictEqual(p.sent.pop().e, [['day', 'new:app'], ['pwa', '1']]);
  assert.strictEqual(p.saved(), null, 'the day is marked only once the server has it');
  status = 204;
  await p.run(`COUNT.open('app', false)`);
  assert.deepStrictEqual(p.sent.pop().e, [['day', 'new:app'], ['pwa', '1']]);
  assert.strictEqual(p.saved().l, '2026-12-10');
});

test('nothing is sent for a browser that asks not to be tracked, an automated browser, or a device taken out with #nocount', async () => {
  for (const nav of [{ doNotTrack: '1' }, { globalPrivacyControl: true }, { webdriver: true }]) {
    const p = page({ nav });
    await p.run(`COUNT.open('app', false); COUNT.ev('read', 'an-nas')`);
    assert.strictEqual(p.sent.length + p.timers.length, 0);
  }
  const p = page();
  await p.run(`COUNT.mute(true); COUNT.open('app', false); COUNT.ev('done', 'an-nas')`);
  assert.strictEqual(p.sent.length + p.timers.length, 0);
  assert.strictEqual(p.data.get('qisas-nocount'), '1');
  await p.run(`COUNT.mute(false); COUNT.open('app', false)`);
  assert.strictEqual(p.sent.length, 1, '#count puts the device back');
});

test('things that happen close together go in one request', async () => {
  const p = page({ lang: 'en' });
  await p.run(`COUNT.ev('read', 'an-nas'); COUNT.ev('done', 'an-nas'); COUNT.ev('share', 'link')`);
  assert.strictEqual(p.timers.length, 1);
  assert.strictEqual(p.sent.length, 0);
  p.timers[0]();
  assert.deepStrictEqual(p.sent, [{ url: '/api/count', l: 'en', e: [['read', 'an-nas'], ['done', 'an-nas'], ['share', 'link']] }]);
});

// ---------- the control panel's side ----------
test('the control panel reads the totals back: day by day, and by story, with the stories\' names', async () => {
  const e = await app();
  await send(e, { l: 'ar', e: [['day', 'new:story'], ['read', 'an-nas'], ['read', 'ad-duha'], ['done', 'an-nas'], ['share', 'link']] });
  await send(e, { l: 'en', e: [['day', 'back:app'], ['read', 'an-nas']] });
  e.DB.raw.prepare('INSERT INTO counts (day, lang, ev, k, n) VALUES (?, ?, ?, ?, ?)').run('2020-01-01', 'ar', 'day', 'new:app', 99);
  const s = await stats({ APP: e.APP, DB: e.DB }, '7');
  assert.strictEqual(s.ok, true);
  assert.strictEqual(s.days, 7);
  assert.strictEqual(s.to, countDay());
  const key = r => `${r.lang} ${r.ev} ${r.k} ${r.n}`;
  assert.deepStrictEqual(s.daily.map(key).sort(), ['ar day new:story 1', 'ar done  1', 'ar read  2', 'ar share link 1', 'en day back:app 1', 'en read  1'], 'reads and finishes are added up per day; old days stay out');
  assert.deepStrictEqual(s.stories.map(key).sort(), ['ar done an-nas 1', 'ar read ad-duha 1', 'ar read an-nas 1', 'en read an-nas 1']);
  assert.deepStrictEqual(s.titles, { 'an-nas': 'الناس', 'ad-duha': 'الضحى' });
  assert.strictEqual((await stats({ APP: e.APP, DB: e.DB }, '9999')).days, 400);
  assert.strictEqual((await stats({ APP: e.APP, DB: e.DB }, 'x')).days, 30);
});

test('the panel says plainly when the count is not connected, and shows nothing yet before the first count', async () => {
  const e = await app({ db: false });
  assert.deepStrictEqual({ ok: (await stats(e, '30')).ok, why: (await stats(e, '30')).why }, { ok: false, why: 'no-db' });
  const fresh = await app(); fresh.DB.raw.exec('DROP TABLE counts');
  const s = await stats(fresh, '30');
  assert.deepStrictEqual({ ok: s.ok, daily: s.daily, stories: s.stories }, { ok: true, daily: [], stories: [] });
});

test('the numbers are behind the panel\'s login', async () => {
  const e = { ...(await app()), DATA: memoryKV(), ADMIN_PASSWORD: 'test-password-1', DEPLOY_KEY: 'k'.repeat(20) };
  assert.strictEqual((await admin.fetch(new Request('https://a.test/api/stats?days=7'), e)).status, 401);
  const form = new FormData(); form.set('password', 'test-password-1');
  const login = await admin.fetch(new Request('https://a.test/login?next=/control', { method: 'POST', body: form }), e);
  const r = await admin.fetch(new Request('https://a.test/api/stats?days=7', { headers: { Cookie: login.headers.get('Set-Cookie').split(';')[0] } }), e);
  assert.strictEqual(r.status, 200);
  assert.strictEqual((await r.json()).ok, true);
});
