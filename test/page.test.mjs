// A story's own address (/s/<slug>) and a section's (/kids): the few hundred bytes of the page that change with the
// address (worker/page.js), and the Worker serving them (worker/index.js).
import test from 'node:test';
import assert from 'node:assert';
import worker from '../worker/index.js';
import { memoryKV } from './worker-server.mjs';
import { PAGE_OPEN, PAGE_CLOSE, openingOf, previewLine, bootOf, pageBlock, storyBlock, sectionBlock, findBlock, inScript } from '../worker/page.js';

const STORY = `<p class="cond">وللي جاي من قصة الفلق: هذي أختها.</p>
<p>هذي آخر سورة في القرآن. ست آيات قصيرة.</p>
<p>وقبل لا نبدأ، جرّب تعدّ كلمة «الناس» فيها.</p>
<h2 id="h1">الصوت اللي في داخلك</h2>
<p>بعد العنوان.</p>
<h2 id="h2">ثاني</h2>
<h2 id="h3">ثالث</h2>
<details class="sources"><summary>المصادر</summary><p>تفسير السعدي.</p></details>`;
const INFO = { site: 'قصص السور', storyOf: 'قصة سورة %s', first: 'an-nas', art: 'covers/', covers: [114],
  stories: { 'an-nas': { n: 114, t: 'الناس', h: 'الناس', s: 'قصة عن الصوت اللي يتكلم في داخلك' }, 'al-falaq': { n: 113, t: 'الفلق', h: 'الفلق', s: 'قصة عن الصبح.' }, 'an-naml-p377': { n: 27, t: 'النمل: صفحة ٣٧٧', h: 'صفحة ٣٧٧', s: 'من الآية ١ إلى الآية ١٣', pg: 1 } },
  pages: { kids: { t: 'ركن الصغار', d: 'حكايات السور للأطفال.', img: 'kids' } } };

test('the opening of a story: its first plain paragraphs, without the one written for readers coming from the story before', () => {
  const o = openingOf(STORY);
  assert.ok(!o.html.includes('cond'), 'the conditional paragraph is left out');
  assert.strictEqual(o.html.split('\n').length, 2, 'it stops at the first heading');
  assert.ok(o.text.startsWith('هذي آخر سورة في القرآن.'));
  assert.ok(!o.text.includes('<'));
  assert.strictEqual(o.heads, 3);
  assert.strictEqual(openingOf('<h2>عنوان</h2>\n<p>نص</p>').html, '', 'a story that opens on a heading has no opening lines');
  assert.strictEqual(openingOf('<p>أ</p>\n<p>ب</p>\n<p>ج</p>', 480, 2).html.split('\n').length, 2, 'never more paragraphs than asked for');
});

test('the preview line: the tagline, then how the story begins, cut at a sentence', () => {
  const line = previewLine('قصة عن الصوت اللي يتكلم في داخلك', 'هذي آخر سورة في القرآن. ست آيات قصيرة. ' + 'كلام طويل '.repeat(40));
  assert.ok(line.startsWith('قصة عن الصوت اللي يتكلم في داخلك. هذي آخر سورة في القرآن.'), 'a full stop is added after a tagline that has none');
  assert.ok(line.length <= 150);
  assert.match(line, /[.…]$/);
  assert.strictEqual(previewLine('سطر.', ''), 'سطر.');
  assert.strictEqual(previewLine('', 'كلمة ثانية'), 'كلمة ثانية');
});

test('what the page shows before the script arrives: cover, title, first lines', () => {
  const b = bootOf(INFO, 'an-nas', STORY);
  assert.deepStrictEqual({ slug: b.slug, first: b.first, num: b.num, h: b.h, img: b.img, toc: b.toc }, { slug: 'an-nas', first: 'an-nas', num: 114, h: 'الناس', img: 'covers/114.webp', toc: 3 });
  assert.ok(b.html.startsWith('<p>هذي آخر سورة'));
  assert.strictEqual(bootOf(INFO, 'al-falaq', '<p>نص</p>').img, '', 'a story without a painted cover gets no picture to preload');
  assert.strictEqual(bootOf(INFO, 'an-naml-p377', '<p>نص</p>').pg, 1);
  assert.strictEqual(bootOf(INFO, 'nope', STORY), null);
});

test('a story\'s block: its own title, description, picture and address, and nothing that can break out of the page', () => {
  const html = storyBlock(INFO, 'an-nas', STORY, { origin: 'https://app.test', cfg: inScript({ banner: { text: '</script><b>' } }) });
  assert.ok(html.startsWith(PAGE_OPEN) && html.endsWith(PAGE_CLOSE));
  assert.match(html, /<base href="\/">/);
  assert.match(html, /<title>الناس · قصص السور<\/title>/);
  assert.match(html, /property="og:title" content="قصة سورة الناس"/);
  assert.match(html, /property="og:type" content="article"/);
  assert.match(html, /property="og:image" content="https:\/\/app\.test\/og\/114\.jpg"/);
  assert.match(html, /property="og:url" content="https:\/\/app\.test\/s\/an-nas"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /name="description" content="قصة عن الصوت اللي يتكلم في داخلك\. هذي آخر سورة في القرآن\./);
  assert.match(html, /<link rel="preload" as="image" href="covers\/114\.webp"/);
  assert.strictEqual(html.split('</script>').length, 2, 'one script, closed once: no text inside it can close it early');
  const en = storyBlock({ ...INFO, site: 'Surah Stories', storyOf: 'The story of Surah %s' }, 'an-nas', STORY, { origin: 'https://app.test', lang: 'en' });
  assert.match(en, /<base href="\/en\/">/);
  assert.match(en, /og:url" content="https:\/\/app\.test\/en\/s\/an-nas"/);
  assert.match(en, /og:image" content="https:\/\/app\.test\/og\/114\.jpg"/, 'pictures are shared by every edition');
  // quotes in a title or line cannot leave their attribute
  const odd = pageBlock({ title: 'a "b" <c>', desc: 'x"y', site: 's' });
  assert.match(odd, /<title>a &quot;b&quot; &lt;c&gt;<\/title>/);
  assert.match(odd, /content="x&quot;y"/);
});

test('a section\'s block (ركن الصغار): its title, line and picture', () => {
  const html = sectionBlock(INFO, 'kids', { origin: 'https://app.test' });
  assert.match(html, /<title>ركن الصغار · قصص السور<\/title>/);
  assert.match(html, /og:image" content="https:\/\/app\.test\/og\/kids\.jpg"/);
  assert.match(html, /og:url" content="https:\/\/app\.test\/kids"/);
  assert.match(html, /var BOOT=null;/);
});

test('the block is found as bytes near the top of the shell, and only there', () => {
  const u = t => new TextEncoder().encode(t);
  const shell = '<head>' + PAGE_OPEN + '<title>x</title>' + PAGE_CLOSE + '</head>' + 'ي'.repeat(1000);
  const at = findBlock(u(shell));
  assert.strictEqual(new TextDecoder().decode(u(shell).subarray(at.a, at.b)), PAGE_OPEN + '<title>x</title>' + PAGE_CLOSE);
  assert.strictEqual(findBlock(u('<head><title>x</title></head>')), null, 'an older shell has no block');
  assert.strictEqual(findBlock(u('x'.repeat(70000) + PAGE_OPEN + PAGE_CLOSE)), null, 'a marker deep in the page (in a story\'s text) is not the block');
  assert.strictEqual(findBlock(u(PAGE_OPEN + 'never closed')), null);
});

// ---------- the Worker ----------
const put = (e, k, text, type = 'text/html; charset=utf-8') => e.APP.put('f:' + k, new TextEncoder().encode(text).buffer, { metadata: { t: type, h: 'h' + k.length } });
const SHELL = lang => `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">\n${pageBlock({ title: 'قصص السور', desc: 'وصف', site: 'قصص السور', image: (lang === 'en' ? '../' : '') + 'og/app.jpg', boot: bootOf(INFO, 'an-nas', STORY) })}\n<style>body{}</style></head><body>APP-${lang}</body></html>`;
async function app(site) {
  const e = { APP: memoryKV() };
  await put(e, 'index.html', SHELL('ar')); await put(e, 'en/index.html', SHELL('en'));
  await put(e, 'og.json', JSON.stringify(INFO), 'application/json');
  await put(e, 'en/og.json', JSON.stringify({ ...INFO, site: 'Surah Stories', storyOf: 'The story of Surah %s', art: '../covers/', stories: { 'an-nas': { n: 114, t: 'An-Nas', h: 'An-Nas', s: 'A story about the voice inside you.' } }, pages: { kids: { t: 'Kids’ Corner', d: 'Stories for children.', img: 'kids' } } }), 'application/json');
  await put(e, 'stories/an-nas.html', STORY); await put(e, 'stories/al-falaq.html', '<p>قصة الفلق.</p>'); await put(e, 'en/stories/an-nas.html', '<p>This is the last surah.</p>');
  if (site) await e.APP.put('site', JSON.stringify(site));
  return e;
}
const get = (e, path, headers = {}) => worker.fetch(new Request('https://app.test' + path, { headers }), e);

test('/s/<slug> is the app, opened on that story, with the story\'s own preview', async () => {
  const e = await app();
  const r = await get(e, '/s/al-falaq');
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.get('Content-Type'), /text\/html/);
  assert.strictEqual(r.headers.get('Cache-Control'), 'no-cache');
  const html = await r.text();
  assert.match(html, /<title>الفلق · قصص السور<\/title>/);
  assert.match(html, /og:image" content="https:\/\/app\.test\/og\/113\.jpg"/);
  assert.match(html, /"slug":"al-falaq"/);
  assert.ok(html.endsWith('<body>APP-ar</body></html>'), 'the rest of the shell is untouched');
  assert.strictEqual(html.split(PAGE_OPEN).length, 2);
  // the same page again is not sent twice
  const again = await get(e, '/s/al-falaq', { 'If-None-Match': r.headers.get('ETag') });
  assert.strictEqual(again.status, 304);
  assert.notStrictEqual((await get(e, '/s/an-nas')).headers.get('ETag'), r.headers.get('ETag'), 'each story has its own tag');
  assert.strictEqual((await get(e, '/s/al-falaq/')).status, 200, 'a trailing slash is the same address');
});

test('a story link with capitals or a pasted full stop goes to its plain address', async () => {
  const e = await app();
  for (const [path, to] of [['/s/Al-Falaq', '/s/al-falaq'], ['/s/al-falaq.', '/s/al-falaq'], ['/s/al-falaq%C2%BB', '/s/al-falaq'], ['/en/s/An-Nas', '/en/s/an-nas'], ['/s/Al-Falaq?x=1', '/s/al-falaq?x=1']]) {
    const r = await get(e, path);
    assert.strictEqual(r.status, 301, path);
    assert.strictEqual(r.headers.get('Location'), to, path);
  }
  assert.strictEqual((await get(e, '/s/al-falaq')).status, 200, 'the plain address is served as before');
});

test('/en/s/<slug> uses the English edition, and falls back to opening the app when it does not know the story', async () => {
  const e = await app();
  const html = await (await get(e, '/en/s/an-nas')).text();
  assert.match(html, /<title>An-Nas · Surah Stories<\/title>/);
  assert.match(html, /<base href="\/en\/">/);
  assert.ok(html.includes('APP-en'));
  const r = await get(e, '/en/s/al-falaq');
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.headers.get('Location'), '/en/#al-falaq');
});

test('an unknown story, a hidden surah or a missing file goes to the app itself (and a gift mark travels along)', async () => {
  const e = await app({ surahs: { hidden: [113], slugs: { 113: ['al-falaq'] } } });
  for (const [path, to] of [['/s/nope', '/#nope'], ['/s/al-falaq', '/#al-falaq'], ['/s/nope?h=abcdefghij', '/?h=abcdefghij#nope']]) {
    const r = await get(e, path);
    assert.strictEqual(r.status, 302, path);
    assert.strictEqual(r.headers.get('Location'), to);
    assert.strictEqual(r.headers.get('Cache-Control'), 'no-store');
  }
  await e.APP.delete('f:stories/an-nas.html');
  assert.strictEqual((await get(e, '/s/an-nas')).status, 302);
});

test('/kids has its own preview, and a closed section goes to the app', async () => {
  const e = await app();
  const html = await (await get(e, '/kids')).text();
  assert.match(html, /<title>ركن الصغار · قصص السور<\/title>/);
  assert.match(html, /og:image" content="https:\/\/app\.test\/og\/kids\.jpg"/);
  assert.match(await (await get(e, '/en/kids')).text(), /<title>Kids’ Corner · Surah Stories<\/title>/);
  const closed = await app({ sections: { kids: { s: 'off' } } });
  const r = await get(closed, '/kids');
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.headers.get('Location'), '/#kids');
});

test('the app\'s own address: settings go into the block, and the preview picture gets a full address', async () => {
  const e = await app({ v: 7, banner: { on: true, text: '</script>' } });
  const html = await (await get(e, '/')).text();
  assert.match(html, /var SITE_CFG=\{"v":7/);
  assert.ok(!html.includes('var SITE_CFG=null'));
  assert.match(html, /og:image" content="https:\/\/app\.test\/og\/app\.jpg"/);
  assert.strictEqual(html.split('</script>').length, 2);
  assert.match(await (await get(e, '/en/')).text(), /og:image" content="https:\/\/app\.test\/og\/app\.jpg"/);
});

test('a shell built before the page had its own block still gets its settings', async () => {
  const e = { APP: memoryKV() };
  await put(e, 'index.html', '<html><head><script>var SITE_CFG=null;</script></head><body>OLD</body></html>');
  await e.APP.put('site', JSON.stringify({ v: 3 }));
  const html = await (await get(e, '/')).text();
  assert.match(html, /var SITE_CFG=\{"v":3/);
  assert.ok(html.includes('OLD'));
  // and a story's address simply opens the app
  await put(e, 'og.json', JSON.stringify(INFO), 'application/json'); await put(e, 'stories/an-nas.html', STORY);
  assert.strictEqual((await get(e, '/s/an-nas')).headers.get('Location'), '/#an-nas');
});

test('a correction to the first story from the control panel also corrects its first lines kept in the page', async () => {
  const e = await app();
  await e.APP.put('text-edits', JSON.stringify({ files: { 'stories/an-nas.html': [{ from: 'ست آيات قصيرة', to: 'ست آيات قصار', n: 0 }] } }));
  assert.match(await (await get(e, '/')).text(), /ست آيات قصار/);
  assert.match(await (await get(e, '/s/an-nas')).text(), /ست آيات قصار/);
});

test('classic.html, shown in a frame inside the app: its settings, only this site may frame it, never kept stale', async () => {
  const e = await app({ v: 5 });
  await put(e, 'classic.html', '<html><head><!--page--><script>var SITE_CFG=null;var BOOT=null;</script><!--/page--></head><body>C</body></html>');
  await e.APP.put('text-edits', JSON.stringify({ files: { 'extra/mathal.json': [{ from: 'a', to: 'b', n: 0, was: 'عنوان a', now: 'عنوان b' }], 'stories/an-nas.html': [{ from: 'x', to: 'y', n: 0 }] } }));
  const r = await get(e, '/classic.html'), html = await r.text();
  assert.match(html, /var SITE_CFG=\{"v":5/); assert.match(html, /"edited":\["mathal"\]/);
  assert.match(html, /"fix":\{"extra\/mathal\.json":\[\["عنوان a","عنوان b"\]\]\}/, 'a corrected title reaches the copies the app keeps of it');
  for (const bad of [[null], { a: 1 }, 'x', [{ was: 1, now: 'b' }], [{ was: 'a', now: 'b'.repeat(400) }]]) {
    const e2 = await app({ v: 5 });
    await put(e2, 'classic.html', '<html><head><!--page--><script>var SITE_CFG=null;var BOOT=null;</script><!--/page--></head><body>C</body></html>');
    await e2.APP.put('text-edits', JSON.stringify({ files: { 'prophets/index.json': bad } }));
    const b = await get(e2, '/classic.html'); assert.strictEqual(b.status, 200, 'a broken record never takes the page down'); assert.ok(!/"fix"/.test(await b.text()));
    await put(e2, 'prophets/index.json', '{"t":1}', 'application/json'); assert.strictEqual((await get(e2, '/prophets/index.json')).status, 200, 'nor its file');
  }
  assert.match(html, /var BOOT=null;/, 'no first story is put into a page that opens on none');
  assert.strictEqual(r.headers.get('X-Frame-Options'), 'SAMEORIGIN'); assert.match(r.headers.get('Content-Security-Policy'), /frame-ancestors 'self'/);
  assert.match(r.headers.get('Cache-Control'), /no-cache/);
  const home = await get(e, '/'); assert.strictEqual(home.headers.get('X-Frame-Options'), 'DENY'); assert.match(home.headers.get('Content-Security-Policy'), /frame-ancestors 'none'/);
});
