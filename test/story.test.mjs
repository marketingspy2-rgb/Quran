import test from 'node:test';
import assert from 'node:assert';
import { parseStory, renderStory, norm } from '../scripts/story.mjs';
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
  assert.strictEqual(s.title, 'التجربة');
  assert.strictEqual(s.sub, 'قصة قصيرة.');
  assert.strictEqual(s.slug, 'al-ikhlas');
  assert.deepStrictEqual(s.paras[0].map(x => x.t), ['text', 'verse', 'text', 'quote', 'text']);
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

test('all real stories parse, in reading order from الناس to النبأ', () => {
  const all = loadStories();
  assert.strictEqual(all.length, 41);
  assert.strictEqual(all[0].name, 'الناس');
  assert.strictEqual(all.at(-1).title, 'النبأ: الحلقة الثانية');
  for (const s of all) {
    assert.ok(s.paras.length > 5, s.file + ' has a body');
    assert.ok(s.sources.length > 0, s.file + ' has sources');
  }
});
