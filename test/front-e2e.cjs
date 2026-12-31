// Browser check of the app: the mushaf is its only place, and everything else opens over the page, in its window or its index.
// Usage: node test/front-e2e.cjs dist [part]. The parts run side by side, each with a server and a visitor of its own.
const { chromium, devices } = require('playwright');
const path = require('path');
const assert = require('assert');
const dir = path.resolve(process.argv[2] || 'dist'), only = process.argv[3];
const PHONE = { ...devices['iPhone 13'], deviceScaleFactor: 1 };
const wait = (p, ms = 700) => p.waitForTimeout(ms);
const hash = p => p.evaluate(() => decodeURIComponent(location.hash));
const until = (p, f, arg, what) => p.waitForFunction(f, arg, { timeout: 12000 }).catch(async e => { throw new Error((what || String(f)) + ' at ' + await hash(p)); });
// an ayah's explanation is open over the page / a layer (an entry, a story, the search) is open over it
const popped = p => until(p, () => { const q = document.querySelector('#mpPop'); return q && !q.hidden && document.querySelector('#mpTxt').textContent.length > 60; }, null, 'the explanation is open');
const layer = p => until(p, () => { const q = document.querySelector('#mpPop.ly'); return q && !q.hidden && history.state.ly && document.querySelector('#mpLy').textContent.length > 40; }, null, 'a layer is open');
const closed = p => until(p, () => document.querySelector('.mp-ln') && document.querySelector('#mpPop').hidden && !document.querySelector('.sheet.on'), null, 'only the page');
// a screen by its own address: it opens over a page, so the address becomes the page's
const lyIs = (p, h, what) => until(p, h => history.state && history.state.ly === h && document.querySelector('#mpPop.ly') && /^#m\d/.test(location.hash), h, what || h + ' opens over the page');
const sheet = (p, sh) => until(p, sh => document.querySelector('.sheet.on') && history.state && history.state.sh === sh, sh, 'the index is at ' + sh);

const PARTS = {
  // the reading journey: the page, the explanation, its sources, what else speaks of the ayah, and the way back
  async mushaf({ visit, base }) {
    const p = await visit();
    await p.goto(base); await p.waitForSelector('.mp-ln');
    assert.strictEqual(await hash(p), '#m1', 'a first visit opens on the mushaf');
    await closed(p);
    await p.goto(base + '#m545'); await until(p, () => document.querySelectorAll('.mp-ln').length >= 13);
    await wait(p, 400);
    // a long press on an ayah
    const box = await p.locator('.mp-ln .w').nth(40).boundingBox(), cd = await p.context().newCDPSession(p), at = [{ x: box.x + 5, y: box.y + box.height / 2 }];
    await cd.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at }); await wait(p, 480);
    await cd.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await popped(p); await wait(p, 500);
    assert.match(await hash(p), /^#m545-5[89]-\d+$/, 'the ayah has an address of its own');
    await p.click('#mpX'); await closed(p); assert.strictEqual(await hash(p), '#m545', '✕ is the page again');
    await p.goto(base + '#m545-58-22'); await popped(p);
    await p.click('#mpTxt a.sm'); await until(p, () => document.querySelector('#mpSrcs').open, null, 'a source opens in its place');
    assert.strictEqual(await hash(p), '#m545-58-22');
    // every page's sources close by saying its examples from today are ours: said once, under the last source of the ayah;
    // an ayah that cites nothing shows nothing new
    const ours = () => p.evaluate(() => ({ srcs: document.querySelectorAll('#mpSrcs li').length, line: [...document.querySelectorAll('#mpTxt .mp-own')].map(x => x.textContent), last: !!document.querySelector('#mpSrcs > ul + .mp-own:last-child'), quiet: [...document.querySelectorAll('#mpSrcs .mp-own')].every(x => parseFloat(getComputedStyle(x).fontSize) < parseFloat(getComputedStyle(document.querySelector('#mpSrcs li')).fontSize)), seen: document.querySelector('#mpTxt').innerText.includes('الأمثلة من حياتنا اليوم') }));
    // page 604 holds three surahs in one block: the line stands under the ayat of each of them
    for (const s of [112, 113, 114]) { await p.evaluate(() => document.querySelector('#mpTxt').insertAdjacentHTML('beforeend', '<i class="was"></i>')); await p.goto(base + `#m604-${s}-1`); await until(p, s => location.hash === `#m604-${s}-1` && document.querySelector('#mpSrcs') && document.querySelector('#mpTxt .mp-end') && !document.querySelector('#mpTxt .was'), s); const o = await ours(); assert.deepStrictEqual([o.srcs > 0, o.line.length, o.last], [true, 1, true], 'the closing line, once, under ' + s + ':1'); }
    await p.goto(base + '#m16-2-102'); await until(p, () => document.querySelector('#mpSrcs') && /سليمان/.test(document.querySelector('#mpTxt').textContent));
    assert.strictEqual((await ours()).seen, false, 'folded with the sources'); await p.click('#mpSrcs summary'); const page16 = await ours();
    assert.deepStrictEqual([page16.srcs > 1, page16.line, page16.last, page16.quiet, page16.seen], [true, ['الأمثلة من حياتنا اليوم من عندنا، وليست منقولة عن المفسرين.'], true, true, true], 'the closing line, once, after the last source, in smaller letters');
    await p.goto(base + '#m24-2-160'); await until(p, () => document.querySelector('#mpTxt .mp-end') && !document.querySelector('#mpSrcs')); assert.deepStrictEqual((await ours()).line, [], 'an ayah that cites no source has no closing line');
    await p.goto(base + '#m545-58-22'); await popped(p); await p.waitForSelector('#mpTxt .mp-li');
    await p.click('#mpTxt .mp-li'); await layer(p); assert.strictEqual(await hash(p), '#m545-58-22', 'an entry opens over the page');
    await p.goBack(); await popped(p); assert.ok(!(await p.$('#mpPop.ly')), 'one step back is the explanation');
    // the rest unfolds where it is, and an entry opened from an entry comes back a step at a time
    await p.goto(base + '#m42-2-255'); await popped(p); await p.waitForSelector('#mpTxt .mp-li');
    const few = await p.$$eval('#mpTxt .mp-li', l => l.filter(x => x.offsetHeight).length); await p.click('#mpTxt .mp-all');
    assert.ok(await p.$$eval('#mpTxt .mp-li', l => l.filter(x => x.offsetHeight).length) > few, 'all that speaks of the ayah'); assert.strictEqual(await p.evaluate(() => !!history.state.ly), false);
    await p.click('#mpTxt .mp-li >> nth=1'); await layer(p); const one = await p.evaluate(() => history.state.ly);
    await p.evaluate(() => MUSHAF.openLayer('sec-duas')); await p.click('#mpLy a.it >> nth=1'); await until(p, () => /^e-duas/.test(history.state.ly));
    await p.click('#mpBack'); await until(p, () => history.state.ly === 'sec-duas'); await p.click('#mpBack'); await until(p, x => history.state.ly === x, one); await p.click('#mpLy a.it, #mpLy .vs a, #mpLy a >> nth=0').catch(() => {}); await wait(p, 300);
    await p.click('#mpX'); await closed(p); assert.match(await hash(p), /^#m\d+$/, '✕ goes to the page however deep');
    // a coloured mark stays on the ayah
    await p.goto(base + '#m545-58-22'); await popped(p); await p.click('#mpMark'); await p.click('.mk-s >> nth=0'); await p.click('#mpX'); await closed(p);
    assert.ok(await p.$('.mp-mark.m0')); await p.reload(); await p.waitForSelector('.mp-mark.m0');
    // on a slow connection, «back» before the page of a linked ayah is drawn still leaves a drawn page, not an empty one
    const q = await visit(); await q.route('**/mushaf/l/*.json*', async r => { await new Promise(f => setTimeout(f, 1500)); await r.continue().catch(() => {}); });
    await q.goto(base + '#m72-3-167'); await q.waitForSelector('.mp-wait'); await q.goBack();
    await until(q, () => location.hash === '#m72' && document.querySelectorAll('.mp-ln').length >= 13, null, 'an early «back» draws the page');
    // no scores, streaks or badges anywhere
    assert.ok(!/سلسلة|نقاط|وسام|أوسمة|ختم اليوم|جواز/.test(await p.evaluate(() => document.body.innerText)));
  },

  async share({ visit, base }) {
    const p = await visit();
    await p.goto(base + '#m545-58-22'); await popped(p);
    await p.click('#mpShare'); await until(p, () => SHARE.isOpen(), null, 'the share picture opens');
    await until(p, () => { const c = document.querySelector('#mpShr canvas, #mpShr img'); return c && (c.naturalWidth || c.width) > 300; }, null, 'and is drawn');
    await p.goBack(); await until(p, () => !SHARE.isOpen()); await popped(p);
    assert.strictEqual(await hash(p), '#m545-58-22', 'back from the picture is the explanation');
    // the text under the ayah is the explanation as it is written: a short sentence in the middle is not dropped (4:23, «وبناتكم» ابنتك وحفيدتك.)
    // 55:16 has the words of 55:13 and stands on the same page: it opens with its own passage
    await p.goto(base + '#m531-55-16'); await until(p, () => location.hash === '#m531-55-16' && /صلصال/.test(document.querySelector('#mpTxt').textContent.replace(/[\u064b-\u0652]/g, '')) && !/إحدى وثلاثين/.test(document.querySelector('#mpTxt').textContent.replace(/[\u064b-\u0652]/g, '')));
    // so do 77:15 and 77:19, 84:2 and 84:5: each its own passage, and nothing of the other one
    for (const [id, its, not] of [['580-77-15', 'كلمة تهديد', 'قوم نوح'], ['580-77-19', 'قوم نوح', 'كلمة تهديد'], ['589-84-2', 'سورة الانشقاق', 'ما في بطنها'], ['589-84-5', 'ما في بطنها', 'سورة الانشقاق']])
      await until(p, ([id, its, not]) => { if (location.hash !== '#m' + id) { location.hash = '#m' + id; return false; } const t = document.querySelector('#mpTxt'), x = t.textContent.replace(/[\u064b-\u0652]/g, ''); return t.querySelector('.mp-end') && x.includes(its) && !x.includes(not); }, [id, its, not], id + ' opens with its own passage');
    // 14:2 and 14:3 share one passage, on a page whose first surah is another one: its heading opens both
    for (const a of [2, 3]) { await p.goto(base + '#m255-14-' + a); await until(p, () => /تتكلم الآيتان عن الكفار/.test(document.querySelector('#mpTxt').textContent)); assert.strictEqual(await p.evaluate(() => document.querySelector('#mpTxt').firstElementChild.className), 'mp-h', 'the heading stands over 14:' + a); }
    await p.goto(base + '#m81-4-23'); await until(p, () => /وحفيدتك/.test(document.querySelector('#mpTxt').textContent));
    await p.evaluate(() => { const draw = CanvasRenderingContext2D.prototype.fillText; window.drawn = []; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.drawn.push(t); return draw.call(this, t, ...a); }; });
    await p.click('#mpShare'); await until(p, () => SHARE.isOpen() && document.querySelector('#mpShr .mp-prev img'));
    assert.ok((await p.evaluate(() => window.drawn.join(' '))).includes('ابنتك وحفيدتك'), 'a short sentence stays in the picture');
    await p.goBack(); await until(p, () => !SHARE.isOpen());
    // and the story starts at its start: «في الليلة التي سبقت معركة أُحد» holds «سبق», which only opens nothing on the older pages (3:167)
    await p.goto(base + '#m72-3-167'); await until(p, () => /دعا رجل من الأنصار/.test(document.querySelector('#mpTxt').textContent));
    await p.evaluate(() => { window.drawn = []; });
    await p.click('#mpShare'); await until(p, () => SHARE.isOpen() && document.querySelector('#mpShr .mp-prev img'));
    assert.ok((await p.evaluate(() => window.drawn.join(' '))).includes('دعا رجل من الأنصار ابنه'), 'the first sentence of the story opens the picture');
    await p.goBack(); await until(p, () => !SHARE.isOpen());
    await p.goto(base + '#s-quraysh'); await p.waitForSelector('#mpLy .share-b');
    await p.evaluate(() => { navigator.share = undefined; });
    await p.$eval('.share-b', b => b.click()); await wait(p, 400);
    assert.match(await p.evaluate(() => navigator.clipboard.readText()), new RegExp(base + 's/quraysh$'), 'a story is shared by its own address');
  },

  // the index holds what belongs to no single ayah: its topics open in the window, and «back» finds the index as it was
  async topics({ visit, base }) {
    const p = await visit();
    await p.goto(base + '#m3'); await p.waitForSelector('.mp-ln'); await wait(p, 300); await p.evaluate(() => document.querySelector('#mpIdx').click()); await sheet(p, 'i-s');
    await p.click('[data-tab="t"]'); await sheet(p, 'i-t'); assert.ok(await p.$$eval('.sr.tp', l => l.length) > 40, 'every topic is there');
    await p.click('.sr.tp[href="#sec-duas"]'); await lyIs(p, 'sec-duas'); await p.waitForSelector('#mpLy a.it'); await wait(p, 400);
    await p.click('#mpLy a.it >> nth=2'); await until(p, () => /^e-duas--/.test(history.state.ly) && document.querySelector('#mpLy h1')); assert.strictEqual(await hash(p), '#m3', 'the address stays the page');
    await p.click('#mpBack'); await lyIs(p, 'sec-duas'); await p.goBack(); await sheet(p, 'i-t'); assert.ok(await p.$eval('#shB', e => e.scrollTop) > 50, 'where it was left');
    await p.goBack(); await closed(p); assert.strictEqual(await hash(p), '#m3');
    // ✕ from any depth is the page, and nothing is left behind it
    await p.evaluate(() => MUSHAF.openIndex('i-t')); await p.click('.sr.tp[href="#sec-prophets"]'); await lyIs(p, 'sec-prophets'); await p.click('#mpLy a[href="#p--nuh"]'); await lyIs(p, 'p--nuh'); await p.waitForSelector('#mpLy .pn a');
    await p.click('#mpLy .pn a >> nth=-1'); await lyIs(p, 'p--nuh--2'); await p.click('#mpX'); await closed(p); assert.strictEqual(await hash(p), '#m3'); await wait(p, 500); assert.ok(await p.evaluate(() => !history.state.ly && !history.state.sh));
    // a verse's place under it goes to the ayah itself, and back returns to the entry
    await p.goto(base + '#e-mathal--ankabut'); await lyIs(p, 'e-mathal--ankabut'); await p.click('#mpLy .vs .vr a >> nth=0'); await until(p, () => /^#m\d+-29-41$/.test(location.hash)); await popped(p);
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('p2-mpage')), '3', 'a visit from an entry does not move the reader\'s own page');
    // from entry to ayah to entry to ayah, and all the way back
    const A = await hash(p); await p.evaluate(() => MUSHAF.openLayer('e-duas--balad-amin')); await p.waitForSelector('#mpLy .vs .vr a'); await p.click('#mpLy .vs .vr a >> nth=-1'); await popped(p); assert.notStrictEqual(await hash(p), A);
    await p.click('#mpFrom'); await layer(p); await p.click('#mpBack'); await until(p, h => decodeURIComponent(location.hash) === h && !history.state.ly, A); await popped(p); assert.strictEqual(await p.evaluate(() => localStorage.getItem('p2-mpage')), '3');
    await p.click('#mpFrom'); await lyIs(p, 'e-mathal--ankabut');
    // a story over its own surah's page has no way to where the reader already is; a word's meaning closes with its window; one press of Escape is one step
    await p.goto(base + '#m604'); await wait(p, 500); await p.evaluate(() => MUSHAF.openLayer('s-quraysh')); await p.waitForSelector('#mpLy .share-b'); assert.ok(await p.$('#mpLy .go-m')); await p.click('#mpX'); await closed(p);
    await p.goto(base + '#m602'); await wait(p, 500); await p.evaluate(() => MUSHAF.openLayer('s-quraysh')); await p.waitForSelector('#mpLy .share-b'); assert.ok(!/في المصحف/.test(await p.$eval('#mpLy', e => e.innerText.slice(-200))));
    await p.click('#mpLy .g[data-g], #mpLy .prose p').catch(() => {}); await p.goBack(); await closed(p); assert.ok(await p.isHidden('#gl'));
    await p.goto(base + '#m50-3-1'); await popped(p); await p.evaluate(() => MUSHAF.openIndex('i-t')); await sheet(p, 'i-t'); await p.keyboard.press('Escape'); await popped(p); await p.keyboard.press('Escape'); await closed(p); assert.strictEqual(await hash(p), '#m50');
    await p.goto(base + '#m3'); await wait(p, 500);
    await p.evaluate(() => MUSHAF.openLayer('e-mathal--ankabut')); await lyIs(p, 'e-mathal--ankabut');
    // the surah card
    await p.click('#mpX'); await closed(p); await p.evaluate(() => document.querySelector('#mpTt').click()); await sheet(p, 'c-2'); await p.click('.sheet a[href="#rs-2"]'); await lyIs(p, 'rs-2'); await until(p, () => document.querySelectorAll('#mpLy .gp').length > 5); assert.ok(await p.$$eval('#mpLy .gp a[href*="--"]', l => l.length) > 500, 'everything written about the surah'); await p.goBack(); await sheet(p, 'c-2'); await p.goBack(); await closed(p);
    // what the reader saved: opened from the index, and taken off there
    await p.goto(base + '#e-mathal--ankabut'); await p.click('#mpLs [data-save-e]'); await p.goto(base + '#m545-58-22'); await popped(p); await p.click('#mpSave'); await wait(p, 300); await p.click('#mpX'); await closed(p);
    await p.goto(base + '#saved'); await sheet(p, 'i-v'); assert.strictEqual(await p.$$eval('.srw', l => l.length), 2);
    await p.click('.srw a[href="#e-mathal--ankabut"]'); await lyIs(p, 'e-mathal--ankabut'); await p.goBack(); await sheet(p, 'i-v');
    await p.click('.srw .un >> nth=0'); await p.click('.srw .un >> nth=0'); await p.waitForSelector('.sheet .empty'); assert.ok(!(await p.$('.srw')));
    // the settings: the text's size, everywhere at once
    await p.click('.sheet a[href="#me"]'); await lyIs(p, 'me'); await p.click('[data-size="xl"]'); await p.goto(base + '#s-quraysh'); await until(p, () => document.querySelector('#mpLy .prose p') && getComputedStyle(document.querySelector('#mpLy .prose p')).fontSize === '23px'); await p.evaluate(() => localStorage.setItem('p2-size', 'm'));
    // sections, entries, the roots, the lists of every ayah
    const has = async (h, sel, n = 1) => { await p.goto(base + '#' + encodeURI(h)); await lyIs(p, h); await until(p, ([s, n]) => document.querySelectorAll(s).length >= n, [sel, n], h + ': ' + sel); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('#mpLy').scrollWidth <= document.querySelector('#mpLy').clientWidth), 'no sideways scroll on ' + h); assert.ok(!/undefined|\[object |NaN/.test(await p.evaluate(() => document.body.innerText)), h); };
    await has('sec-lataif', '#mpLy a[href^="#l--"]', 10); await has('l--58-22-taqdim', '.prose p'); await has('sec-prophets', '#mpLy a[href^="#p--"]', 30); await has('p--nuh--2', '.prose p', 3);
    await has('sec-words', '#mpLy a[href^="#wr--"]', 20); await has('wr--غفر', '#occ a', 25); await has('wf--khawf-khashya', '.vs', 2); await has('wm--rahma', '.box', 5);
    await p.goto(base + '#wr--' + encodeURIComponent('غفر')); await p.waitForSelector('#occ .more'); await p.click('.occ .chip >> nth=1'); await until(p, () => document.querySelectorAll('#occ a').length === 25); await p.click('#occ a >> nth=0'); await popped(p); await p.click('#mpFrom'); await until(p, () => { const c = document.querySelectorAll('.occ .chip')[1]; return c && c.getAttribute('aria-pressed') === 'true'; }, null, 'the chosen form is kept');
    await p.goto(base + '#rs-2'); await p.click('.gp .mp-all >> nth=1'); const tall = await p.$eval('#mpLy', e => e.scrollHeight); await p.click('.gp:has(.mp-all[hidden]) div a >> nth=1'); await layer(p); await wait(p, 400); await p.click('#mpBack'); await lyIs(p, 'rs-2'); await until(p, t => document.querySelector('#mpLy').scrollHeight >= t - 40, tall, 'an unfolded list stays unfolded');
    for (const s of ['mathal', 'fadl', 'asila', 'wuud', 'insan', 'khutuwat', 'shubuhat', 'akhira', 'mawdui']) await has('all-' + s, '.al', 20);
    await has('site-method', '.doc h2', 5); await has('t--thabat--1', 'textarea[data-note]');
  },

  async search({ visit, base }) {
    const p = await visit();
    await p.goto(base + '#m545'); await p.waitForSelector('.mp-ln');
    await p.evaluate(() => MUSHAF.openLayer('find')); await p.waitForSelector('#q');
    const find = async (q, sel) => { await p.fill('#q', q); await until(p, s => document.querySelector('#res ' + s), sel, `«${q}» finds ${sel}`); };
    await find('آية الكرسي', 'a[href^="#m42-2-255"]'); await find('545', 'a[href="#m545"]'); await find('يوسف', 'a[href^="#p--yusuf"]'); await find('غفر', 'a[href^="#wr--"]');
    await p.click('#res a[href^="#wr--"]'); await layer(p); await p.goBack(); await until(p, () => document.querySelector('#q') && document.querySelector('#q').value === 'غفر', null, 'the search is kept');
    await p.click('#mpX'); await closed(p);
  },

  // addresses people already have, and what a device kept from the app before
  async old({ visit, base }) {
    const L = { home: '#m1', 'an-naml-p385': /^#m385-/, 'm546/59:5': '#m546-59-5', 'not-a-place': /^#m\d+$/, 'ra-58-22': '#m545-58-22', journey: 'me', library: 'i-t', start: 'i-t', lib: 'i-t', 'shelf-rabb': 'i-t-rabb', mahfuzat: 'i-v', quraysh: 's-quraysh', 'p/nuh/2': 'p--nuh--2', 'words/r/رحم': 'wr--رحم', 'words/f/khawf-khashya': 'wf--khawf-khashya',
      'wonders/azwaj': 'f-wonders--azwaj', 'mathal/m': 'all-mathal', 'khutuwat/j': 'all-khutuwat', 'insan/f/ajul': 'f-insan--ajul', about: 'site-about', contact: 'site-contact', 'tadabbur/journal': 'daftar' };
    const p = await visit();
    for (const [h, to] of Object.entries(L)) {
      await p.goto('about:blank'); await p.goto(base + '#' + encodeURI(h));
      await until(p, to => { const s = history.state || {}, x = decodeURIComponent(location.hash); return to[0] === '^' ? new RegExp(to).test(x) : to[0] === '#' ? x === to && !s.ly && !s.sh : (s.ly || s.sh) === to && /^#m\d+$/.test(x); }, to.source || to, `#${h} leads to ${to}`);
    }
    // a link sent to someone, on a first visit: the page it speaks of is under it, and ✕ stays in the app
    const f = await visit(); await f.goto(base + '#s-ad-duha'); await lyIs(f, 's-ad-duha'); assert.strictEqual(await hash(f), '#m596'); await f.click('#mpX'); await closed(f); assert.strictEqual(await hash(f), '#m596'); assert.ok(await f.$('.mp-ln'));
    await f.goto('about:blank'); await f.goto(base + '#e-mathal--ankabut'); await lyIs(f, 'e-mathal--ankabut'); await f.goBack(); await closed(f); await f.goForward(); await lyIs(f, 'e-mathal--ankabut'); await f.reload(); await lyIs(f, 'e-mathal--ankabut', 'a reload keeps the place');
    const q = await visit({ 'qisas-mpage': '200', 'qisas-marks': '[{"c":0,"k":"2:255","pg":42},{"c":2,"k":"","pg":0},{"c":3,"k":"","pg":0}]', 'qisas-saved': '[{"k":"59:1","pg":545,"at":1}]',
      'qisas-v2': JSON.stringify({ seen: 1, theme: 'dark', p: { quraysh: { done: true, max: 1 }, 'al-fil': { max: .3 } }, last: 'al-fil' }),
      'qisas-extra-v1': JSON.stringify({ saved: ['mathal/ankabut'], tq: {} }), 'qisas-rihla-v1': JSON.stringify({ notes: [{ t: 'ملاحظة قديمة', at: '2026-12-01', href: '#quraysh', title: 'قريش' }] }) });
    await q.goto(base); await until(q, () => location.hash === '#m200', null, 'the last page read is kept');
    await until(q, () => /ankabut/.test(localStorage.getItem('p2-saved-e') || ''), null, 'saved entries are kept');
    await q.goto(base + '#m42'); await q.waitForSelector('.mp-mark.m0');
    await q.goto(base + '#daftar'); await until(q, () => /ملاحظة قديمة/.test(document.querySelector('#mpLy').textContent), null, 'the notes are kept');
    await q.goto(base + '#saved'); await until(q, () => document.querySelector('#sheet a[href^="#m545-59-1"]') && document.querySelector('#sheet a[href="#e-mathal--ankabut"]'), null, 'and everything saved');
    assert.ok((await q.evaluate(() => localStorage.getItem('p2-seen'))).includes('s-quraysh') && !(await q.evaluate(() => localStorage.getItem('p2-seen'))).includes('al-fil'));
  },

  // what an entry says about itself: the right names for its fields, how sure the point is, and where it comes from
  async details({ visit, base }) {
    const p = await visit(), at = async (h, sel) => { await p.goto(base + '#' + h); await until(p, ([h, s]) => (history.state.ly === h || history.state.ly === h.replace(/--\d+$/, '')) && document.querySelector('#mpLy ' + s), [h, sel || '.doc .prose'], h + ' opens'); return p.evaluate(() => { document.querySelectorAll('#mpLy details').forEach(d => (d.open = true)); return document.querySelector('#mpLy').innerText; }); };
    const has = async (h, yes, no) => { const t = await at(h); for (const x of yes) assert.ok(t.includes(x), `#${h} says «${x}»`); for (const x of no || []) assert.ok(!t.includes(x), `#${h} does not say «${x}»`); };
    const first = async (s, f) => JSON.parse(require('fs').readFileSync(path.join(dir, `extra/${s}.json`), 'utf8')).items.find(new Function('i', 'return ' + f)).id;
    await p.goto(base + '#m3'); await p.waitForSelector('.mp-ln');
    for (const s of ['nuzul', 'jam', 'sira']) await has(`e-${s}--${await first(s, 'i.when')}`, ['متى'], ['متى تدعو به', 'من دعا به']);
    await has('e-wuud--' + await first('wuud', '!i.shart'), ['لمن هذا الوعد', 'من فضل الله، بلا شرط'], ['من دعا به']);
    await has('e-duas--' + await first('duas', 'i.when'), ['من دعا به', 'متى تدعو به']);
    await has('e-sawa--' + await first('sawa', "i.daraja === 'khilaf'"), ['فيه خلاف']);
    await has('e-limadha--maryam', ['اجتهاد العلماء']); await has('e-places--bahr-musa', ['موقعه تقريبي']);
    await has('e-shubuhat--' + await first('shubuhat', 'i.who'), ['يطرحها غالبًا']);
    await has('e-qadfaalt--' + await first('qadfaalt', "i.kan && i.kan.tag === 'sahih'"), ['حديث صحيح']);
    await has('w--zawj-imraa', ['تنبيه', 'هذا استقراء لباحثين معاصرين']);
    await has('e-awla--adafan-mudaafa', ['ليس للقيد مفهوم', 'ما لا يُخرجه القيد من الحكم'], ['من الأدنى إلى الأعلى']); await has('e-awla--qadhf-arrijal', ['بالمساواة']);
    await has('e-fadl--qirat', ['أما الأجر نفسه فغيب']); assert.ok(/حال المكذّب/.test(await at('all-insan', '#lst .al')) || await p.evaluate(async () => { const d = await secList('insan'); return !!d.lb.kind.mukadhdhib; }));
    const lens = await at('sec-manahij--lens', '#lst a'); assert.ok(/كيف شرح المفسرون/.test(lens)); await has('e-manahij--lens-1-5', ['الطبري، جامع البيان', 'التفسير الميسر']);
    // a prophet's story: its sources on every episode, and everything about it after the last one
    const n = await p.evaluate(() => IX.prophet.hud.parts);
    await has('p--hud--1', ['المصادر', 'نظم الدرر']); await has('p--hud--' + n, ['المصادر', 'المكان', 'الأحقاف', 'مواضع القصة في القرآن', 'الأعراف تمشي على نسق', 'قصص مرتبطة بها', 'المشهد نفسه بكلمات مختلفة']);
    assert.strictEqual(await p.evaluate(async () => { let bad = 0; for (const q of M.prophets) { const x = (await getJSON(`front/pro/${q.c}.json`))[q.id]; if (!x || !x.src.length || !x.apps.length) bad++; } return bad; }), 0, 'every prophet has sources');
    await p.goto(base + '#sec-prophets'); await p.click('a[href="#pduas"]'); await until(p, () => document.querySelectorAll('#lst .al').length === 90, null, 'all their duas');
    await p.click('.chip[data-c="adam"]'); await until(p, () => document.querySelectorAll('#lst .al').length < 9); assert.strictEqual(await p.evaluate(() => history.state.ly), 'pduas--adam');
    assert.ok(/لم تُحسب/.test(await at('all-mathal', '#lst .al')));
    // what differs between two ayat is marked in both
    await at('e-mutashabih--' + await first('mutashabih', "i.da === 'فَكُلَا'")); assert.ok(await p.$$eval('#mpLy .vs mark', l => l.length >= 2));
    // the marks font arrives
    assert.ok(await p.evaluate(async () => { const u = [...document.styleSheets].flatMap(s => [...s.cssRules]).filter(r => r.type === 5 && /amiri/.test(r.cssText)).map(r => new URL(/url\("?([^")]+)/.exec(r.cssText)[1], r.parentStyleSheet.href).href); return u.length && (await Promise.all(u.map(x => fetch(x)))).every(r => r.ok); }), 'its address is right');
    // an address with an unknown word is not a crash
    for (const h of ['wr--constructor', 'e-constructor--x', 's-constructor', 'p--constructor']) { await p.goto(base + '#' + h); await wait(p, 500); }
  },

  // whatever an older visit left on the device, the app opens, and nothing kept is lost
  async takeover({ visit, base }) {
    const q = await visit({ 'qisas-rihla-v1': '{"notes":{"a":1}}', 'qisas-extra-v1': JSON.stringify({ saved: ['mathal/ankabut', null], tq: null }), 'qisas-words-v1': '{"fav":"x"}', 'qisas-v2': '[]' });
    let block = true; await q.route('**/front/sec/mathal.json', r => block ? r.abort() : r.continue());
    await q.goto(base); await q.waitForSelector('.mp-ln'); await wait(q, 600); assert.ok(!(await q.evaluate(() => localStorage.getItem('p2-saved-e'))), 'the list did not come');
    block = false; await q.reload(); await until(q, () => /ankabut/.test(localStorage.getItem('p2-saved-e') || ''), null, 'the next visit brings the saved entry');
    await q.evaluate(() => localStorage.setItem('p2-saved-e', '[]')); await q.reload(); await wait(q, 900); assert.strictEqual(await q.evaluate(() => localStorage.getItem('p2-saved-e')), '[]', 'and it is taken once');
    await q.goto(base + 'themes'); await wait(q, 900); assert.match(q.url(), /themes\.html/);
  },

  // a moving scene in its frame, the narrated story, the meaning of a word, the notebook, the contact form
  async pieces({ visit, base, server }) {
    const p = await visit();
    for (const f of ['mathal--ankabut', 'fadl--qirat', 'wonders--azwaj']) {
      await p.goto(base + '#f-' + f); await p.waitForSelector('iframe.film');
      await until(p, () => { const d = document.querySelector('iframe.film').contentDocument, s = d && d.querySelector('[data-stage]'); return s && Math.abs(s.offsetHeight - document.querySelector('iframe.film').offsetHeight) < 4; }, null, f + ': the frame is as tall as its scene');
    }
    await p.goto(base + '#e-mathal--ankabut'); await p.waitForSelector('.film-b[href="#f-mathal--ankabut"]');
    await p.goto(base + '#s-ad-duha'); await p.waitForSelector('#auB'); await p.click('#auB'); await until(p, () => document.querySelector('.now'), null, 'the word being read is lit');
    await p.click('#auB'); assert.strictEqual(await p.getAttribute('#auB', 'aria-pressed'), 'false');
    await p.goto(base + '#s-abasa-1'); await p.waitForSelector('.prose .g[data-g]'); await p.evaluate(() => stopAudio()); await p.click('.prose .g[data-g]'); await p.waitForSelector('#gl:not([hidden])'); await p.keyboard.press('Escape'); assert.ok(await p.isHidden('#gl'));
    await p.goto(base + '#t--thabat--1'); await p.fill('textarea[data-note]', 'فكرة اليوم'); await wait(p, 500);
    await p.goto(base + '#daftar'); await until(p, () => /فكرة اليوم/.test(document.querySelector('.nt').textContent));
    await p.fill('#nbT', 'سطر ثان'); await p.click('#nbF .btn'); await until(p, () => document.querySelectorAll('.nt').length === 2);
    await p.click('.nt [data-n] >> nth=0'); await p.click('.nt [data-n].arm'); await until(p, () => document.querySelectorAll('.nt').length === 1);
    await p.goto(base + '#site-contact'); await p.waitForSelector('.cf'); await p.click('.cf .btn'); assert.ok(await p.isVisible('.cf-e'));
    await p.fill('.cf textarea', 'رسالة تجربة من الاختبار'); await p.click('.cf .btn'); await p.waitForSelector('.go-m[role=status]');
    assert.strictEqual([...server.kv.map.keys()].filter(k => k.startsWith('msg:')).length, 1, 'the message arrived');
  },

  // a story's own address, as a visitor who was sent the link (no automation flag, so it is counted)
  async address({ visit, base, server }) {
    const p = await visit({}, { person: true });
    await p.goto(base + 's/quraysh'); await until(p, () => location.pathname === '/' && location.hash === '#m602' && history.state.ly === 's-quraysh' && document.querySelectorAll('#mpLy .prose p').length > 3);
    assert.strictEqual(await p.textContent('#mpLy h1'), 'قريش');
    const head = await p.evaluate(() => fetch('/s/quraysh').then(r => r.text()).then(t => t.slice(0, 6000)));
    assert.match(head, /property="og:title" content="قصة سورة قريش"/); assert.match(head, /property="og:image" content="[^"]+\/og\/106\.jpg"/);
    for (let y = 400; y < 9000; y += 500) { await p.evaluate(y => { document.querySelector('#mpLy').scrollTop = y; }, y); await wait(p, 60); }
    await wait(p, 1500);
    const rows = () => server.db.raw.prepare('SELECT ev, k, n FROM counts ORDER BY ev, k').all().map(r => `${r.ev} ${r.k} ${r.n}`);
    assert.deepStrictEqual(rows(), ['day new:story 1', 'done quraysh 1', 'read quraysh 1']);
    assert.strictEqual((await p.context().cookies()).length, 0, 'no cookie');
    // a film in its frame is not another opening of the app
    await p.goto(base + '#f-fadl--qirat'); await until(p, () => { const d = document.querySelector('iframe.film') && document.querySelector('iframe.film').contentDocument; return d && d.querySelector('[data-stage]'); }); await wait(p, 1200);
    assert.strictEqual(rows().filter(r => /^day/.test(r)).join(), 'day new:story 1');
    await p.goto(base + '#nocount'); await until(p, () => localStorage.getItem('qisas-nocount') === '1');
  },

  // what the control panel decides
  async panel({ visit, base, server }) {
    const set = async s => { await server.kv.put('site', JSON.stringify(s)); await new Promise(r => setTimeout(r, 5200)); }; // the Worker reads its settings again after a few seconds
    const text = p => p.evaluate(() => document.body.innerText);
    await set({ v: 2, sections: { kids: { s: 'off' }, teacher: { s: 'off' }, duas: { s: 'off' }, sira: { s: 'soon' } }, surahs: { hidden: [106] }, banner: { on: 1, id: '7', text: 'تجربة الشريط', link: '#lataif', linkText: 'افتح', tone: 'news' } });
    const p = await visit();
    await p.goto(base + '#lib'); await p.waitForSelector('#sheet .site-b'); assert.strictEqual(await p.getAttribute('.site-b a', 'href'), '#sec-lataif');
    await p.click('.site-b [data-ban]'); await p.reload(); await p.waitForSelector('.sr.tp'); assert.ok(!(await p.$('.sr.tp[href="#sec-duas"]')) && await p.$('.sr.tp[href="#sec-sira"]'), 'a section switched off is not a topic'); assert.ok(!(await p.$('.site-b')), 'the line stays closed');
    for (const h of ['#kids', '#teacher/l/114', '#fasl/123456', 'kids']) { await p.goto('about:blank'); await p.goto(base + h); await wait(p, 900); assert.ok(p.url().startsWith(base + '#'), h + ' stays in the app: ' + p.url()); assert.ok(!/الصغار|المعلم/.test(await text(p)), h + ' does not name the section'); }
    for (const h of ['#lib', '#shelf-qisas', '#shelf-qalb', '#sec-duas', '#site-about', '#site-privacy', '#s-quraysh', '#rs-106']) { await p.goto(base + h); await wait(p, 700); assert.ok(!/ركن الصغار|وضع المعلم|حساب معلم/.test(await text(p)), h); }
    await p.goto(base + '#sec-sira'); await until(p, () => /قريبًا/.test(document.querySelector('#mpLy').innerText), null, 'a coming section says so');
    await p.goto(base + 's/quraysh'); await wait(p, 900); assert.ok(!(await p.$('#mpLy .prose')), 'a hidden surah has no story: ' + p.url() + (await text(p)).slice(0, 80));
    // on again, and a corrected text: the entry is read from the corrected file, and a corrected title reaches the lists
    const W = JSON.parse(require('fs').readFileSync(path.join(dir, 'prophets/index.json'), 'utf8')).duas[0].note.slice(0, 60); // (a change with the words around it)
    const LB = JSON.parse(require('fs').readFileSync(path.join(dir, 'lataif/s/1.json'), 'utf8'))['1-5-taqdim'].body;
    const LT = JSON.parse(require('fs').readFileSync(path.join(dir, 'lataif/index.json'), 'utf8'))[0][5];
    await server.kv.put('text-edits', JSON.stringify({ files: { 'extra/mathal.json': [{ from: 'حصن من خيوط', to: 'حصن من خيوط واهية', n: 0 }], 'prophets/index.json': [{ from: 'x', to: 'y', n: 0, was: 'يوسف', now: 'يوسف عليه السلام' }, { from: 'x', to: 'y', n: 0, was: W, now: W.replace('شوف', 'انظر') }],
      'wonders.json': [{ from: 'x', to: 'y', n: 0, was: 'المطر والغيث', now: 'المطر والغيث معًا' }], 'words/content.json': [{ from: 'x', to: 'y', n: 0, was: 'المغفرة', now: 'المغفرة والستر' }],
      'lataif/s/1.json': [{ from: 'x', to: 'y', n: 0, was: LT, now: 'عنوان لطيفة مصحح' }, { from: LB.slice(-40), to: LB.slice(-40) + ' زيادة.', n: 0, was: LB.slice(-40), now: LB.slice(-40) + ' زيادة.' }], 'extra/manahij.json': [{ from: 'x', to: 'y', n: 0, was: 'نص لا وجود له', now: 'نص' }] } }));
    await server.kv.put('notes', JSON.stringify({ v: 1, notes: [{ id: 'n1', slug: 'quraysh', quote: 'قريش', text: 'شرح أضافه المحرر', prefix: '', suffix: '', src: '' }] }));
    await set({ v: 3 });
    const q = await visit();
    await q.goto(base + '#kids'); await q.waitForSelector('#kids .k-home'); assert.strictEqual(new URL(q.url()).pathname, '/classic.html');
    await q.evaluate(() => { location.hash = '#home'; }); await until(q, () => location.pathname === '/' && document.querySelector('.mp-ln'), null, 'and leads back to the app');
    await q.goto(base + '#e-mathal--ankabut'); await until(q, () => /خيوط واهية/.test(document.querySelector('#mpLy').innerText), null, 'the correction shows');
    await q.goto(base + '#sec-prophets'); await until(q, () => /يوسف عليه السلام/.test(document.querySelector('#mpLy').innerText), null, 'a corrected name shows in its section');
    assert.strictEqual(await q.evaluate(() => IX.surah[12].name), 'يوسف', 'and nowhere else');
    await q.goto(base + '#pduas'); await until(q, () => /انظر كيف بدوا/.test(document.querySelector('#mpLy').innerText), null, 'a corrected sentence shows in its copy');
    for (const [h, t] of [['sec-wonders', 'المطر والغيث معًا'], ['w--matar-ghayth', 'المطر والغيث معًا'], ['sec-words', 'المغفرة والستر'], ['sec-lataif', 'عنوان لطيفة مصحح']]) { await q.goto(base + '#' + h); await until(q, s => document.querySelector('#mpLy').textContent.includes(s), t, h + ' shows its corrected title'); }
    await q.goto(base + '#l--1-5-taqdim'); await until(q, () => /زيادة\./.test(document.querySelector('#mpLy').textContent)); assert.strictEqual(await q.evaluate(() => document.querySelector('#mpLy').textContent.split('زيادة.').length), 2, 'an added text shows once');
    await q.goto(base + '#e-manahij--lens-1-5'); await until(q, () => /كيف شرح المفسرون/.test(document.querySelector('#mpLy').innerText), null, 'an entry only the build makes opens in a corrected section');
    await q.goto(base + '#s-quraysh'); await q.waitForSelector('.prose .g.n'); await q.click('.prose .g.n'); await until(q, () => /شرح أضافه المحرر/.test(document.querySelector('#gl').textContent), null, 'an explanation the editor added opens');
  },

  async offline({ visit, base }) {
    const p = await visit({}, { sw: true });
    await p.goto(base + '#m1'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await until(p, () => navigator.serviceWorker.controller);
    await p.goto(base + '#m545-58-22'); await popped(p); await wait(p, 600);
    const kept = await p.evaluate(async () => { const o = []; for (const f of ['mushaf/f/001.woff2', 'mushaf/f/002.woff2', 'stories/al-fatiha-p1.html', 'stories/al-baqarah-p2.html']) if (!(await caches.match(f))) o.push(f); return o; });
    assert.deepStrictEqual(kept, [], 'the first two pages are kept from the first visit');
    assert.ok(!/href="en\/index\.html"/.test(require('fs').readFileSync(path.join(dir, 'en/index.html'), 'utf8')), 'the English edition links back to Arabic, not to itself');
    await p.context().setOffline(true);
    await p.reload(); await popped(p);
    await p.goto(base + '#s-quraysh'); await until(p, () => document.querySelectorAll('.prose p').length > 3, null, 'Juz Amma stories open offline');
    await p.goto(base + '#sec-ahkam'); await p.waitForSelector('[data-retry]');
    await p.context().setOffline(false); await p.click('[data-retry]'); await until(p, () => document.querySelectorAll('#mpLy a[href^="#e-ahkam"]').length > 3, null, 'and the rest when the connection is back');
  },
};

(async () => {
  const { startServer, memoryD1 } = await import('./worker-server.mjs');
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  let failed = 0;
  const run = async name => {
    const db = await memoryD1(), server = await startServer({ dir, env: { DB: db } }); server.db = db;
    const errors = [], t = Date.now();
    const visit = async (ls = {}, o = {}) => {
      const c = await browser.newContext({ ...PHONE, ...(o.sw ? {} : { serviceWorkers: 'block' }), permissions: ['clipboard-read', 'clipboard-write'] });
      await c.addInitScript(([ls, person]) => { if (person) Object.defineProperty(navigator, 'webdriver', { get: () => false }); try { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); if (!localStorage.getItem('t')) { localStorage.setItem('t', '1'); for (const k in ls) localStorage.setItem(k, ls[k]); } } } catch (e) {} }, [ls, !!o.person]);
      const p = await c.newPage(); p.setDefaultTimeout(12000);
      p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push(m.text()); });
      return p;
    };
    try { await PARTS[name]({ visit, base: server.url, server }); assert.deepStrictEqual(errors, [], 'no page errors'); console.log(`ok   ${name} (${Math.round((Date.now() - t) / 1000)}s)`); }
    catch (e) { failed++; console.log(`FAIL ${name}: ${e.message}`); if (errors.length) console.log('     page errors: ' + errors.join(' | ')); }
    server.close();
  };
  const names = Object.keys(PARTS).filter(n => !only || n === only);
  while (names.length) await Promise.all(names.splice(0, 3).map(run));
  await browser.close();
  if (failed) process.exit(1);
  console.log('front e2e ok'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
