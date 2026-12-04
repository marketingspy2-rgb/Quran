// Browser check of another language's edition (built on the English one): it opens in its language and direction,
// keeps its own progress, reads a story with its own ayah meanings, has every untranslated section switched off,
// and the language switch lists every live edition. Needs dist/ built with that language (it must have stories).
// Usage: node test/langs-e2e.cjs dist <lang>
const path = require('path');
const assert = require('assert');
const { chromium } = require('playwright');
const dir = path.resolve(process.argv[2] || 'dist');
const lang = process.argv[3] || 'id';
const L = require(path.join(__dirname, '../i18n/langs.json'))[lang];

(async () => {
  const { startServer, memoryD1 } = await import('./worker-server.mjs');
  const server = await startServer({ dir, env: { EDITOR_PIN: '1234', DB: await memoryD1() } });
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  // a first visit opens on the edition's first story
  await page.goto(`${server.url}/${lang}/index.html`);
  await page.waitForSelector('#rBody p');
  assert.strictEqual(await page.evaluate(() => document.documentElement.lang), lang, 'page language');
  assert.strictEqual(await page.evaluate(() => document.documentElement.dir), L.dir, 'page direction');
  await page.goto(`${server.url}/${lang}/index.html#home`);
  await page.waitForSelector('#home:not([hidden])');
  // its own saved progress, apart from the Arabic and English editions
  const keys = await page.evaluate(() => Object.keys(localStorage));
  assert(keys.length && keys.every(k => k === 'qisas-lang' || k.startsWith(lang + ':')), 'stored keys carry the language prefix: ' + keys.join(', '));
  // every section is switched off: no link to one on the sections screen
  const off = await page.evaluate(() => LANG_OFF);
  assert(off.includes('prophets') && off.includes('tadabbur'), 'untranslated sections off');
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll('a[href="#prophets"], a[href="#tadabbur"]')].filter(a => a.offsetParent).length), 0, 'no visible link to a switched-off section');
  // the language switch lists every live edition, this one marked
  await page.click('#home .lang-sw');
  await page.waitForSelector('.lang-sheet.in');
  const names = await page.$$eval('.lang-pick', l => l.map(a => [a.dataset.lang, a.classList.contains('on'), a.getAttribute('href')]));
  assert(names.length >= 3 && names.some(n => n[0] === 'ar' && n[2] === '../') && names.some(n => n[0] === lang && n[1]), 'language list: ' + JSON.stringify(names));
  await page.keyboard.press('Escape');
  // a story: its title, its ayah tokens, and the ayah sheet with this language's translation
  const slug = await page.evaluate(() => STORIES[0].slug);
  await page.goto(`${server.url}/${lang}/index.html#${slug}`);
  await page.waitForSelector('#rBody .v[data-r]');
  await page.click('#rBody .v[data-r]');
  await page.waitForFunction(() => document.querySelector('#gSrc') && !document.querySelector('#gSrc').hidden && document.querySelector('#gSrc').textContent, null, { timeout: 8000 });
  assert.strictEqual(await page.$eval('#gSrc', e => e.textContent), L.verses.label, 'ayah sheet names the translation');
  // under the story: where this language's ayah meanings come from (the app gives the summary its own UI text)
  assert(await page.evaluate(n => [...document.querySelectorAll('details.sources li')].some(li => li.textContent === n), L.sourcesNote), 'sources name the translation');
  assert.deepStrictEqual(errors, [], 'no errors');
  console.log(`${lang} edition ok: ${names.length} languages, story ${slug}`);
  await browser.close(); await server.close();
})().catch(e => { console.error(e); process.exit(1); });
