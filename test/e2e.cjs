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
  const { startServer, memoryD1 } = await import('./worker-server.mjs');
  const db = await memoryD1();
  const server = await startServer({ dir, env: { EDITOR_PIN: PIN, DB: db } });
  const base = server.url;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  // First visit: no welcome slides. The app opens on the first story, and one quiet line says where the visitor is.
  await page.goto(base);
  await page.waitForSelector('#rBody p');
  assert.ok(page.url().endsWith('#an-nas'), 'a first visit opens on the first story: ' + page.url());
  assert.strictEqual(await page.textContent('#rTitle'), 'الناس');
  assert.ok(await page.isVisible('#hi'), 'the welcome line sits above the story');
  assert.ok(!(await page.$('#start')), 'the welcome slides are gone');
  assert.strictEqual(await page.evaluate(() => document.documentElement.dataset.boot), undefined, 'the app has taken the page over');
  await page.evaluate(() => document.fonts.ready);
  await shot(page, '1-first-visit');

  // Home, before anything is read: one story to start with, a way to browse, and the doors. Nothing else yet.
  await page.goto(base + '#home');
  await page.waitForSelector('#home:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#hero .hero-t').textContent === 'الناس');
  assert.strictEqual(await page.$$eval('#shelves > *, #rhHome > *, #rhNeed > *', l => l.length), 0, 'a short home for a first visit');
  assert.ok(await page.isHidden('#tdHome'), 'no daily reflection card yet');
  assert.ok(await page.$('#home .home-more a[href="#sections"]'), 'one link to the sections');
  assert.ok(await page.isVisible('#home .home-more a[href="#kids"]'), 'and a door to ركن الصغار');
  await shot(page, '2-home');

  // Library lists every story, search works
  await page.click('#tabs a[data-tab="library"]');
  await page.waitForSelector('#library:not([hidden])');
  assert.strictEqual(await page.$$eval('#grid .card', l => l.length), 24, 'the library opens on the first surahs');
  await page.click('#libMore');
  assert.strictEqual(await page.$$eval('#grid .card', l => l.length), 114, 'every surah in the library');
  await page.fill('#q', 'فجر');
  assert.strictEqual(await page.$$eval('#grid .card', l => l.length), 1, 'search finds الفجر');
  // the word in front of a name, a surah's other name, and a famous passage
  const firstHit = async q => { await page.fill('#q', q); return page.$eval('#grid .card', a => a.getAttribute('href')).catch(() => ''); };
  assert.strictEqual(await firstHit('سورة الضحى'), '#ad-duha', '«سورة الضحى» finds الضحى');
  assert.strictEqual(await firstHit('تبارك'), '#al-mulk', 'تبارك is الملك');
  assert.match(await firstHit('عم يتساءلون'), /^#an-naba/, 'عمّ is النبأ');
  assert.strictEqual(await firstHit('آية الكرسي'), '#al-baqarah-10', 'آية الكرسي opens the episode that tells it');
  assert.strictEqual(await firstHit('قصص اطفال'), '', '«قصص اطفال» is not الأنفال (one letter away)');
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
  assert.ok(await page.isHidden('#hi'), 'the welcome line is only for the first screen');
  // the end of a story leads with its link, and offers a way back to the app (on an iPhone: the two steps to the home screen)
  await page.click('#copyLink');
  assert.strictEqual(await page.evaluate(() => navigator.clipboard.readText()), base + 's/an-nas', 'the story\'s own address is copied');
  assert.strictEqual(await page.$eval('#copyLink', e => getComputedStyle(e).opacity), '1', 'the buttons at the end of a story are not dimmed');
  assert.ok(await page.isVisible('#keep ol'), 'the way-back card shows after a finished story');
  await page.click('#keep .keep-x');
  assert.ok(await page.isHidden('#keep'), 'and it can be closed');
  assert.strictEqual(await page.textContent('#aNextTitle'), 'الفلق');
  await page.click('#aNext');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'الفلق');

  // Back home: الناس is done, الفلق is next
  await page.goto(base + '#home');
  await page.waitForSelector('#home:not([hidden])');
  await page.waitForFunction(() => document.querySelector('#hero .hero-t').textContent === 'الفلق');
  // once a story is finished the rest of the home appears: a new reader gets the seven-day path instead of shelves
  assert.strictEqual(await page.$$eval('#shelves .path7-l li', l => l.length), 7, 'the seven-day path');
  assert.strictEqual(await page.$$eval('#shelves .path7-l li.done', l => l.length), 2, 'الناس and الفلق are ticked on the path');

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
  // the page follows the voice by itself, and the dock (with the pause button) stays in reach
  await page.waitForTimeout(700);
  assert.ok(!(await page.$eval('#dock', d => d.classList.contains('tuck'))), 'the dock stays while a story is narrated');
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
  assert.strictEqual(await rp.textContent('#gRef'), 'شرح إضافي');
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

  // «مع المصحف»: the whole Quran page by page, beside the surah stories. One screen per mushaf page, turned by swiping,
  // the arrow keys or the page strip (the pages of its juz).
  await page.goto(base + '#an-naml-p377');
  await page.waitForSelector('#read.pg #rBody:not(.loading)');
  assert.strictEqual(await page.textContent('#rTitle'), 'صفحة ٣٧٧');
  assert.strictEqual(await page.textContent('#rSub'), 'من الآية ١ إلى الآية ١٣');
  assert.match(await page.textContent('#rKicker'), /^سورة النمل · مع المصحف · الجزء ١٩$/);
  assert.strictEqual(await page.$$eval('#pgBar .pgp', l => l.length), 20, 'juz 19 is pages 362 to 381');
  assert.match(await page.textContent('#pgBar .pgbar-h'), /صفحات الجزء ١٩/);
  assert.strictEqual(await page.getAttribute('#rChips .ms-alt', 'href'), '#an-naml-1', 'the surah story is one tap away');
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
  await page.click('#pgBar .pgp >> text=٣٨١');
  await page.waitForFunction(() => location.hash === '#an-naml-p381');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٣٨١' && !document.getElementById('rBody').classList.contains('loading') && document.getElementById('rBody').textContent.length > 200);
  assert.ok(await page.isVisible('#finishCard'), 'the last page of a juz shows the finish card');
  assert.strictEqual(await page.textContent('#aDone'), 'وصلت لآخر الجزء ١٩', 'pages were skipped, so the juz is reached, not finished');
  assert.match(await page.textContent('#aDoneSub'), /شريط الصفحات/);
  assert.match(await page.textContent('#aPrev'), /٣٨٠/);
  assert.strictEqual(await page.textContent('#aNextTitle'), 'صفحة ٣٨٢', 'the next juz is a page turn away');
  await page.waitForTimeout(800);
  await page.evaluate(() => document.getElementById('finishCard').scrollIntoView({ block: 'center' }));
  await shot(page, '9-page-381-end');
  // Turning carries on across surahs: the last page of النمل opens القصص
  await page.goto(base + '#an-naml-p385');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٣٨٥' && !document.getElementById('rBody').classList.contains('loading'));
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => location.hash === '#al-qasas-p386');
  await page.waitForFunction(() => /^سورة القصص · مع المصحف · الجزء ٢٠$/.test(document.getElementById('rKicker').textContent));
  // Every verse of the surah is on exactly one of its pages
  const verses = [];
  for (let p = 377; p <= 385; p++) {
    const html = await page.evaluate(u => fetch(u).then(r => r.text()), `stories/an-naml-p${p}.html`);
    verses.push((html.match(/<span class="v"[ >]/g) || []).length);
  }
  assert.strictEqual(verses.reduce((a, b) => a + b, 0) >= 98, true, 'all 93 verses of النمل plus 5 of القصص');
  // The surah story itself is still there, in its episodes, and links to its first mushaf page
  await page.goto(base + '#an-naml-1');
  await page.waitForSelector('#read:not(.pg) #rBody:not(.loading)');
  assert.strictEqual(await page.getAttribute('#rChips .ms-alt', 'href'), '#m377');
  assert.ok(await page.isHidden('#pgBar'));
  await page.goto(base + '#library');
  await page.waitForSelector('#msLib .ms-door');
  await page.fill('#q', 'النمل');
  await page.waitForFunction(() => /حلقات/.test(document.querySelector('#grid').textContent));
  assert.ok(await page.isHidden('#msLib'), 'the mushaf door steps aside while searching');
  await page.waitForSelector('#edPill', { state: 'hidden' });
  // The mushaf screen: where you are, open any page, the 30 juz and the 114 surahs with their first page
  await page.goto(base + '#mushaf');
  await page.waitForSelector('#mushaf:not([hidden]) .ms-go');
  assert.match(await page.textContent('.ms-go'), /كمّل من مكانك|الصفحة اللي بعدها/);
  assert.strictEqual(await page.$$eval('.ms-j', l => l.length), 30);
  assert.strictEqual(await page.$$eval('.ms-surahs a', l => l.length), 114);
  assert.strictEqual(await page.getAttribute('.ms-surahs a >> nth=10', 'href'), '#m221', 'هود begins on page 221, at the end of يونس');
  assert.strictEqual(await page.getAttribute('.ms-surahs a >> nth=113', 'href'), '#m604', 'الناس sits inside page 604');
  await page.fill('#msPg', '٩٩٩'); await page.click('.ms-jump button');
  assert.match(await page.textContent('#msErr'), /١ إلى ٦٠٤/);
  await page.fill('#msPg', '٦٠٤'); await page.click('.ms-jump button');
  await page.waitForFunction(() => location.hash === '#m604');
  await page.waitForSelector('#mpage:not([hidden]) #mpPg .w[data-k="112:1"]');
  assert.strictEqual(await page.$$eval('#mpPg .mp-h', l => l.length), 3, 'page 604 opens three surahs');
  // The clean page: a short tap does nothing, holding an ayah opens its explanation over the blurred page, and it stays
  const w = await page.$('#mpPg .w[data-k="112:2"]'), bb = await w.boundingBox();
  await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
  await page.waitForTimeout(500);
  assert.ok(await page.isHidden('#mpPop'), 'a short tap opens nothing');
  await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(500); await page.mouse.up();
  await page.waitForSelector('#mpPop.on');
  await page.waitForFunction(() => document.getElementById('mpTxt').textContent.length > 80);
  assert.strictEqual(await page.textContent('#mpPn'), '٢');
  assert.match(await page.textContent('#mpPw'), /^الآية ٢ · صفحة ٦٠٤$/);
  assert.ok(await page.$$eval('#mpPg .mp-band', l => l.length) >= 1, 'the held ayah has its green band');
  assert.strictEqual(await page.$$eval('#mpPg .mp-h b', l => l.length), 3, 'each surah title is drawn in the Complex frame');
  assert.match(await page.textContent('#mpFtr'), /٦٠٤/);
  await page.click('#mpShare');
  await page.waitForSelector('#mpShr:not([hidden]) .mp-prev img');
  await page.click('#mpShr [data-mode="car"]');
  await page.waitForSelector('#mpShr .mp-strip img');
  await page.click('#mpShr [data-x]');
  await page.waitForSelector('#mpShr', { state: 'hidden' });
  assert.ok(await page.$eval('#mpPg', e => e.classList.contains('peek')), 'the page is blurred behind it');
  await page.click('#mpSave');
  assert.strictEqual(await page.getAttribute('#mpSave', 'aria-pressed'), 'true');
  await page.click('#mpX');
  await page.waitForSelector('#mpPop', { state: 'hidden' });
  await page.goto(base + '#mahfuzat');
  await page.waitForSelector('#mahfuzat .sv-card');
  assert.match(await page.textContent('#mahfuzat .sv-k'), /الإخلاص · الآية ٢ · صفحة ٦٠٤/);
  await page.click('#mahfuzat .sv-card');
  await page.waitForSelector('#mpPop.on');
  assert.strictEqual(await page.evaluate(() => location.hash), '#m604/112:2');
  await page.goto(base + '#al-ikhlas-p604');
  await page.waitForFunction(() => document.getElementById('rTitle').textContent === 'صفحة ٦٠٤' && !document.getElementById('rBody').classList.contains('loading'));
  assert.match(await page.textContent('#rKicker'), /^سورة الإخلاص والفلق والناس · مع المصحف · الجزء ٣٠$/);
  assert.ok(await page.isVisible('#aFinal'));
  assert.match(await page.textContent('#aFinal'), /صفحة ١/);
  assert.doesNotMatch(await page.textContent('#aFinal'), /خلصت المصحف/, 'reaching page 604 is not finishing the mushaf');
  assert.doesNotMatch(await page.textContent('#rhTake'), /النبأ/, 'the end-of-juz question is about this juz, not its first surah');
  assert.ok(!(await page.textContent('#rBody')).includes('ملاحظة تحريرية'), 'no team wording in the page');
  await shot(page, '9-mushaf-604');
  await reader.close();

  // Prophets section: its own tab, timeline, map, a story across the mushaf, verses pasted from the mushaf text
  await page.goto(base + '#home'); await page.waitForSelector('#home:not([hidden])');
  await page.click('#tabs a[data-tab="sections"]'); await page.click('#sections a[href="#sections/qisas"]'); await page.click('#sections a[href="#prophets"]');
  await page.waitForSelector('#pTlCard .tl-card');
  assert.ok(await page.locator('#pTl .tl-node').count() >= 20, 'timeline has the prophets');
  await page.click('#pTl .tl-node[data-id="nuh"]');
  assert.ok((await page.textContent('#pTlCard h3')).includes('نوح'));
  await page.click('#pMap .pin[data-p="judi"]');
  assert.ok((await page.textContent('#pMapInfo')).includes('الجودي'));
  await page.click('#pMg button[data-s="71"]'); await page.waitForSelector('#psSheet:not([hidden])');
  assert.ok((await page.textContent('#psSheet')).includes('نوح'));
  await page.click('#pssX');
  await shot(page, '7-prophets');
  await page.goto(base + '#p/nuh'); await page.waitForSelector('#psBody .ch');
  await page.click('#psBody .ap-h'); await page.waitForSelector('#pvBody .v');
  await page.click('#pvX');
  await page.goto(base + '#p/nuh/1'); await page.waitForSelector('#prBody p');
  const pv = await page.locator('#prBody .pv').first().getAttribute('data-r');
  assert.ok(/^\d+:\d+/.test(pv), 'chapter verses carry their reference');
  await page.locator('#prBody .pv').first().click(); await page.waitForSelector('#pvBody .v');
  await page.click('#pvX');
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForFunction(() => { try { return Object.keys(JSON.parse(localStorage.getItem('qisas-prophets-v1')).p || {}).length > 0; } catch (e) { return false; } });
  await page.goto(base + '#prophets/duas'); await page.waitForSelector('#pduas');
  for (const h of ['#prophets', '#p/nuh', '#p/nuh/1']) {
    await page.goto(base + h); await page.waitForTimeout(400);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on ' + h);
  }

  // No horizontal scroll at phone width
  for (const h of ['#home', '#an-naba-2', '#wonders', '#wonders/c/furuq', '#wonders/matar-ghayth', '#wonders/azwaj']) {
    await page.goto(base + h); await page.waitForTimeout(300);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on ' + h);
  }

  // Offline: once the service worker is in, stories open without network
  // «عجائب القرآن»: the section, a category, one entry, the quiz
  await page.goto(base + '#home'); await page.waitForSelector('#home:not([hidden])');
  await page.click('#tabs a[data-tab="sections"]'); await page.click('#sections a[href="#sections/asrar"]'); await page.click('#sections a[href="#wonders"]');
  await page.waitForSelector('#wonders:not([hidden]) .wn-cat');
  assert.strictEqual(await page.$$eval('#wonders .wn-cat', l => l.length), 9, 'nine categories');
  assert.ok(await page.$eval('#tabs', el => !el.classList.contains('away')), 'tab bar stays on the section home');
  await shot(page, '11-wonders-home');
  // the film «كل شيء زوجين»: opens from its card, plays by itself, pauses on tap
  await page.click('#wonders .wn-fcard');
  await page.waitForSelector('#wnFStage .wn-fcap.in');
  const firstPair = await page.$eval('#wnFA', el => el.textContent);
  await page.waitForFunction(a => document.getElementById('wnFA').textContent !== a, firstPair, { timeout: 8000 });
  await page.click('#wnFStage'); assert.ok(await page.$eval('#wnFStage', el => el.classList.contains('paused')), 'tap pauses the film');
  await shot(page, '11b-wonders-film');
  await page.goto(base + '#wonders'); await page.waitForSelector('#wonders .wn-cat');
  await page.fill('#wnWq', 'غيث');
  await page.waitForSelector('#wnWFound .wn-row');
  await page.fill('#wnWq', '');
  await page.click('#wonders .wn-cat');
  await page.waitForSelector('#wonders .wn-list .wn-row');
  assert.ok(await page.$$eval('#wonders .wn-row', l => l.length) >= 9, 'the category lists its entries');
  await shot(page, '12-wonders-category');
  await page.click('#wonders .wn-row');
  await page.waitForSelector('#wnWReveal');
  assert.ok(await page.isHidden('#wnWAnswer'), 'the explanation waits for the reader');
  assert.ok(await page.$$eval('#wnWBody .wn-verse mark', l => l.length) >= 1, 'the word in question is highlighted');
  await shot(page, '13-wonders-entry');
  await page.click('#wnWReveal');
  await page.waitForSelector('#wnWAnswer:not([hidden]) .wn-prose p');
  assert.ok((await page.textContent('#wnWAnswer .wn-src')).length > 10, 'the source is shown');
  assert.ok(!(await page.$('#wnWAnswer .wn-draft')), 'no draft label under the answer');
  await page.evaluate(() => document.getElementById('wnWAnswer').scrollIntoView());
  await shot(page, '14-wonders-answer');
  await page.click('#wnWSave');
  await page.goto(base + '#wonders/saved');
  await page.waitForSelector('#wonders .wn-row');
  assert.strictEqual(await page.$$eval('#wonders .wn-row', l => l.length), 1, 'the saved entry is listed');
  assert.strictEqual(await page.$$eval('#wonders .wn-row.seen', l => l.length), 1, 'and marked as read');
  await page.goto(base + '#wonders/quiz');
  await page.waitForSelector('#wnGOpts button');
  await shot(page, '15-wonders-quiz');
  for (let i = 0; i < 7; i++) {
    await page.click('#wnGOpts button');
    await page.waitForSelector('#wnGOpts button.ok');
    await page.click('#wnGNext');
  }
  await page.waitForSelector('.wn-score');
  await shot(page, '16-wonders-result');
  // every entry opens, with its verses and text
  const bad = await page.evaluate(async () => {
    const d = await (await fetch('wonders.json')).json();
    return WONDERS.items.filter(x => { const f = d.items[x.id]; return !f || !f.v.length || !f.v.every(v => v.pg >= 1 && v.pg <= 604) || f.html.length < 200 || !f.src; }).map(x => x.id);
  });
  assert.deepStrictEqual(bad, [], 'every entry has verses, a page, a text and a source');
  await page.goto(base + '#wonders/not-there');
  await page.waitForSelector('#home:not([hidden])');

  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await ctx.setOffline(true);
  await page.goto(base + '#an-naziat-1');
  await page.waitForSelector('#rBody p');
  await ctx.setOffline(false);

  // The words section: home, a written root, a pair, a theme map, and a full quiz round
  await page.waitForTimeout(400);
  await page.goto(base + '#words'); await page.waitForSelector('#wRoot .w-hero');
  await page.waitForTimeout(400);
  await page.goto(base + '#words/r/' + encodeURIComponent('رحم')); await page.waitForSelector('#wRoot mark');
  assert.ok((await page.locator('#wRoot').innerText()).includes('الرحمة'));
  await page.waitForTimeout(400);
  await page.goto(base + '#words/f/khawf-khashya'); await page.waitForSelector('#wRoot .w-quote');
  await page.waitForTimeout(400);
  await page.goto(base + '#words/m/qalb'); await page.waitForSelector('#wRoot .w-legend');
  await page.waitForTimeout(400);
  await page.goto(base + '#words/s/' + encodeURIComponent('صبر')); await page.waitForSelector('#wRoot a[href^="#words/r/"]');
  await page.waitForTimeout(400);
  await page.goto(base + '#words/quiz'); await page.waitForSelector('#wRoot [data-act=qGo]');
  await page.click('#wRoot [data-act=qGo]');
  for (let i = 0; i < 8; i++) {
    await page.waitForSelector('#wRoot .w-opt');
    await page.click('#wRoot .w-opt');
    await page.waitForSelector('#wFb:not([hidden]) [data-act=qNext]');
    await page.click('#wFb [data-act=qNext]');
  }
  await page.waitForSelector('#wRoot .w-qend');
  await shot(page, '7-words-quiz-end');

  // Dark mode
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(base + '#al-asr'); await page.waitForSelector('#rBody p');
  await shot(page, '6-dark');

  // Daily tadabbur: today's verse, the action, the private note, finishing the day, journeys, journal, year map
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(base + '#home'); await page.waitForSelector('#tdHome .td-home-t');
  await page.click('#tabs a[data-tab="sections"]'); await page.click('#sections a[href="#sections/yawm"]'); await page.click('#sections a[href="#tadabbur"]');
  await page.waitForSelector('#tadabbur:not([hidden]) .td-hero');
  await shot(page, '7-tadabbur-today');
  await page.click('.td-hero');
  await page.waitForSelector('#tdDone');
  assert.ok((await page.textContent('#tdVerseText')).includes('الْقُلُوبُ'), 'day 1 shows its verse');
  assert.ok(await page.$$eval('.td-prose p', l => l.length) >= 2, 'the reflection is there');
  await page.click('#tdAct');
  assert.strictEqual(await page.getAttribute('#tdAct', 'aria-pressed'), 'true');
  await page.fill('#tdNote', 'كتابة تجربة في الدفتر');
  await page.click('#tdDone');
  await page.waitForSelector('#tdFinish.done');
  await shot(page, '8-tadabbur-day');
  await page.waitForTimeout(400);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('qisas-tadabbur-v1')));
  assert.ok(saved.done[1] && saved.act[1] && saved.notes[1].t === 'كتابة تجربة في الدفتر', 'day, action and note are saved on the device');
  await page.goto(base + '#tadabbur/journal'); await page.waitForSelector('.td-n');
  assert.ok((await page.textContent('.td-n-text')).includes('كتابة تجربة'), 'the note is in the journal');
  await page.fill('#tdQ', 'ما فيه كذا'); assert.ok(await page.isVisible('#tdNoHit'), 'journal search');
  await page.goto(base + '#tadabbur/journeys'); await page.waitForSelector('.td-jcard');
  assert.strictEqual(await page.$$eval('.td-jcard', l => l.length), 13, 'all journeys listed');
  await shot(page, '9-tadabbur-journeys');
  await page.click('.td-jcard[href="#tadabbur/j/sabr"]'); await page.waitForSelector('.td-days');
  assert.strictEqual(await page.$$eval('.td-days li', l => l.length), 30, 'a journey has 30 days');
  await page.click('#tdPick');
  assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('qisas-tadabbur-v1')).active), 'sabr');
  await page.goto(base + '#tadabbur/me'); await page.waitForSelector('.td-map');
  assert.strictEqual(await page.$$eval('.td-map-dots a', l => l.length), 365, 'the year map has every day');
  assert.strictEqual(await page.$$eval('.td-map-dots a.on', l => l.length), 1, 'one day done');
  assert.ok(await page.$$eval('.td-badge.on', l => l.length) >= 2, 'badges for the first day and first note');
  await shot(page, '10-tadabbur-year');
  await page.goto(base + '#tadabbur'); await page.waitForSelector('.td-tomorrow');
  await page.click('#tdMoods .chip'); await page.waitForSelector('.td-verse .pill');
  // A journey opened once is there offline
  await ctx.setOffline(true);
  await page.goto(base + '#tadabbur/d/2'); await page.waitForSelector('#tdDone');
  await ctx.setOffline(false);
  // لطائف القرآن: home card, kinds, a note with its source, saving, a mushaf page, the link from a story cover
  await page.goto(base + '#sections'); await page.waitForSelector('#secGrid .door');
  const ulumIds = [...fs.readFileSync(path.join(__dirname, '..', 'scripts', 'ulum.mjs'), 'utf8').matchAll(/\{ id: '([a-z]+)', t:/g)].map(m => m[1]);
  const newFiles = fs.readdirSync(path.join(dir, 'extra')).filter(f => f.endsWith('.json') && !f.includes('-')).map(f => f.slice(0, -5));
  const ulumHave = newFiles.filter(x => ulumIds.includes(x));
  const hubNew = newFiles.length - ulumHave.length + (ulumHave.length ? 1 : 0);
  assert.strictEqual(await page.$$eval('#secGrid .door', l => l.length), 6, 'six doors');
  const doorNames = await page.$$eval('#secGrid .door-names', l => l.map(x => x.textContent.split(' · ')).flat());
  assert.strictEqual(doorNames.length, 7 + hubNew, 'the five first sections, teacher mode, ركن الصغار, and every new one (the sciences of the Quran as one) each behind one door');
  assert.strictEqual(new Set(doorNames).size, doorNames.length, 'no section behind two doors');
  await page.click('#secGrid a[href="#sections/asrar"]'); await page.waitForSelector('#secGrid .sec-card');
  await page.click('#secGrid a[href="#lataif"]');
  await page.waitForSelector('#lataif .lt-today');
  assert.ok(await page.$$eval('#lataif .lt-type', l => l.length) >= 8, 'at least the eight first kinds of notes');
  await shot(page, '20-lataif');
  await page.click('#lataif .lt-type');
  await page.waitForSelector('#lataif .lt-item');
  await page.click('#lataif .lt-item');
  await page.waitForSelector('#lataif .lt-body p');
  assert.ok(await page.$eval('.lt-verse blockquote', b => /[ً-ْ]/.test(b.textContent)), 'the verse is shown with tashkeel');
  await page.click('.lt-src summary');
  assert.ok((await page.$$eval('.lt-src-q', l => l.length)) >= 1, 'source quote shown');
  assert.ok(await page.$eval('#tabs', t => t.classList.contains('away')), 'tabs step aside while reading a note');
  await page.click('#ltSave');
  assert.strictEqual(await page.getAttribute('#ltSave', 'aria-pressed'), 'true');
  await shot(page, '21-lataif-note');
  await page.goto(base + '#lataif');
  await page.waitForSelector('.lt-saved-link');
  await page.fill('#ltPg', '٢٤٥'); await page.click('#ltJump button');
  await page.waitForFunction(() => location.hash === '#lataif/p/245');
  await page.waitForSelector('#lataif .lt-item');
  await page.goto(base + '#lataif');
  await page.waitForSelector('#ltQ');
  await page.fill('#ltQ', 'البقرة');
  await page.waitForSelector('#ltRes .lt-item');
  await page.goto(base + '#al-fatiha');
  await page.waitForSelector('#rChips .lt-chip');
  await page.click('#rChips .lt-chip');
  await page.waitForFunction(() => location.hash === '#lataif/s/1');
  await page.waitForSelector('#lataif .lt-item');

  // The newer sections share one engine: each home lists entries, and an entry shows its verses, body and sources
  const extraIds = fs.readdirSync(path.join(dir, 'extra')).filter(f => f.endsWith('.json') && !f.includes('-')).map(f => f.slice(0, -5));
  for (const s of extraIds.filter(x => x !== 'gharib')) {
    await page.goto(base + '#' + s);
    // the first visible link (on the map, pins open a card instead of the entry)
    // التفسير الموضوعي lists topics first: open the first one
    await page.waitForSelector(`#extra a[href^="#${s}/"]`);
    // أسئلة تدبّرية lists questions first, the same way
    for (const k of ['t', 'q']) if (await page.locator(`#extra a[href^="#${s}/${k}/"]`).count()) { await page.locator(`#extra a[href^="#${s}/${k}/"]`).first().click(); await page.waitForSelector('#extra .md-road'); break; }
    const link = page.locator(`#extra a[href^="#${s}/e/"]:not(.x-pin):not(.sr-dot):visible`).first();
    await link.waitFor(); await link.click();
    await page.waitForSelector('#extra .x-entry').catch(e => { throw new Error(s + ' at ' + page.url() + ': ' + e.message); });
    if (await page.$('#uReveal')) await page.click('#uReveal');
    await page.waitForSelector('#extra .x-body p').catch(e => { throw new Error(s + ' at ' + page.url() + ': ' + e.message); });
    assert.ok((await page.$$eval('#extra .x-src-q', l => l.length)) >= 1, s + ': source quotes shown');
  }
  await shot(page, '30-extra-entry');

  // رحلة ختمة: make a plan, open today's portion (real mushaf pages), mark it read
  await page.goto(base + '#khatma/new');
  await page.click('#khGo');
  await page.waitForFunction(() => location.hash === '#khatma');
  await page.click('#extra a[href="#khatma/read"]');
  await page.waitForSelector('#extra .kh-page .kh-text');
  assert.ok((await page.textContent('#extra .kh-page')).includes('الْحَمْدُ'), 'the first portion starts with al-Fatiha');
  await shot(page, '31-khatma-read');
  // خمّن الختام: a round shows a verse without its ending, and a guess opens the why
  await page.goto(base + '#khawatim/play');
  await page.click('#kwG1 .kw-opts button');
  await page.waitForSelector('#kwAfter:not([hidden])');
  assert.ok(await page.$('#kwG1 .kw-opts button.the'), 'the right ending is shown after a guess');
  await shot(page, '32-khawatim-play');
  // أسئلة تدبّرية: a question's road, a step opens behind «فكّر قبل ما تكمل», and a question's inventory filters by tag
  if (extraIds.includes('asila')) {
    await page.goto(base + '#asila'); await page.click('#extra .tq-tile');
    await page.waitForSelector('#extra .tq-road a'); await page.click('#extra .tq-road li:last-child a');
    await page.waitForSelector('#extra .x-entry.tq-closed #tqOpen');
    await page.fill('#tqNote', 'جوابي قبل ما أقرأ'); await page.click('#tqOpen');
    await page.waitForSelector('#extra .x-entry:not(.tq-closed) .tq-you');
    assert.ok((await page.textContent('#tqMine')).includes('جوابي'), 'what you wrote comes back under «وأنت؟»');
    await shot(page, '33-asila-step');
    const j = await page.$('#extra a[href^="#asila/j/"]');
    if (j) { await j.click(); await page.waitForSelector('#extra .tq-v'); const n = await page.$$eval('#extra .tq-v', l => l.length);
      await page.click('#extra .tq-tags button[data-c="0"]'); const m = await page.$$eval('#extra .tq-v:not([hidden])', l => l.length);
      assert.ok(m > 0 && m <= n, 'a tag filters the inventory'); await shot(page, '34-asila-jard'); }
  }
  // الوعود الربانية: the count, the sealed «وعد اليوم», a promise's pact opens, the inventory filters, and the method page
  if (extraIds.includes('wuud')) {
    await page.goto(base + '#wuud'); await page.waitForSelector('#extra .wd-count .wd-bar');
    await page.click('#wdSeal'); await page.waitForSelector('#wdEnv.open');
    await shot(page, '35-wuud-home');
    await page.click('#extra a.wd-card[href^="#wuud/e/"]:not([href*="/fahm-"])'); await page.waitForSelector('#wdPactSeal');
    await page.click('#wdPactSeal'); await page.waitForSelector('#wdPact.open');
    assert.ok(await page.$('#extra .wd-amal input'), 'a promise has small steps to try today');
    await shot(page, '36-wuud-entry');
    await page.goto(base + '#wuud/j'); await page.waitForSelector('#extra .wd-v');
    const n = await page.$$eval('#extra .wd-v', l => l.length);
    await page.click('#wdLafz'); await page.waitForTimeout(200);
    const m = await page.$$eval('#extra .wd-v', l => l.length);
    assert.ok(m > 0 && m <= n, 'the «وعد» switch filters the inventory'); await shot(page, '37-wuud-jard');
    await page.goto(base + '#wuud/m'); await page.waitForSelector('#extra .wd-m');
  }
  // خطوات الشيطان: the enemy's file and the staircase, an entry with «وين تشوفها اليوم» and «سكّر الباب», the inventory filters
  if (extraIds.includes('khutuwat')) {
    await page.goto(base + '#khutuwat'); await page.waitForSelector('#extra .kh-file dl a');
    assert.ok(await page.$('#extra .kh-stairs .kh-step'), 'his tools show as a staircase');
    await shot(page, '38-khutuwat-home');
    await page.click('#extra .kh-stairs a.kh-step'); await page.waitForSelector('#extra .kh-alan');
    assert.ok(await page.$('#extra .kh-ilaj input'), 'an entry has small steps that close the door');
    await shot(page, '39-khutuwat-entry');
    if (await page.$('#extra a[href="#khutuwat/j"]')) {
      await page.goto(base + '#khutuwat/j'); await page.waitForSelector('#extra .kh-v');
      const n = await page.$$eval('#extra .kh-v', l => l.length);
      await page.click('#extra .kh-tags button[data-side="khutuwat"]'); await page.waitForSelector('#extra .kh-chips button');
      await page.click('#extra .kh-chips button'); await page.waitForTimeout(200);
      const m = await page.$$eval('#extra .kh-v', l => l.length);
      assert.ok(m > 0 && m <= n, 'a side and a tool filter the inventory'); await shot(page, '40-khutuwat-jard');
      await page.goto(base + '#khutuwat/m'); await page.waitForSelector('#extra .kh-m');
    }
  }
  // الرد على الشبهات: the four steps, the questioner chips, an entry with the doubt, «فكّر» and «إذا سألك أحد», every doubt
  if (extraIds.includes('shubuhat')) {
    await page.goto(base + '#shubuhat'); await page.waitForSelector('#extra .sh-steps li');
    const all = await page.$$eval('#extra .sh-card:not([hidden])', l => l.length);
    if (await page.$('#extra .sh-pick button[data-w="nasrani"]')) { await page.click('#extra .sh-pick button[data-w="nasrani"]');
      const some = await page.$$eval('#extra .sh-card:not([hidden])', l => l.length); assert.ok(some > 0 && some < all, 'a questioner chip narrows the shelves'); await page.click('#extra .sh-pick button[data-w=""]'); }
    await shot(page, '41-shubuhat-home');
    await page.click('#extra .sh-shelf[data-g="dakhil"] a.sh-card'); await page.waitForSelector('#extra .sh-qawl');
    assert.ok(await page.$('#extra .sh-fakkir') && await page.$('#extra .sh-jawab'), 'an entry has «فكّر» and «إذا سألك أحد»');
    await shot(page, '42-shubuhat-entry');
    {
      await page.goto(base + '#shubuhat/j'); await page.waitForSelector('#extra .sh-row');
      await page.fill('#shQ', 'الصلاة'); await page.waitForTimeout(300);
      assert.ok(await page.$$eval('#extra .sh-row', l => l.length) > 0, 'a word finds a doubt'); await shot(page, '43-shubuhat-jard');
    }
  }
  // خُلِقَ الإنسان: the films row and shelves, a trait entry with its scene, cure and مرآتي (kept on the device), the map, a film, the inventory
  if (extraIds.includes('insan')) {
    await page.goto(base + '#insan'); await page.waitForSelector('#extra .in-card');
    await shot(page, '44-insan-home');
    await page.click('#extra .in-cards.tr a.in-card'); await page.waitForSelector('#extra .in-mawqif');
    assert.ok(await page.$('#extra .in-imsak li') && await page.$('#extra .in-ghayrak') && await page.$('#extra .in-tr'), 'a trait entry has its scene, its cure, and its virtue');
    await page.click('#extra .in-mir-o button'); await page.waitForTimeout(200);
    assert.ok(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('qisas-insan-mir') || '{}')).length === 1), 'مرآتي is kept on the device');
    await shot(page, '45-insan-entry');
    await page.goto(base + '#insan/m'); await page.waitForSelector('#extra .in-map-r');
    if (await page.$('#extra .in-fcard')) { await page.goto(base + '#insan/f/ajul'); await page.waitForSelector('#extra .in-cap.in'); await shot(page, '46-insan-film');
      // A tap on the left of the picture goes to the next shot, on the right back to the one before; the scene has a share button.
      const lit = () => page.$$eval('.in-bar i.on', l => l.length), tap = async f => { const b = await page.$eval('#inStage', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); await page.mouse.click(b[0] + b[2] * f, b[1] + b[3] * .5); await page.waitForTimeout(150); };
      const n0 = await lit(); await tap(.12); assert.strictEqual(await lit(), n0 + 1, 'a tap on the left moves to the next shot');
      await tap(.12); await tap(.88); assert.strictEqual(await lit(), n0 + 1, 'a tap on the right goes back one shot');
      assert.ok(await page.isVisible('#inTopShare'), 'the scene has a share button'); }
    await page.goto(base + '#insan/j'); await page.waitForSelector('#extra .kh-v');
    const n = await page.$$eval('#extra .kh-v', l => l.length);
    await page.click('#extra .kh-tags button[data-k="ilaj"]'); await page.waitForTimeout(200);
    assert.ok(await page.$$eval('#extra .kh-v', l => l.length) > 0, 'a kind filters the inventory'); await shot(page, '47-insan-jard');
  }
  // فأتوا بسورة: the map of doors on the home, the entry of the challenge with its film, an entry with its scholars and wonders
  if (extraIds.includes('ijaz')) {
    await page.goto(base + '#ijaz'); await page.waitForSelector('#extra .ij-card');
    assert.ok(await page.$$eval('#extra .ij-card-f', l => l.length) === 8, 'eight entries open with a scene');
    assert.ok(await page.$$eval('#extra .ij-doors li', l => l.length) >= 8, 'the doors of i\'jaz are on the home'); await shot(page, '48-ijaz-home');
    await page.goto(base + '#ijaz/e/tahaddi-daraj'); await page.waitForSelector('#extra #ijStage');
    await page.click('#ijGo'); await page.waitForSelector('#ijCap.on'); await page.waitForTimeout(6000); await shot(page, '49-ijaz-film');
    // Beats: left jumps ahead, right replays back to the one before; a share button sits on the scene.
    const done = () => page.$$eval('#ijBars i.done', l => l.length), tapI = async f => { const b = await page.$eval('#ijStage', e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }); await page.mouse.click(b[0] + b[2] * f, b[1] + b[3] * .5); await page.waitForTimeout(200); };
    const d0 = await done(); await tapI(.12); assert.strictEqual(await done(), d0 + 1, 'a tap on the left jumps to the next beat');
    await tapI(.88); assert.strictEqual(await done(), d0, 'a tap on the right goes back one beat');
    assert.ok(await page.isVisible('#ijShr') && await page.$('#ijShare'), 'the scene has a share button, and its end has «شارك»');
    await page.goto(base + '#ijaz/e/nazm'); await page.waitForSelector('#extra .ij-ulama');
    assert.ok(await page.$('#extra .ij-ant') && await page.$('#extra .ij-sh-row a'), 'an entry has «وش يعني لك» and its wonders'); await shot(page, '50-ijaz-entry');
  }
  // من كل مثل: the count and the elements on the home, an entry with «الصورة والمعنى», the inventory by element and by surah
  if (extraIds.includes('mathal')) {
    await page.goto(base + '#mathal'); await page.waitForSelector('#extra .mt-card');
    if (await page.$('#extra .mt-els-grid a')) {
      await shot(page, '44-mathal-home');
      await page.click('#extra .mt-els-grid a'); await page.waitForSelector('#extra .mt-v');
      assert.ok(await page.$$eval('#extra .mt-v', l => l.length) > 0, 'an element opens its parables');
      await page.goto(base + '#mathal/s/2'); await page.waitForSelector('#extra .mt-v');
      await page.goto(base + '#mathal/m'); await page.waitForSelector('#extra .mt-m');
    }
    await page.goto(base + '#mathal'); await page.waitForSelector('#extra .mt-card');
    await page.click('#extra .mt-card'); await page.waitForSelector('#extra .x-body');
    if (await page.$('#extra .mt-tab')) await shot(page, '45-mathal-entry');
    if (await page.$('#mtGo')) { await page.click('#mtGo'); await page.waitForTimeout(1500); assert.ok(await page.$eval('#mtCap', c => c.classList.contains('on')), 'the film plays with its caption'); }
  }
  if (extraIds.includes('akhira')) { await page.goto(base + '#akhira/ayat'); await page.waitForSelector('#extra blockquote, #extra .x-ay'); }
  if (extraIds.includes('places')) {
    await page.goto(base + '#places'); await page.waitForSelector('#xMap .x-pin');
    await page.click('#extra .x-region[data-r="1"]'); await page.waitForTimeout(700);
    await page.click('#xMap .x-pin[data-id="rihla"]'); await page.waitForSelector('#extra a[href^="#places/e/"]:not(.x-pin)');
    await shot(page, '31-places-map');
  }
  if (extraIds.includes('gharib')) {
    await page.goto(base + '#gharib'); await page.waitForSelector('#extra .x-qgo');
    await page.click('#extra .x-qgo'); await page.waitForSelector('#extra .x-opt');
    assert.strictEqual(await page.$$eval('#extra .x-opt', l => l.length), 4, 'four choices per word');
    await page.click('#extra .x-opt'); await page.waitForSelector('#extra .x-fb .x-src');
    await shot(page, '32-gharib-quiz');
  }

  // علوم القرآن: the hub of the sciences and the interactive pieces
  if (ulumHave.length) {
    await page.goto(base + '#sections/ulum'); await page.click('#secGrid a[href="#ulum"]');
    await page.waitForSelector('#extra .u-tile');
    assert.strictEqual(await page.$$eval('#extra .u-tile', l => l.length), ulumHave.length, 'one tile per science with content');
    await shot(page, '40-ulum-hub');
    const first = async s => { await page.goto(base + '#' + s); const l = page.locator(`#extra a[href^="#${s}/e/"]`).first(); await l.waitFor(); await l.click(); };
    if (ulumHave.includes('asbab')) {
      await first('asbab'); await page.waitForSelector('#extra .x-entry .u-scene');
      assert.ok(!(await page.isVisible('#extra .x-body p')), 'the story waits until you ask what came down');
      await page.click('#uReveal'); await page.waitForSelector('#extra .x-body p');
    }
    if (ulumHave.includes('mutashabih')) {
      await page.goto(base + '#mutashabih/play'); await page.waitForSelector('#extra .u-ask');
      await page.click('#extra .x-opt'); await page.waitForSelector('#extra .x-fb .u-pair');
      await shot(page, '41-mutashabih-quiz');
    }
    if (ulumHave.includes('makki')) { await page.goto(base + '#makki'); await page.waitForSelector('#extra .u-mosaic'); assert.strictEqual(await page.$$eval('#extra .u-mosaic a, #extra .u-mosaic button', l => l.length), 114); }
    if (ulumHave.includes('qiraat')) {
      await page.goto(base + '#qiraat'); const l = page.locator('#extra a[href^="#qiraat/e/"]').nth(5); await l.waitFor(); await l.click();
      if (await page.$('#extra .u-qr-seg')) { await page.click('#extra .u-qr-seg button[data-k="1"]'); await page.waitForSelector('#extra .u-qr-seg button[data-k="1"][aria-selected="true"]'); await shot(page, '42-qiraat'); }
    }
    if (ulumHave.includes('waqf')) {
      await page.goto(base + '#waqf'); const l = page.locator('#extra a[href^="#waqf/e/"]').nth(4); await l.waitFor(); await l.click();
      if (await page.$('#extra .u-stop')) { await page.click('#extra .u-stop'); await page.waitForSelector('#extra .u-stop.on'); await shot(page, '43-waqf'); }
    }
    if (ulumHave.includes('wujuh')) {
      await page.goto(base + '#wujuh'); const l = page.locator('#extra a[href^="#wujuh/e/"]').nth(3); await l.waitFor(); await l.click();
      if (await page.$('#extra .u-petal')) { await page.click('#extra .u-petal'); await page.waitForSelector('#extra .u-petal.on'); }
    }
  }

  // «احفظها صور»: a story and a section entry become ordered carousels: cover first, every slide drawn, no app name on them
  for (const r of ['al-fil', 'mawqif/e/huzn']) {
    // a story's button sits at its end (beside «شارك القصة»); other screens have it under the title
    const btn = r === 'al-fil' ? '#saveImgs' : '.cr-btn';
    await page.goto(base + '#' + r); await page.waitForSelector(r === 'al-fil' ? '#rBody p' : '.cr-btn');
    // (the paragraph written for readers coming from قريش stays out for someone who has not read it)
    if (r === 'al-fil') assert.strictEqual(await page.$eval('#rBody p.cond', el => el.hidden), true, 'the paragraph for readers of the story before is hidden');
    await page.click(btn); await page.waitForSelector('#crSheet [data-ca="save"]:not([disabled])', { timeout: 60000 });
    const n = await page.locator('#crStrip img').count();
    assert.ok(n >= 3, r + ': carousel has its slides (' + n + ')');
    await shot(page, '49-carousel-' + r.replace(/\W/g, '-'));
    if (r !== 'al-fil') {
      // «أختار بنفسي»: a picture taken off leaves the count; «مختصر»: four pictures at most; «شاركها نص»: the text with its link
      await page.click('#crSheet [data-cm="pick"]'); await page.click('#crSheet .cr-pick >> nth=0');
      assert.match(await page.textContent('#crSheet [data-ca="save"]'), new RegExp('\\(' + (n - 1).toLocaleString('ar-EG') + '\\)'), 'one picture left out');
      await page.click('#crSheet [data-cm="short"]'); await page.waitForSelector('#crSheet [data-ca="save"]:not([disabled])', { timeout: 60000 });
      const ns = await page.locator('#crStrip img').count();
      assert.ok(ns >= 2 && ns <= 4, 'short version: 2 to 4 pictures (' + ns + ')');
      await page.evaluate(() => { navigator.share = undefined; });
      await page.click('#crSheet [data-ca="text"]');
      const txt = await page.evaluate(() => navigator.clipboard.readText()), here = page.url();
      assert.ok(txt.includes(here) && txt.length > 80, 'text share has the content and the link');
    }
    await page.click('[data-ca="close"]');
  }
  // «هويتي»: a visitor's logo, name and colours go on the carousel and the cards, and stay on this device only
  {
    const LOGO = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAMgAAADICAYAAACtWK6eAAAFB0lEQVR42u3dy1EsMRBE0WkFJrDGEYIlZmAdZrAkcIQ1PoADfAYYqT461wCCJ9WdzOp+wOkEAAAAAABScDiCdbw+3r5f6mvdPLy4O4LsLQF5CEIG0hCEEIQhCCnIQhBSkIUgpABZCEIMohCEFGQhCDGIQhBiEIUgxCAKQYhBlDIMcsD5b5AgxJAmBCEGUVQscqhdBCEHSVQsB43qlWuQA+6xgSDkIImKRQyVS4KQA3XueTg0uO9igpCDJHaQTeW4e7r+99d4vn+zk+woSCc5LiHCzuJkkeQgR10huguTQZKDHL2k6CZLtCQHOfpK0UWWSEkOcuwhRXVZoiQ5yLGnGBVFiZDkIMfeYlQTZbUkBzmIUU2UlZIc5CBGRVFWSTLIQY6K57Nqnq5cPM49q+7/xSUsQbKlBzl6nNuKuTp2koMYPXeTmfvIIAeqn+fMORsuE841oGJlSA9i7FW5ZlStQQ50Oe8ZczfIAZJstIOQw/mnFSQ6PchBkkvP4XApcB8LBIlMD3KQZNY8DnKAJE0rFjncU/qKFZUe5CDJivkcrg6YJIj0QPcUGQ4Z7m+CIBHpQQ6SrJ5XOwhwaUGkB3ZJkeEw4V5VLGCNIKvrlfSQIpE1azg8uOcLCeKPa6IDv5njtAkiPaSIJR3osqSvrFfSQ4pkqVkSBKgkiPSQIuUE8fQKHTlnrlMliPRAtjmwgwD/EUS9ws41K02CqFfIOA8qFkAQYIIgq/YP9QqRc/HdnEsQQMUCigqiXiHzfEgQ4C+CeEGInfhq3iUIkLVi2T+QfU4kCEAQgCAAQYBwQTzixY58NvdhCeIJFirMi4oFEAQgCEAQgCAAQQCCAAQBCAIQBABBAIIABAEIAhAEIAhAkLN4vn9z+kg/L58KcvPwcrgS7MZnc69iAXYQgCAAQYBtBPEkC9nnRIIAfxHEo17sxFfzLkGAzBXLHoLM8yFBAIIAEwRZtairWYici+/mXIIAKhZQXBA1Cxnn4UdBvDBEZ36abxULqCKImoVsc3CWIGoWdqxXKSuWFJEeKhbQbQdZWbOkiPTIUK8kCFBVECkiPcoJ4mkWOvCbOU5dsaSI9ChXsVanCEnIEZUelnSggyBSRHqUEiRiWScJOVbXKxULmCWIFEH39CiZICQhR5klPerFIUnIsWpO7SDATEGkCLqmR/kEIYl7Sp8gkSlCEnLMnsuR6ZshCTmyzeNwGXAfiwSJ/nkRkpDj0nM4XA6c/0JBMvzUIUn2PfdLz9+o8E2ShBxRczd1kF8fb98zXN7d07UJbv5BNOtDebhEONcgQTL9FhSS9D3PmXO2ZICzVC2Vq98HzewP4dHhHyFNyDGLq90vW5r4QEmxpGf9rYzSpOb5rJqn5UObbR+xm9T74Fj5YRvyqZ5Zkt1FyZ6oq5tIWO3JLsluolSomhE1PXQvqCBJd1Gq7GBRO2z44lxFkk6yVHswEfmAJ8WTpWqSVJSl6tO66KefaR69VpUksyzVH2FneDWQ6t1EdUmihen0TifLe7N0L+86STJLnO4vNzO9VE75dru7JKghx+mU9OdB/LFQchCEJChw38OhwT0X20HsJcSQINKEHAUYDhXusUHFUrmIIUGkCTkI4tDJUYc2A6ZyEYMgRCGGiuVynL8EkSbEIAhRiEEQohCDIETBnjve9gstWUhBEKIQgyBkIQVByEIKgpCFFAQhDCEIQhoyEAQB8pAAAAAAAPrxAdWywWjT3ZYDAAAAAElFTkSuQmCC', 'base64');
    await page.goto(base + '#al-fil'); await page.waitForSelector('#rBody p');
    await page.click('#saveImgs'); await page.waitForSelector('#crSheet [data-ca="save"]:not([disabled])', { timeout: 60000 });
    await page.click('#crSheet .hw > summary');
    await page.setInputFiles('#crSheet input[data-hw-file]', { name: 'logo.png', mimeType: 'image/png', buffer: LOGO });
    await page.waitForSelector('#crSheet .hw-prev img');
    await page.fill('#hwHandle', '@test.account'); await page.press('#hwHandle', 'Enter');
    await page.waitForSelector('#crSheet [data-hw-pal="3"]'); await page.click('#crSheet [data-hw-pal="3"]');
    await page.waitForSelector('#crSheet [data-ca="save"]:not([disabled])', { timeout: 60000 });
    const hw = await page.evaluate(() => JSON.parse(localStorage.getItem('qisas-hawiya')));
    assert.ok(hw.on && hw.logo.startsWith('data:image/png') && hw.handle === '@test.account' && hw.pal, 'identity saved on the device');
    assert.ok(await page.locator('#crStrip img').count() >= 3, 'carousel redrawn with the identity');
    await shot(page, '49-hawiya-carousel');
    await page.click('[data-ca="close"]');
    // A verse's «بطاقة» opens the verse with its explanation as a carousel; «الآية بس» gives the one-picture card
    await page.goto(base + '#yunus-p221'); await page.waitForSelector('#rBody p.ayah .sh-mk');
    await page.click('#rBody p.ayah .sh-mk'); await page.waitForSelector('#crSheet [data-ca="save"]:not([disabled])', { timeout: 60000 });
    assert.strictEqual(await page.getAttribute('#crSheet [data-ct="0"]', 'aria-selected'), 'true');
    assert.match(await page.textContent('#crSheet .sh-k'), /الآية مع شرحها/);
    const vn = await page.locator('#crStrip img').count();
    assert.ok(vn >= 3, 'verse + explanation carousel has its slides (' + vn + ')');
    await shot(page, '49-verse-explained');
    await page.click('#crSheet [data-cm="short"]'); await page.waitForSelector('#crSheet [data-ca="save"]:not([disabled])', { timeout: 60000 });
    assert.ok(await page.locator('#crStrip img').count() <= 4, 'the X version has four pictures at most');
    await page.click('#crSheet [data-ct="1"]'); await page.waitForSelector('#shPrev canvas', { timeout: 30000 });
    assert.strictEqual(await page.getAttribute('#shSheet [data-tab="1"]', 'aria-selected'), 'true');
    await page.keyboard.press('Escape');
    await page.goto(base + '#ad-duha'); await page.waitForSelector('#rBody p.ayah .sh-mk');
    await page.click('#rBody p.ayah .sh-mk'); await page.waitForSelector('#crSheet [data-ct="1"]', { timeout: 30000 });
    await page.click('#crSheet [data-ct="1"]'); await page.waitForSelector('#shPrev canvas', { timeout: 30000 });
    await page.waitForSelector('#shSheet [data-hw-pos="tl"]', { state: 'attached' });
    await page.evaluate(() => document.querySelector('#shSheet .hw').open = true);
    await page.click('#shSheet [data-hw-pos="tl"]'); await page.waitForSelector('#shPrev canvas');
    await shot(page, '49-hawiya-card');
    await page.click('#shSheet [data-hw-on="0"]');
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('qisas-hawiya')).on), false, 'identity can be turned off');
    await page.keyboard.press('Escape');
  }
  // Visitor journey: today's session, the notebook and the map
  await page.goto(base + '#jalsa'); await page.waitForSelector('#rihla .rh-fig');
  await shot(page, '50-jalsa');
  await page.goto(base + '#daftar'); await page.waitForSelector('#rihla .rh-notes, #rihla .rh-empty');
  await page.goto(base + '#khareeta'); await page.waitForSelector('#rihla .rh-head');
  // Teacher mode: lesson list, a lesson plan, screen mode, the team quiz, a worksheet and the term plan
  await page.goto(base + '#teacher'); await page.waitForSelector('#teacher a[href="#teacher/l/78"]');
  assert.strictEqual(await page.locator('#teacher a[href^="#teacher/l/"]').count() >= 37, true, 'all 37 lessons listed');
  await page.goto(base + '#teacher/l/114'); await page.waitForSelector('#teacher .tc-words', { state: 'attached' });
  await page.goto(base + '#teacher/show/114'); await page.waitForSelector('.tv-s');
  await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(300);
  await page.goto(base + '#teacher/quiz/114'); await page.waitForSelector('.qz-opts');
  await page.goto(base + '#teacher/print/114/work'); await page.waitForSelector('.pp-wrap');
  await page.goto(base + '#teacher/plan'); await page.waitForSelector('#teacher .tc-week');
  await shot(page, '51-teacher-plan');
  // Teacher account: sign up (recovery code shown once), a kit with a hidden part and an own card, a class a student joins
  await page.goto(base + '#teacher/me'); await page.waitForSelector('#clAuth');
  await page.fill('#clAuth [name=email]', 'teacher@school.test'); await page.fill('#clAuth [name=password]', 'long enough pw');
  await page.click('#clAuth button.primary'); await page.waitForSelector('.cl-code');
  await page.check('#clSaved'); await page.click('#clGo'); await page.waitForSelector('#clNewClass');
  await page.goto(base + '#teacher/kit/new/105'); await page.waitForSelector('.cl-parts');
  await page.click('.cl-part[data-id="events"] [data-hide]'); await page.click('#kAdd');
  await page.fill('.cl-part.own [data-t]', 'نشاط رسم'); await page.click('#kSave'); await page.waitForSelector('#kShare');
  const kitId = page.url().split('/kit/')[1];
  await page.goto(base + '#teacher/use/' + kitId); await page.waitForSelector('#teacher .tc-seg.c-own');
  assert.strictEqual(await page.locator('#teacher .tc-seg').count(), 7, 'one part hidden, one of the teacher\'s added');
  await page.goto(base + '#teacher/class/new/105'); await page.waitForSelector('#clCN'); await page.click('#clCN button'); await page.waitForSelector('.cl-big');
  const classCode = (await page.textContent('.cl-big')).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
  const sctx = await browser.newContext({ ...devices['iPhone 13'] }); const sp = await sctx.newPage();
  sp.on('pageerror', e => errors.push('student: ' + e.message));
  await sp.goto(base + '#fasl/' + classCode); await sp.waitForSelector('#clJoin');
  await sp.fill('#clJoin [name=nick]', 'نورة'); await sp.click('#clJoin button'); await sp.waitForSelector('#clWrite');
  await sp.fill('#clWrite textarea', 'فكرة من الطالب'); await sp.click('#clWrite button'); await sp.waitForSelector('.cl-entry.mine');
  await sctx.close();
  await page.waitForSelector('.cl-entry', { timeout: 12000 });
  await shot(page, '52-teacher-class');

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
  await lp.waitForSelector('#rBody p');
  await lc.close(); locked.close();

  // From the Codex review (2026-12-01): keyboard, search and language fixes, on a desktop-sized screen too
  {
    const dc = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dp = await dc.newPage();
    dp.on('pageerror', e => errors.push(e.message));
    await dp.goto(base + '#ad-duha'); await dp.waitForSelector('#rBody p');
    // settings: focus goes in, Tab stays inside, Esc brings it back to «Aa»
    await dp.focus('#aa'); await dp.keyboard.press('Enter');
    await dp.waitForSelector('#sheet:not([hidden])');
    assert.strictEqual(await dp.evaluate(() => document.activeElement.id), 'sheetX', 'focus moves into the settings');
    for (let i = 0; i < 12; i++) await dp.keyboard.press('Tab');
    assert.ok(await dp.evaluate(() => document.getElementById('sheet').contains(document.activeElement)), 'Tab stays inside the settings');
    await dp.keyboard.press('Escape');
    assert.strictEqual(await dp.evaluate(() => document.activeElement.id), 'aa', 'focus returns to Aa');
    // on a computer the share button opens a card: the story's own address and a code to scan with the phone
    await dp.click('#topLink'); await dp.waitForSelector('#linkPop svg');
    assert.strictEqual(await dp.textContent('#linkPop .link-url'), base + 's/ad-duha');
    await dp.keyboard.press('Escape');
    assert.ok(!(await dp.$('#linkPop')), 'Esc closes the link card');
    assert.strictEqual(await dp.evaluate(() => document.activeElement.id), 'topLink', 'and the focus returns to its button');
    // the language switch keeps the story
    await dp.click('#aa'); await dp.click('#sheet .lang-sw');
    await dp.waitForURL(/\/en\/index\.html#ad-duha$/); await dp.waitForSelector('#rBody p');
    assert.strictEqual(await dp.evaluate(() => document.documentElement.lang), 'en');
    // "/en/" itself is the English edition
    await dp.goto(base + '/en/'); await dp.waitForSelector('#home:not([hidden]), #rBody p');
    assert.strictEqual(await dp.evaluate(() => document.documentElement.lang), 'en', '/en/ serves English');
    // English API calls reach the server and get JSON
    assert.strictEqual(await dp.evaluate(() => fetch('/api/notes').then(r => r.headers.get('Content-Type'))).then(t => /json/.test(t)), true);
    // a filter chip keeps the keyboard focus; clearing the search leaves no old results behind
    await dp.goto(base + '#library'); await dp.waitForSelector('#chips .chip');
    await dp.focus('#chips .chip:nth-child(2)'); await dp.keyboard.press('Enter');
    assert.ok(await dp.evaluate(() => document.activeElement.classList.contains('chip')), 'focus stays on the chip');
    await dp.fill('#q', 'موسى'); await dp.fill('#q', ''); await dp.waitForTimeout(800);
    assert.strictEqual(await dp.$$eval('#qAll .qa-row', l => l.length), 0, 'no results for an empty box');
    await dc.close();
  }
  // Phones: a long episode has its contents folded under the title
  await page.goto(base + '#al-baqarah-1'); await page.waitForSelector('#rBody p');
  if (await page.$$eval('#rBody h2, #rBody h3', l => l.length) >= 3) {
    await page.click('#tocM summary');
    assert.ok(await page.$eval('#tocM a', a => a.offsetParent !== null), 'phone contents list opens');
  }

  // A story's own address, as a visitor who was sent the link (a real browser, so it is counted: no automation flag)
  {
    const vc = await browser.newContext({ ...devices['iPhone 13'] });
    await vc.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const vp = await vc.newPage();
    vp.on('pageerror', e => errors.push(e.message));
    await vp.goto(base + 's/quraysh');
    await vp.waitForSelector('#rBody p');
    assert.strictEqual(vp.url(), base + '#quraysh', 'inside, the app keeps its own kind of address');
    assert.strictEqual(await vp.textContent('#rTitle'), 'قريش');
    assert.ok(await vp.isVisible('#hi'));
    // the page itself carries the story's preview for WhatsApp and the others
    const head = await vp.evaluate(() => fetch('/s/quraysh').then(r => r.text()).then(t => t.slice(0, 6000)));
    assert.match(head, /property="og:title" content="قصة سورة قريش"/);
    assert.match(head, /property="og:image" content="[^"]+\/og\/106\.jpg"/);
    const counted = vp.waitForResponse(r => r.url().endsWith('/api/count') && /"done"/.test(r.request().postData() || ''));
    await vp.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await vp.waitForFunction(() => document.getElementById('after').classList.contains('done'));
    assert.strictEqual((await counted).status(), 204, 'the start and the finish are counted while the page is open');
    // the next story (الفيل) has a paragraph for exactly this reader, who has just come from قريش
    await vp.click('#aNext');
    await vp.waitForFunction(() => document.getElementById('rTitle').textContent === 'الفيل');
    await vp.waitForSelector('#rBody p.cond');
    assert.strictEqual(await vp.$eval('#rBody p.cond', el => el.hidden), false, 'the paragraph for readers of the story before shows');
    // ركن الصغار has its own address too
    await vp.goto(base + 'kids'); await vp.waitForSelector('#kids .k-home');
    assert.strictEqual(vp.url(), base + '#kids');
    // the anonymous count: one new visitor who came in on a story, started it and finished it. Nothing names the device.
    await vp.waitForTimeout(1200);
    const rows = db.raw.prepare('SELECT ev, k, n FROM counts ORDER BY ev, k').all().map(r => `${r.ev} ${r.k} ${r.n}`);
    assert.deepStrictEqual(rows, ['day new:story 1', 'done quraysh 1', 'read quraysh 1'], 'counted: ' + rows.join(', '));
    assert.deepStrictEqual(await vp.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('qisas-count'))).sort()), ['f', 'l']);
    assert.strictEqual((await vc.cookies()).length, 0, 'no cookie');
    // #nocount takes a device out of the count, and leaves the reader on the page they were on
    await vp.goto(base + '#nocount');
    await vp.waitForFunction(() => localStorage.getItem('qisas-nocount') === '1');
    assert.strictEqual(vp.url(), base + '#kids');
    assert.ok(await vp.isVisible('#kids .k-home'));
    await vc.close();
  }

  // Sections the admin switches off in the control panel (here ركن الصغار and وضع المعلم) leave the whole app: home,
  // the sections screen, search, their lines on «من نحن» and the privacy page. An old link only says the section is
  // not available, without its name, in both editions.
  {
    await server.kv.put('site', JSON.stringify({ v: 2, sections: { kids: { s: 'off' }, teacher: { s: 'off' } } }));
    await new Promise(r => setTimeout(r, 5200)); // the Worker reads its settings again after a few seconds
    const oc = await browser.newContext({ ...devices['iPhone 13'] });
    const op = await oc.newPage();
    op.on('pageerror', e => errors.push(e.message));
    const gone = async (h, title) => {
      await op.goto(base + h);
      await op.waitForSelector('#soon .site-soonpage h1');
      assert.strictEqual(await op.textContent('#soon h1'), title, h);
      assert.ok(!/الصغار|المعلم|Kids|Teacher/.test(await op.textContent('#soon')), h + ': the page does not name the section');
    };
    await op.goto(base + '#home'); await op.waitForSelector('#home:not([hidden])');
    assert.ok(await op.isHidden('#home .home-more a[href="#kids"]'), 'no door to ركن الصغار on home');
    await op.goto(base + '#sections'); await op.waitForSelector('#secGrid .door');
    assert.strictEqual(await op.locator('#secGrid a[href="#sections/sighar"]').count(), 0, 'the door «للصغار والمعلمين» is gone');
    assert.ok(!/ركن الصغار|وضع المعلم/.test(await op.textContent('#secGrid')), 'neither section is named on the sections screen');
    await op.goto(base + '#home'); await op.waitForSelector('#home:not([hidden])');
    await op.goto(base + '#sections/sighar'); await op.waitForSelector('#sections:not([hidden]) #secGrid .door');
    assert.strictEqual(await op.textContent('#sections .h-title'), 'الأقسام', 'the old address of their door shows the list of doors');
    assert.ok(!/للصغار والمعلمين/.test(await op.textContent('#sections')), 'and does not name the door');
    await op.goto(base + '#library');
    for (const q of ['الصغار', 'المعلم']) {
      await op.fill('#q', q);
      assert.strictEqual(await op.locator('#qAll a[href="#kids"], #qAll a[href="#teacher"]').count(), 0, `search for «${q}» does not find them`);
    }
    await gone('#kids', 'هذا القسم غير متاح حاليًا');
    await gone('#kids/k-105-al-fil', 'هذا القسم غير متاح حاليًا');
    await gone('#teacher/l/114', 'هذا القسم غير متاح حاليًا');
    await gone('#fasl/123456', 'هذا القسم غير متاح حاليًا');
    await gone('kids', 'هذا القسم غير متاح حاليًا');
    assert.strictEqual(op.url(), base + '#kids', '/kids leads into the app');
    await op.goto(base + '#about'); await op.waitForSelector('#site .site-body ul');
    assert.strictEqual(await op.locator('#site [data-sec]:visible').count(), 0, 'their lines on «من نحن» are hidden');
    assert.ok(await op.isVisible('#site .site-body li >> nth=0'), 'the other lines stay');
    await op.goto(base + '#privacy'); await op.waitForFunction(() => document.querySelector('#site h1').textContent === 'سياسة الخصوصية');
    assert.ok(!/وضع المعلم|حساب معلم|ركن الصغار/.test(await op.$eval('#site .site-body', el => el.innerText)), 'the privacy page no longer speaks of them');
    assert.match(await op.$eval('#site .site-body', el => el.innerText), /تبي نمسح رسالة أرسلتها لنا؟/, 'and its sentences still read whole');
    await op.goto(base + 'en/index.html#about'); await op.waitForSelector('#site .site-body ul');
    assert.strictEqual(await op.locator('#site [data-sec]:visible').count(), 0, 'English «About» too');
    await gone('en/index.html#teacher', 'This section is not available right now');
    await oc.close();
    await server.kv.delete('site');
  }

  const real = errors.filter(e => !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e));
  assert.deepStrictEqual(real, [], 'no page errors');
  await browser.close(); server.close();
  console.log('e2e ok');
})().catch(e => { console.error(e); process.exit(1); });
