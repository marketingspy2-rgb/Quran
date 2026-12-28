// Browser check of the app: the mushaf first, everything about an ayah opening over its page, and the library beside it.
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
const closed = p => until(p, () => document.documentElement.classList.contains('in-m') && document.querySelector('#mpPop').hidden, null, 'only the page');

const PARTS = {
  // the reading journey: the page, the explanation, its sources, what else speaks of the ayah, and the way back
  async mushaf({ visit, base }) {
    const p = await visit();
    await p.goto(base); await p.waitForSelector('.mp-ln');
    assert.strictEqual(await hash(p), '#m1', 'a first visit opens on the mushaf');
    assert.strictEqual(await p.$$eval('#view > *', l => l.length), 0, 'and on nothing else');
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
    await p.click('#mpTxt .mp-li'); await layer(p); assert.strictEqual(await hash(p), '#m545-58-22', 'an entry opens over the page');
    await p.goBack(); await popped(p); assert.ok(!(await p.$('#mpPop.ly')), 'one step back is the explanation');
    await p.click('#mpTxt .mp-all'); await layer(p); await p.click('#mpLy a.it >> nth=1'); await wait(p, 900);
    await p.click('#mpBack'); await wait(p); assert.strictEqual(await p.evaluate(() => history.state.ly), 'ra-58-22');
    await p.click('#mpX'); await closed(p); assert.strictEqual(await hash(p), '#m545', '✕ goes to the page however deep');
    // a coloured mark stays on the ayah
    await p.goto(base + '#m545-58-22'); await popped(p); await p.click('#mpMark'); await p.click('.mk-s >> nth=0'); await p.click('#mpX'); await closed(p);
    assert.ok(await p.$('.mp-mark.m0')); await p.reload(); await p.waitForSelector('.mp-mark.m0');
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
    await p.goto(base + '#s-quraysh'); await p.waitForSelector('.share-b');
    await p.evaluate(() => { navigator.share = undefined; });
    await p.$eval('.share-b', b => b.click()); await wait(p, 400);
    assert.match(await p.evaluate(() => navigator.clipboard.readText()), new RegExp(base + 's/quraysh$'), 'a story is shared by its own address');
  },

  // the library: entered from the mushaf's index, in the way of browsing the visitor picks the first time
  async library({ visit, base }) {
    const p = await visit();
    await p.goto(base + '#m3'); await p.waitForSelector('.mp-ln'); await p.click('#mpIdx'); await p.click('#sheet .sh-foot a');
    await until(p, () => location.hash === '#start'); await p.waitForSelector('#stGo'); await wait(p, 400);
    await p.click('#stGo'); await until(p, () => location.hash === '#lib' && document.querySelector('.rz-c'));
    await p.goBack(); await until(p, () => location.hash === '#m3', null, 'back from the library is the page');
    await p.goto(base + '#lib'); await p.click('.rz-c[href="#shelf-qisas"]', { position: { x: 60, y: 25 } }); await until(p, () => location.hash === '#shelf-qisas');
    // sections, entries, the roots, the lists of every ayah
    const has = async (h, sel, n = 1) => { await p.goto(base + '#' + encodeURI(h)); await until(p, ([s, n]) => document.querySelectorAll(s).length >= n, [sel, n], h + ': ' + sel); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll on ' + h); assert.ok(!/undefined|\[object |NaN/.test(await p.evaluate(() => document.body.innerText)), h); };
    await has('sec-lataif', '#view a[href^="#l--"]', 10); await has('l--58-22-taqdim', '.prose p'); await has('sec-prophets', '#view a[href^="#p--"]', 30); await has('p--nuh--2', '.prose p', 3);
    await has('sec-words', '#view a[href^="#wr--"]', 20); await has('wr--غفر', '#occ a', 25); await has('wf--khawf-khashya', '.vs', 2); await has('wm--rahma', '.box', 5);
    await p.goto(base + '#wr--' + encodeURIComponent('غفر')); await p.waitForSelector('#occ .more'); await p.click('.occ .chip >> nth=1'); await until(p, () => document.querySelectorAll('#occ a').length === 25);
    for (const s of ['mathal', 'fadl', 'asila', 'wuud', 'insan', 'khutuwat', 'shubuhat', 'akhira', 'mawdui']) await has('all-' + s, '.al', 20);
    await has('site-method', '.doc h2', 5); await has('t--thabat--1', 'textarea[data-note]');
    // one way out of the library to the last page read
    await p.goto(base + '#sec-duas'); await p.click('.to-m'); await until(p, () => location.hash === '#m3');
    // سوالف: a story arrives a part at a time
    await p.evaluate(() => { localStorage.setItem('p2-tpl', 'sawalef'); }); await p.goto('about:blank'); await p.goto(base + '#s-ad-duha'); await p.waitForSelector('.sw-re');
    await p.goto(base + '#sec-stories'); await until(p, () => document.querySelectorAll('#view a[href^="#s-"], #view a[href^="#rs-"]').length > 5);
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
    const L = { home: /^#m1$/, journey: /^#me$/, library: /^#sec-stories$|^#start$|^#lib$/, 'an-naml-p385': /^#m385/, 'quraysh': /^#s-quraysh$/, 'p/nuh/2': /^#p--nuh--2$/, 'words/r/رحم': /^#wr--رحم$/, 'words/f/khawf-khashya': /^#wf--khawf/,
      'wonders/azwaj': /^#f-wonders--azwaj$/, 'mathal/m': /^#all-mathal$/, 'khutuwat/j': /^#all-khutuwat$/, 'insan/f/ajul': /^#f-insan--ajul$/, about: /^#site-about$/, contact: /^#site-contact$/, 'tadabbur/journal': /^#daftar$/, mahfuzat: /^#saved$/, 'm546/59:5': /^#m546-59-5$/, 'not-a-place': /^#m\d+$/ };
    const p = await visit({ 'p2-tpl': 'rizma' });
    for (const [h, re] of Object.entries(L)) { await p.goto('about:blank'); await p.goto(base + '#' + encodeURI(h)); await until(p, s => new RegExp(s).test(decodeURIComponent(location.hash)), re.source, `#${h} leads to ${re}`); }
    const q = await visit({ 'qisas-mpage': '200', 'qisas-marks': '[{"c":0,"k":"2:255","pg":42},{"c":2,"k":"","pg":0},{"c":3,"k":"","pg":0}]', 'qisas-saved': '[{"k":"59:1","pg":545,"at":1}]',
      'qisas-v2': JSON.stringify({ seen: 1, theme: 'dark', p: { quraysh: { done: true, max: 1 }, 'al-fil': { max: .3 } }, last: 'al-fil' }),
      'qisas-extra-v1': JSON.stringify({ saved: ['mathal/ankabut'], tq: {} }), 'qisas-rihla-v1': JSON.stringify({ notes: [{ t: 'ملاحظة قديمة', at: '2026-12-01', href: '#quraysh', title: 'قريش' }] }) });
    await q.goto(base); await until(q, () => location.hash === '#m200', null, 'the last page read is kept');
    assert.strictEqual(await q.evaluate(() => document.documentElement.dataset.theme), 'dark');
    await until(q, () => /ankabut/.test(localStorage.getItem('p2-saved-e') || ''), null, 'saved entries are kept');
    await q.goto(base + '#m42'); await q.waitForSelector('.mp-mark.m0');
    await q.goto(base + '#daftar'); await until(q, () => /ملاحظة قديمة/.test(document.querySelector('#view').textContent), null, 'the notes are kept');
    await q.goto(base + '#saved'); await until(q, () => document.querySelector('#view a[href^="#m545-59-1"]') && document.querySelector('#view a[href="#e-mathal--ankabut"]'), null, 'and everything saved');
    assert.ok((await q.evaluate(() => localStorage.getItem('p2-seen'))).includes('s-quraysh') && !(await q.evaluate(() => localStorage.getItem('p2-seen'))).includes('al-fil'));
  },

  // what an entry says about itself: the right names for its fields, how sure the point is, and where it comes from
  async details({ visit, base }) {
    const p = await visit({ 'p2-tpl': 'rizma' }), at = async (h, sel) => { await p.goto(base + '#' + h); await until(p, ([h, s]) => decodeURIComponent(location.hash) === '#' + h && document.querySelector('#view ' + s), [h, sel || '.doc .prose'], h + ' opens'); return p.evaluate(() => { document.querySelectorAll('#view details').forEach(d => (d.open = true)); return document.querySelector('#view').innerText; }); };
    const has = async (h, yes, no) => { const t = await at(h); for (const x of yes) assert.ok(t.includes(x), `#${h} says «${x}»`); for (const x of no || []) assert.ok(!t.includes(x), `#${h} does not say «${x}»`); };
    const first = async (s, f) => JSON.parse(require('fs').readFileSync(path.join(dir, `extra/${s}.json`), 'utf8')).items.find(new Function('i', 'return ' + f)).id;
    await p.goto(base + '#lib'); await p.waitForSelector('.rz-c');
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
    await p.click('.chip[data-c="adam"]'); await until(p, () => document.querySelectorAll('#lst .al').length < 9); assert.strictEqual(await hash(p), '#pduas--adam');
    assert.ok(/لم تُحسب/.test(await at('all-mathal', '#lst .al')));
    // what differs between two ayat is marked in both
    await at('e-mutashabih--' + await first('mutashabih', "i.da === 'فَكُلَا'")); assert.ok(await p.$$eval('#view .vs mark', l => l.length >= 2));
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
    const p = await visit({ 'p2-tpl': 'rizma' });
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
    await p.goto(base + 's/quraysh'); await until(p, () => location.pathname === '/' && location.hash === '#s-quraysh' && document.querySelectorAll('.prose p').length > 3);
    assert.strictEqual(await p.textContent('h1'), 'قريش');
    const head = await p.evaluate(() => fetch('/s/quraysh').then(r => r.text()).then(t => t.slice(0, 6000)));
    assert.match(head, /property="og:title" content="قصة سورة قريش"/); assert.match(head, /property="og:image" content="[^"]+\/og\/106\.jpg"/);
    for (let y = 400; y < 9000; y += 500) { await p.evaluate(y => scrollTo(0, y), y); await wait(p, 60); }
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
    const text = p => p.evaluate(() => document.querySelector('#view').innerText);
    await set({ v: 2, sections: { kids: { s: 'off' }, teacher: { s: 'off' }, duas: { s: 'off' }, sira: { s: 'soon' } }, surahs: { hidden: [106] }, banner: { on: 1, id: '7', text: 'تجربة الشريط', link: '#lataif', linkText: 'افتح', tone: 'news' } });
    const p = await visit({ 'p2-tpl': 'rizma' });
    await p.goto(base + '#lib'); await p.waitForSelector('.site-b'); assert.strictEqual(await p.getAttribute('.site-b a', 'href'), '#sec-lataif');
    await p.click('.site-b [data-ban]'); await p.reload(); await p.waitForSelector('.rz-c'); assert.ok(!(await p.$('.site-b')), 'the line stays closed');
    for (const h of ['#kids', '#teacher/l/114', '#fasl/123456', 'kids']) { await p.goto('about:blank'); await p.goto(base + h); await wait(p, 900); assert.ok(p.url().startsWith(base + '#'), h + ' stays in the app: ' + p.url()); assert.ok(!/الصغار|المعلم/.test(await text(p)), h + ' does not name the section'); }
    for (const h of ['#lib', '#shelf-qisas', '#shelf-qalb', '#sec-duas', '#site-about', '#site-privacy', '#s-quraysh', '#rs-106']) { await p.goto(base + h); await wait(p, 700); assert.ok(!/ركن الصغار|وضع المعلم|حساب معلم/.test(await text(p)), h); }
    await p.goto(base + '#sec-sira'); await until(p, () => /قريبًا/.test(document.querySelector('#view').innerText), null, 'a coming section says so');
    await p.goto(base + 's/quraysh'); await wait(p, 900); assert.ok(!(await p.$('#view .prose')), 'a hidden surah has no story: ' + p.url() + (await text(p)).slice(0, 80));
    // on again, and a corrected text: the entry is read from the corrected file, and a corrected title reaches the lists
    const W = JSON.parse(require('fs').readFileSync(path.join(dir, 'prophets/index.json'), 'utf8')).duas[0].note.slice(0, 60); // (a change with the words around it)
    const LB = JSON.parse(require('fs').readFileSync(path.join(dir, 'lataif/s/1.json'), 'utf8'))['1-5-taqdim'].body;
    const LT = JSON.parse(require('fs').readFileSync(path.join(dir, 'lataif/index.json'), 'utf8'))[0][5];
    await server.kv.put('text-edits', JSON.stringify({ files: { 'extra/mathal.json': [{ from: 'حصن من خيوط', to: 'حصن من خيوط واهية', n: 0 }], 'prophets/index.json': [{ from: 'x', to: 'y', n: 0, was: 'يوسف', now: 'يوسف عليه السلام' }, { from: 'x', to: 'y', n: 0, was: W, now: W.replace('شوف', 'انظر') }],
      'wonders.json': [{ from: 'x', to: 'y', n: 0, was: 'المطر والغيث', now: 'المطر والغيث معًا' }], 'words/content.json': [{ from: 'x', to: 'y', n: 0, was: 'المغفرة', now: 'المغفرة والستر' }],
      'lataif/s/1.json': [{ from: 'x', to: 'y', n: 0, was: LT, now: 'عنوان لطيفة مصحح' }, { from: LB.slice(-40), to: LB.slice(-40) + ' زيادة.', n: 0, was: LB.slice(-40), now: LB.slice(-40) + ' زيادة.' }], 'extra/manahij.json': [{ from: 'x', to: 'y', n: 0, was: 'نص لا وجود له', now: 'نص' }] } }));
    await server.kv.put('notes', JSON.stringify({ v: 1, notes: [{ id: 'n1', slug: 'quraysh', quote: 'قريش', text: 'شرح أضافه المحرر', prefix: '', suffix: '', src: '' }] }));
    await set({ v: 3 });
    const q = await visit({ 'p2-tpl': 'rizma' });
    await q.goto(base + '#kids'); await q.waitForSelector('#kids .k-home'); assert.strictEqual(new URL(q.url()).pathname, '/classic.html');
    await q.evaluate(() => { location.hash = '#home'; }); await until(q, () => location.pathname === '/' && document.documentElement.classList.contains('in-m'), null, 'and leads back to the app');
    await q.goto(base + '#e-mathal--ankabut'); await until(q, () => /خيوط واهية/.test(document.querySelector('#view').innerText), null, 'the correction shows');
    await q.goto(base + '#sec-prophets'); await until(q, () => /يوسف عليه السلام/.test(document.querySelector('#view').innerText), null, 'a corrected name shows in its section');
    assert.strictEqual(await q.evaluate(() => IX.surah[12].name), 'يوسف', 'and nowhere else');
    await q.goto(base + '#pduas'); await until(q, () => /انظر كيف بدوا/.test(document.querySelector('#view').innerText), null, 'a corrected sentence shows in its copy');
    for (const [h, t] of [['sec-wonders', 'المطر والغيث معًا'], ['w--matar-ghayth', 'المطر والغيث معًا'], ['sec-words', 'المغفرة والستر'], ['sec-lataif', 'عنوان لطيفة مصحح']]) { await q.goto(base + '#' + h); await until(q, s => document.querySelector('#view').textContent.includes(s), t, h + ' shows its corrected title'); }
    await q.goto(base + '#l--1-5-taqdim'); await until(q, () => /زيادة\./.test(document.querySelector('#view').textContent)); assert.strictEqual(await q.evaluate(() => document.querySelector('#view').textContent.split('زيادة.').length), 2, 'an added text shows once');
    await q.goto(base + '#e-manahij--lens-1-5'); await until(q, () => /كيف شرح المفسرون/.test(document.querySelector('#view').innerText), null, 'an entry only the build makes opens in a corrected section');
    await q.goto(base + '#s-quraysh'); await q.waitForSelector('.prose .g.n'); await q.click('.prose .g.n'); await until(q, () => /شرح أضافه المحرر/.test(document.querySelector('#gl').textContent), null, 'an explanation the editor added opens');
  },

  async offline({ visit, base }) {
    const p = await visit({ 'p2-tpl': 'rizma' }, { sw: true });
    await p.goto(base + '#m1'); await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await until(p, () => navigator.serviceWorker.controller);
    await p.goto(base + '#m545-58-22'); await popped(p); await wait(p, 600);
    const kept = await p.evaluate(async () => { const o = []; for (const f of ['mushaf/f/001.woff2', 'mushaf/f/002.woff2', 'stories/al-fatiha-p1.html', 'stories/al-baqarah-p2.html']) if (!(await caches.match(f))) o.push(f); return o; });
    assert.deepStrictEqual(kept, [], 'the first two pages are kept from the first visit');
    assert.ok(!/href="en\/index\.html"/.test(require('fs').readFileSync(path.join(dir, 'en/index.html'), 'utf8')), 'the English edition links back to Arabic, not to itself');
    await p.context().setOffline(true);
    await p.reload(); await popped(p);
    await p.goto(base + '#s-quraysh'); await until(p, () => document.querySelectorAll('.prose p').length > 3, null, 'Juz Amma stories open offline');
    await p.goto(base + '#sec-ahkam'); await p.waitForSelector('[data-retry]');
    await p.context().setOffline(false); await p.click('[data-retry]'); await until(p, () => document.querySelectorAll('#view a[href^="#e-ahkam"]').length > 3, null, 'and the rest when the connection is back');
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
