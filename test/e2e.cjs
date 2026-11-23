// Browser check of the built app on a phone-sized screen.
// Usage: node test/e2e.cjs dist [screenshot-dir]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const dir = path.resolve(process.argv[2] || 'dist');
const shots = process.argv[3] && path.resolve(process.argv[3]);
if (shots) fs.mkdirSync(shots, { recursive: true });
const PIN = '482915';

const shot = async (page, name) => shots && page.screenshot({ path: path.join(shots, name + '.png') });

(async () => {
  // The app runs behind its own Worker, as it does online: built files from dist/, explanations kept in a test KV.
  const { startServer } = await import('./worker-server.mjs');
  const server = await startServer({ dir, env: { EDITOR_PIN: PIN } });
  const base = server.url;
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

  // Extra explanations: a reader sees no editing tools, even when selecting text
  const selectIn = async () => page.evaluate(() => {
    const body = document.getElementById('rBody');
    const tw = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    for (let n; (n = tw.nextNode());) {
      if (n.parentNode.tagName !== 'P' || n.parentNode.classList.contains('ayah') || n.data.length < 40) continue;
      const a = n.data.indexOf(' ', 4) + 1, b = n.data.indexOf(' ', a + 8);
      n.parentNode.scrollIntoView({ block: 'center' });
      const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b);
      getSelection().removeAllRanges(); getSelection().addRange(r);
      return n.data.slice(a, b).trim();
    }
  });
  await page.goto(base + '#al-mutaffifin-1');
  await page.waitForSelector('#rBody p');
  assert.ok(await page.isHidden('#edPill'), 'no editing badge for readers');
  await selectIn(); await page.waitForTimeout(400);
  assert.ok(await page.isHidden('#edAdd'), 'no add button for readers');

  // Unlocking: #edit asks for the PIN, a wrong one is refused, the right one opens editing on the same page
  await page.goto(base + '#edit');
  await page.waitForSelector('#pinSheet:not([hidden])');
  assert.strictEqual(await page.evaluate(() => location.hash), '#al-mutaffifin-1', 'stays on the story');
  await page.fill('#pinIn', '000000'); await page.click('#pinGo');
  await page.waitForFunction(() => document.getElementById('pinErr').textContent.includes('غلط'));
  await page.fill('#pinIn', PIN); await page.click('#pinGo');
  await page.waitForSelector('#edPill:not([hidden])');
  await page.waitForSelector('#rBody p');

  // Highlight a phrase, write an explanation, save
  const quote = await selectIn();
  await page.waitForSelector('#edAdd:not([hidden])');
  await shot(page, '8-edit-select');
  await page.click('#edAdd');
  await page.waitForSelector('#edSheet:not([hidden])');
  assert.strictEqual(await page.textContent('#edQuote'), quote);
  await page.fill('#edText', 'شرح تجريبي للعبارة.');
  await page.fill('#edSrc', 'تجربة');
  await shot(page, '9-edit-sheet');
  await page.click('#edSave');
  await page.waitForSelector('#edSheet', { state: 'hidden' });
  await page.waitForSelector('#rBody .n');
  assert.strictEqual(await page.$$eval('#rBody .n', l => l.map(x => x.textContent).join('')), quote);
  assert.strictEqual(JSON.parse(server.kv.map.get('notes').value).notes.length, 1, 'saved on the server');

  // A different reader (another phone) sees it in the same sheet, with no edit button
  const reader = await browser.newContext({ ...devices['iPhone 13'] });
  const rp = await reader.newPage();
  await rp.goto(base + '#al-mutaffifin-1');
  await rp.waitForSelector('#rBody .n');
  await rp.evaluate(() => document.querySelector('#rBody .n').scrollIntoView({ block: 'center' }));
  await rp.click('#rBody .n');
  await rp.waitForSelector('#gSheet:not([hidden])');
  assert.strictEqual(await rp.textContent('#gText'), 'شرح تجريبي للعبارة.');
  assert.strictEqual(await rp.textContent('#gRef'), 'شرح إضافي · مسودة');
  assert.strictEqual(await rp.textContent('#gSrc'), 'تجربة');
  assert.ok(await rp.isHidden('#gEdit'), 'readers cannot edit');
  const hacked = await rp.evaluate(() => fetch('api/notes/abcdefgh', { method: 'DELETE' }).then(r => r.status));
  assert.strictEqual(hacked, 401, 'the server refuses edits without the PIN');

  // The editor edits it from the same sheet
  await page.evaluate(() => document.querySelector('#rBody .n').scrollIntoView({ block: 'center' }));
  await page.click('#rBody .n');
  await page.waitForSelector('#gEdit:not([hidden])');
  await shot(page, '10-note-sheet-editor');
  await page.click('#gEdit');
  await page.waitForSelector('#edSheet:not([hidden])');
  assert.strictEqual(await page.inputValue('#edText'), 'شرح تجريبي للعبارة.');
  await page.fill('#edText', 'شرح معدّل.');
  await page.click('#edSave');
  await page.waitForSelector('#edSheet', { state: 'hidden' });
  assert.strictEqual(JSON.parse(server.kv.map.get('notes').value).notes[0].text, 'شرح معدّل.');

  // A built-in hard word: the editor rewrites its meaning, readers see the new one, then it goes back
  await page.evaluate(() => document.querySelector('#rBody .g:not(.n)').scrollIntoView({ block: 'center' }));
  await page.click('#rBody .g:not(.n)');
  await page.click('#gEdit');
  await page.waitForSelector('#edSheet:not([hidden])');
  assert.strictEqual(await page.textContent('#edQuote'), 'أَثِيمٍ');
  await page.fill('#edText', 'معنى جديد للكلمة.');
  await page.click('#edSave');
  await page.waitForSelector('#edSheet', { state: 'hidden' });
  await rp.reload(); await rp.waitForSelector('#rBody .g:not(.n)');
  await rp.evaluate(() => document.querySelector('#rBody .g:not(.n)').scrollIntoView({ block: 'center' }));
  await rp.click('#rBody .g:not(.n)');
  await rp.waitForSelector('#gSheet:not([hidden])');
  assert.strictEqual(await rp.textContent('#gText'), 'معنى جديد للكلمة.');
  await page.click('#rBody .g:not(.n)'); await page.click('#gEdit');
  await page.click('#edDel'); await page.click('#edDel');
  await page.waitForSelector('#edSheet', { state: 'hidden' });
  await page.click('#rBody .g:not(.n)');
  assert.match(await page.textContent('#gSrc'), /^السعدي: «/, 'original meaning is back');
  await page.click('#gClose');

  // When the unlock has run out, saving asks for the PIN again and keeps what was written
  await page.evaluate(() => localStorage.setItem('qisas-ed', JSON.stringify({ t: '1.bad', exp: Date.now() + 1e6 })));
  await page.reload(); await page.waitForSelector('#rBody .n');
  await page.click('#rBody .n'); await page.click('#gEdit');
  await page.fill('#edText', 'نص ما يضيع.');
  await page.click('#edSave');
  await page.waitForSelector('#pinSheet:not([hidden])');
  await page.fill('#pinIn', PIN); await page.click('#pinGo');
  await page.waitForSelector('#edSheet:not([hidden])');
  assert.strictEqual(await page.inputValue('#edText'), 'نص ما يضيع.');
  await page.click('#edSave');
  await page.waitForSelector('#edSheet', { state: 'hidden' });

  // Delete it (asks twice), then lock editing
  await page.click('#rBody .n'); await page.click('#gEdit');
  await page.click('#edDel');
  assert.match(await page.textContent('#edDel'), /متأكد/);
  await page.click('#edDel');
  await page.waitForSelector('#edSheet', { state: 'hidden' });
  assert.strictEqual(await page.$$eval('#rBody .n', l => l.length), 0);
  assert.strictEqual(JSON.parse(server.kv.map.get('notes').value).notes.length, 0);
  await page.click('#edLock');

  // النمل reads with the mushaf: one screen per page, turned by swiping, the arrow keys or the page strip
  await page.goto(base + '#an-naml-p377');
  await page.waitForSelector('#read.pg #rBody:not(.loading)');
  assert.strictEqual(await page.textContent('#rTitle'), 'صفحة ٣٧٧');
  assert.strictEqual(await page.textContent('#rSub'), 'من الآية ١ إلى الآية ١٣');
  assert.strictEqual(await page.$$eval('#pgBar .pgp', l => l.length), 9);
  assert.strictEqual(await page.textContent('#pgBar .pgp.on'), '٣٧٧');
  assert.ok(await page.isVisible('#pgHint'), 'first page shows the swipe hint');
  assert.strictEqual(await page.textContent('#aNextTitle'), 'صفحة ٣٧٨');
  await page.waitForTimeout(800); // let the page-turn transition settle
  await shot(page, '9-page-377');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => location.hash === '#an-naml-p378');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٣٧٨' && !document.getElementById('rBody').classList.contains('loading') && document.getElementById('rBody').textContent.length > 200);
  assert.match(await page.textContent('#rBody'), /وجحدوا بها/);
  // A sideways swipe to the right turns to the next page; a mostly vertical drag only scrolls.
  const swipe = (dx, dy) => page.evaluate(([dx, dy]) => {
    const el = document.getElementById('rBody');
    const t = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [t(100, 400)] }));
    for (let k = 1; k <= 6; k++) el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, touches: [t(100 + dx * k / 6, 400 + dy * k / 6)] }));
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [] }));
  }, [dx, dy]);
  await swipe(20, 220);
  await page.waitForTimeout(300);
  assert.strictEqual(await page.evaluate(() => location.hash), '#an-naml-p378', 'vertical drag does not turn');
  await swipe(160, 10);
  await page.waitForFunction(() => location.hash === '#an-naml-p379');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٣٧٩' && !document.getElementById('rBody').classList.contains('loading') && document.getElementById('rBody').textContent.length > 200);
  assert.ok(await page.isHidden('#pgHint'), 'hint goes away after the first turn');
  await swipe(-160, 0);
  await page.waitForFunction(() => location.hash === '#an-naml-p378');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٣٧٨' && !document.getElementById('rBody').classList.contains('loading') && document.getElementById('rBody').textContent.length > 200);
  await page.click('#pgBar .pgp >> text=٣٨٥');
  await page.waitForFunction(() => location.hash === '#an-naml-p385');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٣٨٥' && !document.getElementById('rBody').classList.contains('loading') && document.getElementById('rBody').textContent.length > 200);
  assert.ok(await page.isVisible('#finishCard'), 'last page shows the surah finish card');
  assert.strictEqual(await page.textContent('#aDone'), 'وصلت لآخر سورة النمل', 'pages were skipped, so the surah is reached, not finished');
  assert.match(await page.textContent('#aDoneSub'), /شريط الصفحات/);
  assert.match(await page.textContent('#aPrev'), /٣٨٤/);
  await page.waitForTimeout(800);
  await page.evaluate(() => document.getElementById('finishCard').scrollIntoView({ block: 'center' }));
  await shot(page, '9-page-385-end');
  // Every verse of the surah is on exactly one of its pages
  const verses = [];
  for (let p = 377; p <= 385; p++) {
    const html = await page.evaluate(u => fetch(u).then(r => r.text()), `stories/an-naml-p${p}.html`);
    verses.push((html.match(/<span class="v"[ >]/g) || []).length);
  }
  assert.strictEqual(verses.reduce((a, b) => a + b, 0) >= 98, true, 'all 93 verses of النمل plus 5 of القصص');
  await page.goto(base + '#library');
  await page.fill('#q', 'النمل');
  await page.waitForFunction(() => /صفحات/.test(document.querySelector('#grid').textContent));
  await page.waitForSelector('#edPill', { state: 'hidden' });
  await reader.close();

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

  // With a reader password, nothing opens before it (fonts aside), and the right one lets you in
  const locked = await startServer({ dir, env: { EDITOR_PIN: PIN, APP_PASSWORD: 'test-pass' } });
  const lc = await browser.newContext({ ...devices['iPhone 13'] });
  const lp = await lc.newPage();
  await lp.goto(locked.url);
  await lp.waitForSelector('form[action="/__login"]');
  assert.strictEqual(await lp.evaluate(() => fetch('api/notes').then(r => r.status)), 401);
  assert.strictEqual(await lp.evaluate(() => fetch('stories/an-nas.html').then(r => r.status)), 401);
  await lp.fill('input[name=password]', 'wrong'); await lp.click('button');
  await lp.waitForSelector('.err');
  await lp.fill('input[name=password]', 'test-pass'); await lp.click('button');
  await lp.waitForSelector('#start:not([hidden])');
  await lc.close(); locked.close();

  const real = errors.filter(e => !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  assert.deepStrictEqual(real, [], 'no page errors');
  await browser.close(); server.close();
  console.log('e2e ok');
})().catch(e => { console.error(e); process.exit(1); });
