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

test('every save keeps the settings from before it, and any of them can be brought back (and that undone too)', async () => {
  const { call } = await setup();
  const a = await (await call('PUT', '/api/control', { base: 0, what: 'أخفيت الأنبياء', site: { sections: { prophets: { s: 'off' } } }, admin: { note: 'ملاحظة ١' } })).json();
  const b = await (await call('PUT', '/api/control', { base: a.site.v, what: 'أخفيت الناس', site: { sections: { prophets: { s: 'off' } }, surahs: { hidden: [114] } }, admin: { note: 'ملاحظة ٢' } })).json();
  const { list } = await (await call('GET', '/api/history')).json();
  assert.deepStrictEqual(list.map(e => e.what), ['أخفيت الناس', 'أخفيت الأنبياء']);
  assert.deepStrictEqual(list[0].sum, { off: 1, soon: 0, hidden: 0, banner: false });
  // an old base is refused, like a save
  assert.strictEqual((await call('POST', '/api/restore', { base: a.site.v, id: list[0].id })).status, 409);
  assert.strictEqual((await call('POST', '/api/restore', { base: b.site.v, id: 'nope' })).status, 404);
  assert.strictEqual((await call('POST', '/api/restore', { base: b.site.v, id: list[0].id }, { 'X-Qisas-Control': '' })).status, 403);
  // back to before «أخفيت الناس»: الناس shows again, the note is the old one, the log says so
  const r = await (await call('POST', '/api/restore', { base: b.site.v, id: list[0].id })).json();
  assert.deepStrictEqual(r.site.surahs.hidden, []);
  assert.strictEqual(r.site.sections.prophets.s, 'off');
  assert.strictEqual(r.admin.note, 'ملاحظة ١');
  assert.match(r.admin.log[0].what, /أخفيت الناس/);
  // the state before the restore is kept too, so the restore itself can be undone
  const h2 = (await (await call('GET', '/api/history')).json()).list;
  assert.strictEqual(h2.length, 3);
  assert.deepStrictEqual(h2[0].sum.hidden, 1);
  const back = await (await call('POST', '/api/restore', { base: r.site.v, id: h2[0].id })).json();
  assert.deepStrictEqual(back.site.surahs.hidden, [114]);
});

test('only the last 30 backups are kept', async () => {
  const { call } = await setup();
  let v = 0;
  for (let i = 0; i < 33; i++) v = (await (await call('PUT', '/api/control', { base: v, what: 'حفظة ' + i, site: {} })).json()).site.v;
  const { list } = await (await call('GET', '/api/history')).json();
  assert.strictEqual(list.length, 30);
  assert.strictEqual(list[0].what, 'حفظة 32');
});

test('with «اللي ما اعتُمد يبقى مخفي» on, only approved sections and surahs reach visitors', async () => {
  const { env, call } = await setup();
  // nothing approved yet: turning it on would hide every surah, so it's refused
  let r = await call('PUT', '/api/control', { base: 0, site: {}, admin: { gate: true } });
  assert.strictEqual(r.status, 400);
  assert.strictEqual((await r.json()).error, 'gate-none');
  r = await call('PUT', '/api/control', { base: 0, what: 'شغّلنا البوابة', site: {
    sections: { tadabbur: { s: 'off', at: '2027-01-01T17:00:00+03:00' } }, surahs: { hidden: [], at: {} } },
    admin: { gate: true, approved: { 114: '2026-12-04' }, approvedSec: { prophets: '2026-12-04', fake: 'x' } } });
  assert.strictEqual(r.status, 200);
  const { site, admin: ad } = await r.json();
  assert.strictEqual(ad.gate, true);
  assert.deepStrictEqual(Object.keys(ad.approvedSec), ['prophets']);
  assert.strictEqual(site.sections.prophets, undefined);            // approved: shown
  assert.deepStrictEqual(site.sections.tadabbur, { s: 'off' });     // not approved: stays off, its date is dropped
  assert.deepStrictEqual(site.surahs.hidden, [113, 2]);             // not approved: hidden
  assert.deepStrictEqual(site.surahs.slugs[2], ['al-baqarah-1', 'al-baqarah-2']);
  const pub = await (await app.fetch(new Request('https://app.test/api/site'), { APP: env.APP })).json();
  assert.deepStrictEqual(pub.surahs.hidden, [113, 2]);
  assert.strictEqual(pub.gate, undefined); // the approvals stay in the admin's own key
  // an unapproved section asked to show only gets «قريبًا»; approving a surah lets it out
  r = await call('PUT', '/api/control', { base: site.v, site: { sections: {}, surahs: { hidden: [] } },
    admin: { gate: true, approved: { 114: 'a', 2: 'b' }, approvedSec: { prophets: 'a' } } });
  const s2 = (await r.json()).site;
  assert.deepStrictEqual(s2.sections.tadabbur, { s: 'soon' });
  assert.deepStrictEqual(s2.surahs.hidden, [113]);
  // turning it off leaves things as they are asked
  r = await call('PUT', '/api/control', { base: s2.v, site: { sections: {}, surahs: { hidden: [] } }, admin: { gate: false, approved: { 114: 'a' } } });
  const s3 = (await r.json()).site;
  assert.deepStrictEqual(s3.sections, {});
  assert.deepStrictEqual(s3.surahs.hidden, []);
  // a backup taken while it was on brings the rule back with it
  const h = await (await call('GET', '/api/history')).json();
  const before = h.list.find(e => e.what === 'تعديل الإعدادات');
  r = await call('POST', '/api/restore', { id: before.id, base: s3.v });
  const rr = await r.json();
  assert.strictEqual(rr.admin.gate, true);
  assert.deepStrictEqual(rr.site.surahs.hidden, [113]);
});

test('text corrections: kept apart from the file, served corrected, never inside a verse, and can be undone', async () => {
  const { env, call } = await setup();
  const story = '<p>قال <strong>النبي</strong> كلمة حلوه.</p>\n<p><span class="v">قُلْ هُوَ اللَّهُ أَحَدٌ</span> وهذي كلمة حلوه ثانية.</p>';
  await env.APP.put('f:stories/al-ikhlas.html', story, { metadata: { t: 'text/html; charset=utf-8', h: 'h1' } });
  await env.APP.put('f:extra/names.json', JSON.stringify({ items: [{ t: 'شرح فيه غلطه', v: ['قُلْ هُوَ اللَّهُ أَحَدٌ'] }] }), { metadata: { t: 'application/json', h: 'h2' } });
  await env.APP.put('f:quran/112.json', '{"v":["x y"]}', { metadata: { t: 'application/json' } });
  await env.APP.put('f:sw.js', "const CACHE = 'qisas-abc';", { metadata: { t: 'text/javascript', h: 'h3' } });
  const files = await (await call('GET', '/api/text/files')).json();
  assert.deepStrictEqual(files.files, ['extra/names.json', 'stories/al-ikhlas.html']); // never the mushaf or the shells
  // the second «كلمة حلوه» (n = 1)
  let r = await call('POST', '/api/text/edits', { path: 'stories/al-ikhlas.html', from: 'كلمة حلوه', to: 'كلمة حلوة', n: 1, was: 'كلمة حلوه ثانية', now: 'كلمة حلوة ثانية' });
  assert.strictEqual(r.status, 200);
  const e1 = (await r.json()).edit;
  // inside the verse, into markup, a fully vowelled verse, outside the editable files: all refused
  assert.strictEqual((await (await call('POST', '/api/text/edits', { path: 'stories/al-ikhlas.html', from: 'هُوَ اللَّهُ', to: 'هو الله' })).json()).error, 'verse');
  assert.strictEqual((await (await call('POST', '/api/text/edits', { path: 'stories/al-ikhlas.html', from: 'قال', to: 'قال <b>x</b>' })).json()).error, 'markup');
  assert.strictEqual((await call('POST', '/api/text/edits', { path: 'quran/112.json', from: 'x', to: 'z' })).status, 400);
  assert.strictEqual((await (await call('POST', '/api/text/edits', { path: 'extra/names.json', from: 'أَحَدٌ', to: 'احد' })).json()).error, 'verse');
  assert.strictEqual((await (await call('POST', '/api/text/edits', { path: 'extra/names.json', from: 'غلطه', to: 'غلطة\\' })).json()).error, 'json-broken');
  assert.strictEqual((await call('POST', '/api/text/edits', { path: 'stories/al-ikhlas.html', from: 'مو موجود', to: 'x' })).status, 409);
  r = await call('POST', '/api/text/edits', { path: 'extra/names.json', from: 'فيه غلطه', to: 'فيه \\"غلطة\\"' });
  assert.strictEqual(r.status, 200);
  // the app serves the corrected text; the file in KV is untouched
  const get = p => app.fetch(new Request('https://app.test/' + p), { APP: env.APP });
  const html = await (await get('stories/al-ikhlas.html')).text();
  assert.ok(html.includes('كلمة حلوه.') && html.includes('كلمة حلوة ثانية'));
  assert.strictEqual(JSON.parse(await (await get('extra/names.json')).text()).items[0].t, 'شرح فيه "غلطة"');
  assert.strictEqual(await env.APP.get('f:stories/al-ikhlas.html'), story);
  // offline copies get a new name, so phones fetch the corrected files
  const sw = await (await get('sw.js')).text();
  assert.match(sw, /const CACHE = 'qisas-abc-e[a-z0-9]+'/);
  // the deploy key can read them (for scripts/pull-panel-edits.mjs)
  const pulled = await (await admin.fetch(new Request('https://a.test/__edits', { headers: { 'X-Deploy-Key': 'k'.repeat(20) } }), env)).json();
  assert.deepStrictEqual(Object.keys(pulled.files).sort(), ['extra/names.json', 'stories/al-ikhlas.html']);
  // undo
  assert.strictEqual((await call('DELETE', '/api/text/edits/' + e1.id)).status, 200);
  await new Promise(res => setTimeout(res, 5100)); // the app keeps the corrections for 5 seconds
  assert.ok(!(await (await get('stories/al-ikhlas.html')).text()).includes('حلوة'));
  assert.strictEqual(admin.applyEdits('a b a', [{ from: 'a', to: 'c', n: 1 }]), 'a b c');
});

test('panel corrections are copied into the repo content when found once', async () => {
  const { pull, plainOf } = await import('../scripts/pull-panel-edits.mjs');
  const fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-'));
  fs.mkdirSync(path.join(d, 'stories')); fs.mkdirSync(path.join(d, 'extra'));
  fs.writeFileSync(path.join(d, 'stories', '112.md'), 'قال النبي كلمة حلوه.\n\nكلمة حلوه ثانية. تكرار وتكرار.');
  fs.writeFileSync(path.join(d, 'extra', 'names.json'), JSON.stringify({ t: 'شرح فيه غلطه' }));
  const { out, text } = pull({
    'stories/al-ikhlas.html': [{ from: 'كلمة حلوه ثانية', to: 'كلمة حلوة ثانية' }, { from: 'تكرار', to: 'مرة' }, { from: 'ما هو هنا', to: 'x' }],
    'extra/names.json': [{ from: 'فيه غلطه', to: 'فيه \\"غلطة\\"' }] }, { ar: d });
  assert.deepStrictEqual(out.map(x => x.status), ['applied', 'ambiguous', 'missing', 'applied']);
  assert.ok(text.get(path.join(d, 'stories', '112.md')).includes('كلمة حلوه.\n\nكلمة حلوة ثانية.'));
  assert.strictEqual(JSON.parse(text.get(path.join(d, 'extra', 'names.json'))).t, 'شرح فيه "غلطة"');
  assert.strictEqual(plainOf('a &amp; b', false), 'a & b');
});
