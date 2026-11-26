import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadExtra, EXTRA } from '../scripts/extra.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { hub, files } = loadExtra(root);

test('every second-wave section that has content loads, and the hub lists it with its count', () => {
  for (const sec of EXTRA) {
    if (!fs.existsSync(path.join(root, 'content/extra', sec.id + '.json'))) continue;
    const h = hub.find(x => x.id === sec.id); assert.ok(h, `${sec.id} on the hub`);
    assert.ok(files[sec.id].items.length > 0, `${sec.id} has items`);
    assert.strictEqual(h.n, files[sec.id].items.length);
  }
});

test('every entry cites a book with its words, and reviewer flags never ship', () => {
  for (const [id, d] of Object.entries(files)) {
    if (id.endsWith('-ayat')) continue;
    const text = JSON.stringify(d);
    assert.ok(!/"flag"/.test(text), `${id}: a flag leaked into the app data`);
    for (const e of d.items) assert.ok(e.src.length && e.src.every(s => s.n && s.q.length > 10), `${id}/${e.id}: source with a quote`);
  }
});

test('each section keeps its own fields (who/when, names, known, places on the map)', () => {
  const need = { duas: ['who', 'when'], names: ['s', 'names'], people: ['known'], animals: ['animal'], places: ['lat', 'lon', 'cert', 'where'], mawqif: ['feel'], akhira: ['topic'] };
  for (const [id, keys] of Object.entries(need)) {
    if (!files[id]) continue;
    for (const e of files[id].items) for (const k of keys) assert.ok(e[k] !== undefined && e[k] !== '', `${id}/${e.id}: ${k}`);
  }
  if (files.names) assert.deepStrictEqual(files.names.items.map(e => e.s), Array.from({ length: 114 }, (_, i) => i + 1), 'one entry per surah, in order');
  if (files.places) {
    const m = files.places.map; assert.ok(m && m.land.length > 1000, 'the base map ships with the places');
    for (const e of files.places.items) assert.ok(e.lat > m.box.s && e.lat < m.box.n && e.lon > m.box.w && e.lon < m.box.e, `${e.id} is on the map`);
  }
});

test('بين الجنة والنار: the verse index is in mushaf order and links only to real entries', () => {
  const ix = files['akhira-ayat']; if (!ix) return;
  const ids = new Set(files.akhira.items.map(e => e.id));
  let last = 0;
  for (const v of ix.items) {
    const k = v.s * 1000 + v.a; assert.ok(k > last, `${v.s}:${v.a} in order, once`); last = k;
    assert.ok(['jannah', 'nar', 'bayn'].includes(v.g)); assert.ok(v.t.length > 3);
    if (v.e) assert.ok(ids.has(v.e), `${v.s}:${v.a} links to ${v.e}`);
  }
});

test('اختبار المفردات: four different options, the word inside its verse', () => {
  const d = files.gharib; if (!d) return;
  for (const e of d.items) {
    assert.strictEqual(new Set([e.r, ...e.x]).size, 4, `${e.id}: four different options`);
    assert.ok(e.q.includes(e.w), `${e.id}: word in quote`);
  }
});
