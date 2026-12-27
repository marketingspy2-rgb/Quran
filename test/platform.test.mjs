// Platform settings from the control panel: the Worker puts them into the page, hides closed stories' files,
// opens scheduled ones by itself; build makes the panel's catalog from the app's own lists.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import worker from '../worker/index.js';
import { memoryKV, memoryD1 } from './worker-server.mjs';
import { catalog } from '../scripts/build.mjs';

const kv = () => {
  const k = memoryKV();
  k.map.set('f:index.html', { value: new TextEncoder().encode('<head><script>var SITE_CFG=null;</script></head>').buffer, metadata: { t: 'text/html', h: 'abc' } });
  k.map.set('f:en/index.html', { value: new TextEncoder().encode('<script>var SITE_CFG=null;</script>').buffer, metadata: { t: 'text/html', h: 'abd' } });
  k.map.set('f:stories/an-nas.html', { value: new TextEncoder().encode('<p>x</p>').buffer, metadata: { t: 'text/html', h: '1' } });
  return k;
};
const call = (env, method, path, body, ip = '1.2.3.4') => worker.fetch(new Request('https://app.test' + path, {
  method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip, Accept: 'text/html' }, body: body ? JSON.stringify(body) : undefined }), env);

test('with no settings the page says SITE_CFG with empty settings', async () => {
  const env = { APP: kv() };
  const html = await (await call(env, 'GET', '/')).text();
  assert.match(html, /var SITE_CFG=\{"v":0,"sections":\{\}/);
});

test('settings reach both editions, escaped, and only the public part', async () => {
  const env = { APP: kv() };
  await env.APP.put('site', JSON.stringify({ v: 7, sections: { tadabbur: { s: 'off' } }, banner: { on: true, text: '</script><b>' }, surahs: { hidden: [114, 113], slugs: { 114: ['an-nas'], 113: ['al-falaq'] }, at: { 113: '2020-01-01T00:00:00Z' } }, secret: 'no' }));
  for (const p of ['/', '/en/index.html', '/library']) {
    const r = await call(env, 'GET', p);
    const html = await r.text();
    assert.match(html, /"tadabbur":\{"s":"off"\}/, p);
    assert.ok(!html.includes('</script><b>'), 'no way to close the script');
    assert.ok(!html.includes('secret') && !html.includes('slugs'), 'panel-only fields stay out');
    assert.match(r.headers.get('ETag'), /-[a-z0-9]+"$/);
  }
  assert.strictEqual((await call(env, 'GET', '/stories/an-nas.html')).status, 404, 'a hidden surah is not served');
  const site = await (await call(env, 'GET', '/api/site')).json();
  assert.deepStrictEqual(site.surahs.hidden, [114], 'a surah whose opening time passed is out');
});

test('a scheduled section opens by itself once its time passes', async () => {
  const env = { APP: kv() };
  const soon = new Date(Date.now() + 3600e3).toISOString(), past = new Date(Date.now() - 1000).toISOString();
  await env.APP.put('site', JSON.stringify({ sections: { tadabbur: { s: 'soon', d: 'الخميس', at: soon }, prophets: { s: 'off', at: past } } }));
  const site = await (await call(env, 'GET', '/api/site')).json();
  assert.deepStrictEqual(site.sections, { tadabbur: { s: 'soon', d: 'الخميس' } });
});

test('the control panel can open editing without the Worker variable', async () => {
  const env = { APP: kv(), EDITOR_PIN: '123456' };
  assert.strictEqual((await call(env, 'PUT', '/api/notes/abc123', { slug: 'an-nas', quote: 'x', text: 'y' })).status, 401);
  await env.APP.put('site', JSON.stringify({ editOpen: true }));
  // the Worker re-reads settings every few seconds; a new KV handle (same data) stands for a later instance
  const later = { APP: { ...env.APP }, EDITOR_PIN: '123456' };
  assert.strictEqual((await call(later, 'PUT', '/api/notes/abc123', { slug: 'an-nas', quote: 'x', text: 'y' })).status, 200);
});

test('with وضع المعلم switched off, its accounts, kits and classes take nothing in', async () => {
  const env = { APP: kv(), DB: await memoryD1() };
  await env.APP.put('site', JSON.stringify({ sections: { teacher: { s: 'off' } } }));
  const signup = { email: 'a@b.test', password: 'long enough pw' };
  for (const [m, p, b] of [['POST', '/api/t/signup', signup], ['POST', '/api/c/join', { code: '123456', nick: 'x' }], ['GET', '/api/kit/abc']]) {
    const r = await call(env, m, p, b);
    assert.strictEqual(r.status, 503, p);
    assert.deepStrictEqual(await r.json(), { error: 'off' }, p);
  }
  assert.strictEqual((await env.DB.prepare('SELECT COUNT(*) AS n FROM teachers').first()).n, 0, 'no account was made');
  // shown again, it works again (a new KV handle with the same data stands for a later Worker instance)
  await env.APP.put('site', JSON.stringify({ sections: {} }));
  assert.strictEqual((await call({ APP: { ...env.APP }, DB: env.DB }, 'POST', '/api/t/signup', signup)).status, 200);
});

test('the catalog comes from the app lists: every section in a door, every surah with its slugs', () => {
  const app = fs.readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
  const extra = [{ id: 'asma', t: 'الأسماء', s: '' }, { id: 'newone', t: 'جديد', s: '' }, { id: 'tafsir-x', t: 'علم', s: '', ulum: 1 }];
  const c = catalog(app, extra, [{ num: 114, name: 'الناس', juz: 30, slug: 'an-nas' }, { num: 2, name: 'البقرة', juz: 3, slug: 'al-baqarah-1' }, { num: 2, name: 'البقرة', juz: 3, slug: 'al-baqarah-2' }]);
  const inDoors = c.doors.flatMap(d => d.sections);
  for (const s of c.sections) assert.ok(inDoors.includes(s.id), s.id + ' sits in a door');
  assert.ok(c.doors.find(d => d.id === 'ulum').sections.includes('newone'), 'a new section lands in موضوعات وعلوم');
  assert.ok(!c.sections.some(s => s.id === 'tafsir-x'), 'the sciences live under علوم القرآن');
  assert.deepStrictEqual(c.surahs.map(s => s.num), [2, 114]);
  assert.deepStrictEqual(c.surahs[0].slugs, ['al-baqarah-1', 'al-baqarah-2']);
});
