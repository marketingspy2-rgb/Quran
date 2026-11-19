// Browser check of the built app on a phone-sized screen.
// Usage: node test/e2e.cjs dist [screenshot-dir]
const { chromium, devices } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const dir = path.resolve(process.argv[2] || 'dist');
const shots = process.argv[3] && path.resolve(process.argv[3]);
if (shots) fs.mkdirSync(shots, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(dir, p);
  if (!f.startsWith(dir) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  const data = fs.readFileSync(f);
  const range = req.headers.range && /bytes=(\d+)-(\d*)/.exec(req.headers.range);
  const type = TYPES[path.extname(f)] || 'application/octet-stream';
  if (range) {
    const a = +range[1], b = range[2] ? +range[2] : data.length - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${a}-${b}/${data.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': b - a + 1 });
    return res.end(data.subarray(a, b + 1));
  }
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': data.length, 'Accept-Ranges': 'bytes' });
  res.end(data);
});

const shot = async (page, name) => shots && page.screenshot({ path: path.join(shots, name + '.png') });

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // First run: onboarding
  await page.goto(base);
  await page.waitForSelector('#start:not([hidden])');
  await page.evaluate(() => document.fonts.ready);
  await shot(page, '1-welcome');
  await page.click('#onbSkip');

  // Home: starts with الناس
  await page.waitForSelector('#home:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#hero .hero-t').textContent === 'الناس');
  assert.ok(await page.$$eval('#shelves .card', l => l.length) > 20, 'shelves are filled');
  await shot(page, '2-home');

  // Library lists every story, search works
  await page.click('#tabs a[data-tab="library"]');
  await page.waitForSelector('#library:not([hidden])');
  assert.strictEqual(await page.$$eval('#grid .card', l => l.length), 114, 'every surah in the library');
  await page.fill('#q', 'فجر');
  assert.strictEqual(await page.$$eval('#grid .card', l => l.length), 1, 'search finds الفجر');
  await page.fill('#q', '');

  // Story
  await page.goto(base + '#an-nas');
  await page.waitForSelector('#rBody p');
  assert.strictEqual(await page.textContent('#rTitle'), 'الناس');
  assert.ok(await page.$$eval('#rBody .v', l => l.length) >= 6, 'verses are marked');
  assert.ok(await page.isHidden('#play'), 'no play button without narration');
  await shot(page, '3-story');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => document.getElementById('after').classList.contains('done'));
  await shot(page, '4-story-end');
  assert.strictEqual(await page.textContent('#aNextTitle'), 'الفلق');
  await page.click('#aNext');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'الفلق');

  // Back home: الناس is done, الفلق is next
  await page.goto(base + '#home');
  await page.waitForSelector('#home:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#hero .hero-t').textContent === 'الفلق');
  assert.match(await page.textContent('#journeyMini'), /خلصت ١ من ١١٤/);

  // Journey shows every surah, الناس done
  await page.goto(base + '#journey');
  await page.waitForSelector('#path .node');
  assert.strictEqual(await page.$$eval('#path .node', l => l.length), 114);
  assert.strictEqual(await page.$$eval('#path .node.done', l => l.length), 1);

  // Half-read story resumes where it stopped
  await page.goto(base + '#al-ikhlas');
  await page.waitForSelector('#rBody p');
  await page.evaluate(() => { const h = document.documentElement; scrollTo(0, (h.scrollHeight - h.clientHeight) * 0.5); });
  await page.waitForTimeout(400);
  await page.goto(base + '#home');
  await page.waitForSelector('#home:not([hidden])');
  assert.strictEqual(await page.textContent('#hero .pill'), 'كمّل من مكانك');
  await page.click('#hero');
  await page.waitForSelector('#rBody p');
  await page.waitForTimeout(300);
  const f = await page.evaluate(() => { const h = document.documentElement; return h.scrollTop / (h.scrollHeight - h.clientHeight); });
  assert.ok(f > 0.4 && f < 0.6, 'resumed near the middle, got ' + f);

  // Narrated story: words light up while it plays
  await page.goto(base + '#ad-duha');
  await page.waitForSelector('#play:not([hidden])');
  await page.click('#play');
  await page.waitForSelector('.w.now', { timeout: 8000 });
  await shot(page, '5-duha-playing');
  await page.click('#play');

  // Reading settings: text size and page colour
  await page.click('#aa');
  await page.click('#bigger');
  assert.strictEqual(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--fs').trim()), '21px');
  await page.click('#themes [data-th="paper"]');
  assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.theme), 'paper');
  await page.click('#themes [data-th="auto"]');
  await page.click('#scrim', { position: { x: 20, y: 20 } });

  // Hard words: tap opens the meaning, it closes by X, tapping outside or Esc, and the setting turns it off
  await page.goto(base + '#al-mutaffifin-1');
  await page.waitForSelector('#rBody .g');
  await page.evaluate(() => document.querySelector('#rBody .g').scrollIntoView({ block: 'center' }));
  await page.click('#rBody .g');
  await page.waitForSelector('#gSheet:not([hidden])');
  assert.strictEqual(await page.textContent('#gWord'), 'أَثِيمٍ');
  assert.match(await page.textContent('#gSrc'), /^السعدي: «/);
  await shot(page, '7-word-meaning');
  await page.click('#gScrim', { position: { x: 20, y: 20 } });
  await page.waitForSelector('#gSheet', { state: 'hidden' });
  await page.click('#rBody .g'); await page.click('#gClose');
  await page.waitForSelector('#gSheet', { state: 'hidden' });
  await page.click('#rBody .g'); await page.keyboard.press('Escape');
  await page.waitForSelector('#gSheet', { state: 'hidden' });
  await page.click('#aa'); await page.click('#glossSw'); await page.click('#scrim', { position: { x: 20, y: 20 } });
  await page.click('#rBody .g'); await page.waitForTimeout(200);
  assert.ok(await page.isHidden('#gSheet'), 'word meanings off in settings');
  await page.click('#aa'); await page.click('#glossSw'); await page.click('#scrim', { position: { x: 20, y: 20 } });

  // No horizontal scroll at phone width
  for (const h of ['#home', '#an-naba-2']) {
    await page.goto(base + h); await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on ' + h);
  }

  // Offline: once the service worker is in, stories open without network
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.goto(base + '#an-naziat-1');
  await page.waitForSelector('#rBody p');
  await ctx.setOffline(false);

  // Dark mode
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(base + '#al-asr'); await page.waitForSelector('#rBody p');
  await shot(page, '6-dark');

  const real = errors.filter(e => !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  assert.deepStrictEqual(real, [], 'no page errors');
  await browser.close(); server.close();
  console.log('e2e ok');
})().catch(e => { console.error(e); process.exit(1); });
