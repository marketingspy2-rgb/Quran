// Content checks for the daily tadabbur section.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTadabbur } from '../scripts/tadabbur.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const words = s => s.trim().split(/\s+/).length;

test('the year has 365 days in 13 journeys, verses unchanged', () => {
  const t = loadTadabbur(root);
  assert.equal(t.total, 365);
  assert.equal(t.index.journeys.length, 13);
  assert.deepEqual(t.index.journeys.map(j => j.days.length), [30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 5]);
  assert.match(t.versesHash, /^[0-9a-f]{16}$/);
});

test('every day is complete and readable in a few minutes', () => {
  const t = loadTadabbur(root);
  for (const j of t.index.journeys) {
    t.files[j.id].forEach((e, i) => {
      const at = `${j.id} day ${i + 1}`;
      const n = words(e.td.join(' '));
      assert.ok(e.td.length >= 2 && n >= 100 && n <= 200, `${at}: tadabbur length ${n}`);
      assert.ok(words(e.am) >= 10, `${at}: amal`);
      assert.ok(/؟\s*$/.test(e.su), `${at}: sual ends with a question mark`);
      assert.ok(!/[—–]/.test(e.td.join(' ') + e.am + e.su), `${at}: no dashes`);
      assert.ok(!('flag' in e), `${at}: reviewer notes are not shipped`);
    });
  }
});

test('moods point at real journeys', () => {
  const t = loadTadabbur(root);
  const ids = new Set(t.index.journeys.map(j => j.id));
  for (const m of t.index.moods) for (const id of m.j) assert.ok(ids.has(id), `${m.t} -> ${id}`);
});
