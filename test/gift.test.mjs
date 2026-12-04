// «أهدِ قصة»: the gift link counts (worker/gift.js) against a node:sqlite stand-in for D1.
import test from 'node:test';
import assert from 'node:assert';
import worker from '../worker/index.js';
import { memoryKV, memoryD1 } from './worker-server.mjs';

const call = async (e, method, path, body) => {
  const r = await worker.fetch(new Request('https://app.test' + path, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }), e);
  return { status: r.status, ...(await r.json()) };
};

test('gift link: opens counted once per visitor, finishes counted, giver sees only numbers', async () => {
  const e = { APP: memoryKV(), DB: await memoryD1() };
  const g = 'giftaaaa1111';
  for (const v of ['visitor00001', 'visitor00002', 'visitor00003']) assert.strictEqual((await call(e, 'POST', '/api/g/open', { g, slug: '093-ad-duha', v })).status, 200);
  await call(e, 'POST', '/api/g/open', { g, slug: '093-ad-duha', v: 'visitor00001' });
  await call(e, 'POST', '/api/g/done', { g, slug: '093-ad-duha', v: 'visitor00001' });
  await call(e, 'POST', '/api/g/done', { g, slug: '105-al-fil', v: 'visitor00002' });
  const r = await call(e, 'GET', '/api/g/' + g);
  assert.strictEqual(r.opens, 3); assert.strictEqual(r.dones, 2);
  assert.deepStrictEqual(r.stories.find(x => x.slug === '093-ad-duha'), { slug: '093-ad-duha', opens: 3, dones: 1 });
  assert.strictEqual((await call(e, 'GET', '/api/g/someoneelse1')).opens, 0);
  assert.strictEqual((await call(e, 'POST', '/api/g/open', { g, slug: 'x', v: g })).status, 400, 'the giver does not count');
  assert.strictEqual((await call(e, 'POST', '/api/g/open', { g: 'bad id!', slug: 'x', v: 'visitor00001' })).status, 400);
});

test('gift link without a database answers 503 and nothing else breaks', async () => {
  assert.strictEqual((await call({ APP: memoryKV() }, 'GET', '/api/g/giftaaaa1111')).status, 503);
});
