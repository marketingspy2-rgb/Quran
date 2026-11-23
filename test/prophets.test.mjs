// The prophets section: verses are never typed by the writer, the build pastes them from the mushaf text.
import test from 'node:test';
import assert from 'node:assert';
import { quran, pageOf, fold, resolve, parseProphet, renderChapter, countName, loadProphets, PLACE_IDS } from '../scripts/prophets.mjs';

const md = (body, meta = {}) => '> مسودة\n\n```json\n' + JSON.stringify({
  id: 'nuh', kind: 'prophet', name: 'نوح', title: 'نوح عليه السلام', tagline: 'سطر قصير', order: 3, places: ['judi'],
  forms: ['نوح', 'نوحا'], sources: ['السعدي'],
  appearances: [{ s: 71, a: '1-28', w: 'main', angle: 'السورة كلها على لسان نوح وهو يشتكي لربه.' }],
  ...meta,
}) + '\n```\n\n# نوح\n\n' + body;
const CH = '## فصل\n\n:: وش في الفصل\n\nكلام قبل [[71:1|إنا أرسلنا نوحا]] وكلام بعد.\n\n[[71:26]]\n\n?? سؤال؟\n';

test('the mushaf text is whole: 114 surahs, 6236 verses, no basmala glued to verse one', () => {
  const q = quran();
  assert.strictEqual(Object.keys(q).length, 114);
  assert.strictEqual(Object.values(q).reduce((n, v) => n + v.length, 0), 6236);
  assert.strictEqual(q[1].length, 7);
  assert.ok(fold(q[2][0]).startsWith('الم'));
  assert.ok(!fold(q[112][0]).startsWith('بسم'));
  assert.strictEqual(pageOf(1, 1), 1);
  assert.strictEqual(pageOf(114, 6), 604);
});

test('a token gives the exact verse text, with tashkeel, and a fragment gives only its words', () => {
  const whole = resolve('112:1', 't');
  assert.strictEqual(fold(whole.verses[0].text), 'قل هو الله احد');
  assert.ok(/[ً-ْ]/.test(whole.verses[0].text));
  const part = resolve('20:12|فاخلع نعليك', 't');
  assert.strictEqual(fold(part.text), 'فاخلع نعليك');
  assert.strictEqual(resolve('7:59-61', 't').verses.length, 3);
});

test('wrong references and wrong words stop the build', () => {
  assert.throws(() => resolve('112:9', 't'), /has 4 verses/);
  assert.throws(() => resolve('115:1', 't'), /no surah/);
  assert.throws(() => resolve('20:12|فاخلع حذاءك', 't'), /are not in/);
  assert.throws(() => resolve('abc', 't'), /not a verse reference/);
});

test('a story parses into chapters, and its verses are rendered from the mushaf', () => {
  const s = parseProphet(md(CH), 'nuh.md');
  assert.strictEqual(s.chapters.length, 1);
  const html = renderChapter(s.chapters[0]);
  assert.ok(html.includes('data-r="71:1"') && html.includes('data-r="71:26"'));
  assert.ok(fold(html.replace(/<[^>]+>/g, '')).includes(fold('لا تذر على الأرض')));
});

test('a story with a broken token, an unknown place or no appearances is refused', () => {
  assert.throws(() => parseProphet(md(CH.replace('71:26', '71:99')), 'nuh.md'), /28 verses/);
  assert.throws(() => parseProphet(md(CH, { places: ['mars'] }), 'nuh.md'), /unknown place/);
  assert.throws(() => parseProphet(md(CH, { appearances: [] }), 'nuh.md'), /appearances/);
  assert.throws(() => parseProphet(md(CH, { id: 'hud' }), 'nuh.md'), /"id"/);
  assert.ok(PLACE_IDS.includes('makkah'));
});

test('name counts come from the mushaf itself', () => {
  assert.strictEqual(countName(['نوح', 'نوحا']), 43);
  assert.strictEqual(countName(['موسى']), 136);
  assert.strictEqual(countName(['يوسف']), 27);
});

test('all real stories load, link only to stories that exist, and quote only real verses', () => {
  const d = loadProphets();
  assert.ok(d.stories.length >= 30, 'stories: ' + d.stories.length);
  const ids = new Set(d.stories.map(s => s.id));
  assert.strictEqual(ids.size, d.stories.length);
  for (const s of d.stories) {
    for (const r of s.related || []) assert.ok(ids.has(r.id), `${s.id} links to ${r.id}`);
    for (const c of s.chapters) assert.ok(renderChapter(c).length > 200, `${s.id}: ${c.title}`);
  }
  for (const id of ['adam', 'nuh', 'ibrahim', 'musa', 'isa', 'muhammad-makkah']) assert.ok(ids.has(id), id);
});
