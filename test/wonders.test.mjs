import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWonders, checkEntry, loadQuran, buildWonders, renderBody, buildFilm } from '../scripts/wonders.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const Q = loadQuran(root);
const entry = (verse, extra = '') => `@@ test-one
title: تجربة
hook: سؤال التجربة؟
level: istinbat
${extra}v: 112:1 | ${verse}
src: مصدر التجربة.
quiz: سؤال؟ | *صح | غلط
---
أول فقرة فيها **قُلْ هُوَ اللَّهُ أَحَدٌ** وكلمة **مهمة**.

- نقطة أولى
- نقطة ثانية
`;

test('parses an entry: fields, highlighted word, quiz', () => {
  const [e] = parseWonders(entry('قُلْ هُوَ اللَّهُ [أَحَدٌ]'), '01-furuq.txt');
  assert.strictEqual(e.id, 'test-one');
  assert.strictEqual(e.cat, 'furuq');
  assert.deepStrictEqual([e.v[0].s, e.v[0].a], [112, 1]);
  assert.deepStrictEqual(e.quiz, { q: 'سؤال؟', o: ['صح', 'غلط'], r: 0 });
  assert.deepStrictEqual(checkEntry(e, Q), []);
  const html = renderBody(e.body);
  assert.ok(html.includes('<b class="wn-q">قُلْ هُوَ اللَّهُ أَحَدٌ</b>') && html.includes('<strong>مهمة</strong>') && html.includes('<li>نقطة ثانية</li>'));
});

test('a verse with a wrong word is refused', () => {
  const [e] = parseWonders(entry('قُلْ هُوَ اللَّهُ [كَبِيرٌ]'), '01-furuq.txt');
  assert.throws(() => checkEntry(e, Q));
});

test('a verse with wrong tashkeel is reported', () => {
  const [e] = parseWonders(entry('قُلْ هُوَ اللَّهُ [أَحَدٍ]'), '01-furuq.txt');
  assert.ok(checkEntry(e, Q).length > 0);
});

test('a contested entry must carry a note', () => {
  assert.throws(() => { const [e] = parseWonders(entry('قُلْ هُوَ اللَّهُ [أَحَدٌ]').replace('level: istinbat', 'level: khilaf'), '01-furuq.txt'); checkEntry(e, Q); });
});

test('the whole section: over 100 entries, every verse matches the mushaf', () => {
  const { data, warnings } = buildWonders(root);
  assert.deepStrictEqual(warnings, []);
  assert.ok(data.items.length >= 100);
  assert.strictEqual(data.cats.length, 9);
  for (const c of data.cats) assert.ok(c.n >= 8, `${c.id} has entries`);
  for (const x of data.items) {
    assert.ok(x.title && x.hook && x.src && x.v.length, x.id);
    assert.ok(x.v.every(v => v.pg >= 1 && v.pg <= 604), `${x.id}: page`);
    if (x.level === 'khilaf') assert.ok(x.note, `${x.id}: contested entries explain the disagreement`);
  }
});

test('the film «كل شيء زوجين»: every verse piece comes from the mushaf text, whole words, no stray pause marks', () => {
  const f = buildFilm(root);
  assert.ok(f && f.scenes.length >= 10, 'film has its scenes');
  const all = [f.open, ...f.scenes, f.end].flatMap(x => x.v);
  for (const v of all) {
    assert.ok(v.t && v.ref, 'verse text and reference');
    assert.ok(!/^[ۖ-ۭ]|[ۖ-ۭ]$/.test(v.t), 'no pause mark at an edge: ' + v.t);
  }
  const simple = JSON.parse(fs.readFileSync(path.join(root, 'data/quran-simple.json'), 'utf8'));
  assert.strictEqual(f.end.v[0].t, simple[51][48], 'the film ends on all of الذاريات ٤٩');
  assert.match(f.end.v[0].ref, /الذاريات/);
});
