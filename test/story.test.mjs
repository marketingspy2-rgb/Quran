import test from 'node:test';
import assert from 'node:assert';
import { parseStory, parsePages, renderStory, norm } from '../scripts/story.mjs';
import { loadStories } from '../scripts/build.mjs';

const md = `> مسودة، لم تُراجع شرعيًا بعد.

# التجربة

قصة قصيرة.

أول فقرة فيها **قُلْ هُوَ اللَّهُ أَحَدٌ**، وبعدها *آية من سورة ثانية*.

وش رأيك؟

<details>
<summary>المصادر</summary>

- مصدر واحد.

</details>`;

test('parses title, subtitle, verses and sources', () => {
  const s = parseStory(md, '112-al-ikhlas.md');
  assert.strictEqual(s.title, 'الإخلاص');
  assert.strictEqual(s.name, 'الإخلاص');
  assert.strictEqual(s.juz, 30);
  assert.strictEqual(s.sub, 'قصة قصيرة.');
  assert.strictEqual(s.slug, 'al-ikhlas');
  assert.deepStrictEqual(s.paras[0].segs.map(x => x.t), ['text', 'verse', 'text', 'quote', 'text']);
  assert.deepStrictEqual(s.sources, ['مصدر واحد.']);
  const { html } = renderStory(s);
  assert.match(html, /<span class="v">قُلْ هُوَ اللَّهُ أَحَدٌ<\/span>/);
  assert.match(html, /<span class="v q">آية من سورة ثانية<\/span>/);
  assert.match(html, /<p class="end">وش رأيك؟<\/p>/);
});

test('episode number must match its title', () => {
  assert.throws(() => parseStory(md.replace('# التجربة', '# التجربة: الحلقة الثانية'), '078-an-naba-1.md'));
  assert.doesNotThrow(() => parseStory(md.replace('# التجربة', '# التجربة: الحلقة الأولى'), '078-an-naba-1.md'));
});

test('narration words are matched to the text, extra paragraphs stay plain', () => {
  const s = parseStory(md, '112-al-ikhlas.md');
  const narration = { verses: ['قُلْ هُوَ اللَّهُ أَحَدٌ'], words: [['a.mp3', 0, 1, 'أول'], ['a.mp3', 1, 2, 'فقرة'], ['a.mp3', 2, 3, 'فيها']] };
  const { html, report } = renderStory(s, narration);
  assert.strictEqual(report.matched, 3);
  assert.match(html, /<span class="w" data-w="0">أول<\/span>/);
  assert.match(html, /data-v="0"/);
  assert.match(html, /<p class="end">وش رأيك؟<\/p>/, 'unnarrated paragraph has no word spans');
});

test('norm ignores tashkeel and punctuation', () => {
  assert.strictEqual(norm('«ودّعك»،'), norm('ودعك'));
});

test('newer story format: tagline in the title, headings, lists, notes, bold labels', () => {
  const md2 = `> مسودة، لم تُراجع شرعيًا بعد.

# سورة البقرة (الحلقة الحادية عشرة): ولكن ليطمئن قلبي

في الحلقة العاشرة، شي.

## أنا أحيي وأميت

**أَلَمْ تَرَ إِلَى الَّذِي حَاجَّ إِبْرَاهِيمَ**

- **الأكل.** ما خرب.
- **الحمار.** عظام.

(ورد في التفاسير أنه النمرود. ملاحظة تحريرية تحتاج مراجعة)

<details>
<summary>المصادر</summary>

- السعدي.

</details>`;
  const s = parseStory(md2, '002-al-baqarah-11.md');
  assert.strictEqual(s.title, 'البقرة: الحلقة الحادية عشرة');
  assert.strictEqual(s.sub, 'ولكن ليطمئن قلبي');
  assert.strictEqual(s.juz, 3);
  assert.deepStrictEqual(s.paras.map(p => p.k), ['p', 'h', 'p', 'ul', 'note']);
  const { html } = renderStory(s);
  assert.match(html, /<h2>أنا أحيي وأميت<\/h2>/);
  assert.match(html, /<li><strong>الأكل\.<\/strong> ما خرب\.<\/li>/);
  assert.match(html, /<span class="v">أَلَمْ تَرَ/);
  assert.match(html, /<p class="note">/);
  assert.throws(() => parseStory(md2, '002-al-baqarah-10.md'), /does not match/);
});

test('all real stories parse, in reading order from الناس back to الفاتحة', () => {
  const all = loadStories();
  // 291 stories, with النمل's 5 episodes replaced by its 9 mushaf pages (377 to 385).
  assert.strictEqual(all.length, 295);
  const naml = all.filter(s => s.num === 27);
  assert.deepStrictEqual(naml.map(s => s.pg), [377, 378, 379, 380, 381, 382, 383, 384, 385]);
  assert.deepStrictEqual(naml.map(s => s.ep), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.strictEqual(new Set(all.map(s => s.num)).size, 114);
  assert.strictEqual(all[0].name, 'الناس');
  assert.strictEqual(all.at(-2).title, 'البقرة: الحلقة الثانية عشرة');
  assert.strictEqual(all.at(-1).name, 'الفاتحة');
  for (const s of all) {
    assert.ok(s.paras.length > 5, s.file + ' has a body');
    assert.ok(s.sub, s.file + ' has a subtitle');
    assert.ok(s.sources.length > 0, s.file + ' has sources');
  }
});

test('glossary marks a hard verse word once, and skips words the story already explains', () => {
  const s = parseStory(md.replace('**قُلْ هُوَ اللَّهُ أَحَدٌ**', '**قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ**'), '112-al-ikhlas.md');
  const gl = [
    { id: 'ahad', match: ['احد'], surahs: [112] },
    { id: 'allah', match: ['الله'], surahs: [112] },
    { id: 'samad', match: ['الصمد'], surahs: [113] },
  ];
  const { html, report } = renderStory(s, null, gl);
  assert.deepStrictEqual(report.glossed, ['allah', 'ahad']);
  assert.strictEqual((html.match(/data-g="allah"/g) || []).length, 1, 'first occurrence only');
  assert.match(html, /<span class="g" data-g="ahad" role="button" tabindex="0">أَحَدٌ<\/span>/);
  assert.doesNotMatch(html, /data-g="samad"/, 'other surah');
  const explained = parseStory(md.replace('وش رأيك؟', '«أحد» يعني واحد. وش رأيك؟'), '112-al-ikhlas.md');
  assert.deepStrictEqual(renderStory(explained, null, gl).report.glossed, ['allah'], 'prose already explains أحد');
});

test('a surah told page by page becomes one entry per mushaf page', () => {
  const pmd = `> مسودة

# سورة التجربة مع المصحف

## صفحة ٣٧٧: من الآية ١ إلى الآية ١٣

افتح مصحفك.

**طس تِلْكَ آيَاتُ الْقُرْآنِ**

شرح الآية.

<details>
<summary>مصادر الصفحة</summary>

- السعدي.

</details>

## صفحة ٣٧٨: من الآية ١٤ إلى الآية ٢٢

قلبت الصفحة؟

**وَجَحَدُوا بِهَا**
`;
  const pages = parsePages(pmd, '027-an-naml.md');
  assert.strictEqual(pages.length, 2);
  assert.deepStrictEqual(pages.map(p => [p.slug, p.pg, p.ep, p.num, p.juz]), [['an-naml-p377', 377, 1, 27, 20], ['an-naml-p378', 378, 2, 27, 20]]);
  assert.strictEqual(pages[0].title, 'النمل: صفحة ٣٧٧');
  assert.strictEqual(pages[0].sub, 'من الآية ١ إلى الآية ١٣');
  assert.deepStrictEqual(pages[0].sources, ['السعدي.']);
  assert.deepStrictEqual(pages[1].sources, []);
  assert.ok(pages[0].paras.some(p => p.segs && p.segs.some(s => s.t === 'verse')));
  assert.throws(() => parsePages(pmd.replace('صفحة ٣٧٨', 'صفحة ٣٨٠'), '027-an-naml.md'), /does not follow/);
  assert.throws(() => parsePages(pmd.replace('## صفحة ٣٧٧: ', '## صفحة ٣٧٧ '), '027-an-naml.md'), /page heading/);
  assert.throws(() => parsePages(pmd, '027-an-naml-1.md'), /name must look like/);
});

test('illustrations sit after the paragraph they name, and a wrong anchor fails the build', async () => {
  const { placeFigures } = await import('../scripts/story.mjs');
  const s = parseStory(md, '112-al-ikhlas.md');
  const figs = placeFigures(s, [{ file: 'x.webp', after: 'أول فقرة فيها', alt: 'وصف', caption: 'تعليق' }]);
  assert.strictEqual(figs[0].at, 0);
  const html = renderStory(s, null, [], figs).html;
  assert.match(html, /<\/p>\n<figure class="art"><img src="illustrations\/x\.webp" alt="وصف"[^>]*><figcaption>تعليق<\/figcaption><\/figure>\n<p/);
  assert.throws(() => placeFigures(s, [{ file: 'y.webp', after: 'كلام مو موجود', alt: 'وصف' }]), /matches 0 paragraphs/);
});

test('every illustration in content/illustrations.json finds its story, file and paragraph', async () => {
  const { loadIllustrations } = await import('../scripts/build.mjs');
  const art = loadIllustrations(loadStories());
  assert.ok(Object.values(art).flat().length >= 1);
});

test('an illustration can open a section by its exact heading', async () => {
  const { placeFigures } = await import('../scripts/story.mjs');
  const s = parseStory('# الإخلاص\n\nقصة.\n\n## البداية\n\nفقرة عن البداية.\n\n## النهاية\n\nفقرة.', '112-al-ikhlas.md');
  const [f] = placeFigures(s, [{ file: 'x.webp', heading: 'البداية', alt: 'وصف' }]);
  assert.strictEqual(s.paras[f.at].k, 'h');
  assert.throws(() => placeFigures(s, [{ file: 'x.webp', heading: 'البدا', alt: 'وصف' }]), /matches 0/);
});
