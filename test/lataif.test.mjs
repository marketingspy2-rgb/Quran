import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLataif, TYPES } from '../scripts/lataif.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const content = JSON.parse(fs.readFileSync(path.join(root, 'content/lataif/lataif.json'), 'utf8'));

test('every mushaf page has at least one note, in mushaf order, the first 8 kinds all used', () => {
  const { data, index } = loadLataif(root);
  assert.strictEqual(data.pages, 604, 'all 604 pages covered');
  assert.ok(data.total >= 650, `at least 650 notes (got ${data.total})`);
  for (const t of TYPES.slice(0, 8)) assert.ok(index.some(r => r[4] === TYPES.indexOf(t)), `type ${t.k} is used`);
  assert.strictEqual(data.surahs.reduce((a, b) => a + b, 0), data.total);
});

test('every note cites a known book with a real quote, and reviewer flags never ship', () => {
  const books = new Set(['ابن عاشور، التحرير والتنوير', 'الزمخشري، الكشاف', 'الرازي، مفاتيح الغيب', 'أبو السعود، إرشاد العقل السليم', 'البقاعي، نظم الدرر', 'الآلوسي، روح المعاني', 'أبو حيان، البحر المحيط', 'السعدي، تيسير الكريم الرحمن', 'ابن كثير، تفسير القرآن العظيم', 'البغوي، معالم التنزيل', 'القرطبي، الجامع لأحكام القرآن', 'التفسير الميسر', 'ابن عثيمين، تفسير القرآن الكريم']);
  for (const e of content.items) for (const s of e.src) {
    assert.ok(books.has(s.n), `${e.id}: unknown book ${s.n}`);
    assert.ok(s.q.replace(/[^\u0621-\u064A]+/g, ' ').trim().split(' ').length >= 6, `${e.id}: source quote too short`);
  }
  const { surahs } = loadLataif(root);
  const shipped = JSON.stringify(surahs);
  assert.ok(!shipped.includes('"flag"'), 'flags are not shipped');
  for (const e of content.items.filter(x => x.flag).slice(0, 20)) assert.ok(!shipped.includes(e.flag), 'flag text is not shipped');
});

test('malformed content is refused', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lataif-'));
  fs.mkdirSync(path.join(dir, 'content/lataif'), { recursive: true });
  const good = { id: '2-2-kalima', s: 2, a: '2', p: 2, type: 'kalima', title: 'ليش «ذلك»؟', quote: 'ذَٰلِكَ الْكِتَابُ', body: 'نص', src: [{ b: 'alusi', n: 'الآلوسي، روح المعاني', q: 'والإشارة بذلك للتعظيم وتنزيل البعد' }] };
  const write = items => fs.writeFileSync(path.join(dir, 'content/lataif/lataif.json'), JSON.stringify({ items }));
  write([good]); assert.strictEqual(loadLataif(dir).data.total, 1);
  write([{ ...good, src: [] }]); assert.throws(() => loadLataif(dir), /source/);
  write([{ ...good, type: 'ijaz' }]); assert.throws(() => loadLataif(dir), /unknown type/);
  write([{ ...good, quote: 'ذلك الكتاب' }]); assert.throws(() => loadLataif(dir), /tashkeel/);
  write([{ ...good, type: 'mutashabih' }]); assert.throws(() => loadLataif(dir), /pair/);
  write([good, { ...good, id: '1-2-kalima', s: 1 }]); assert.throws(() => loadLataif(dir), /mushaf order/);
  write([good, good]); assert.throws(() => loadLataif(dir), /duplicate/);
});
