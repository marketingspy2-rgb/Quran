import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadExtra, EXTRA } from '../scripts/extra.mjs';
import { ULUM, ULUM_SHELVES, HURUF } from '../scripts/ulum.mjs';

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
    for (const e of d.items) {
      assert.ok(e.src.every(s => s.n && s.q.length > 10), `${id}/${e.id}: every source has its book and words`);
      assert.ok(e.src.length || (e.hd && e.hd.length), `${id}/${e.id}: a book or a Sahih hadith behind it`);
    }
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

test('علوم القرآن: one hub card, shelves list only sections with content, and they stay off the sections page', () => {
  const have = ULUM.filter(x => files[x.id]).map(x => x.id);
  const u = hub.find(x => x.id === 'ulum');
  if (!have.length) return assert.ok(!u, 'no hub without content');
  assert.strictEqual(u.kind, 'hub'); assert.strictEqual(u.n, have.length);
  assert.deepStrictEqual(u.shelves.flatMap(s => s[2]).sort(), have.slice().sort());
  for (const s of u.shelves) assert.ok(ULUM_SHELVES.some(x => x[0] === s[0]));
  for (const id of have) assert.ok(hub.find(x => x.id === id).ulum, `${id} is marked as part of the hub`);
});

test('علوم القرآن: each section ships its interactive fields', () => {
  const d = id => files[id] ? files[id].items : [];
  for (const e of d('nuzul')) assert.ok(typeof e.yr === 'number' && e.when, `nuzul/${e.id}: year and when`);
  const yrs = d('nuzul').map(e => e.yr); assert.deepStrictEqual(yrs, yrs.slice().sort((a, b) => a - b), 'stations in time order');
  for (const e of d('mutashabih')) { assert.strictEqual(e.v.length, 2, `${e.id}: two verses`); assert.ok(e.da && e.db && e.ask, `${e.id}: the difference and the question`); }
  for (const e of d('fadail')) assert.ok(e.hd && e.hd.every(h => h.q && h.k && ['البخاري', 'مسلم'].some(n => h.n.includes(n))) || e.g === 'tanbih', `fadail/${e.id}: a Sahih hadith`);
  for (const e of d('qiraat').filter(e => e.qr)) assert.ok(/حفص/.test(e.qr[0].who) && e.qr.length >= 2, `qiraat/${e.id}: Hafs first`);
  for (const e of d('waqf').filter(e => e.cut)) for (const st of e.cut.stops) assert.ok(e.cut.q.startsWith(st.at), `waqf/${e.id}: stop inside the verse`);
  for (const e of d('wujuh').filter(e => e.faces)) assert.ok(e.faces.length >= 3 && e.faces.every(f => f.q && f.m), `wujuh/${e.id}: faces`);
  for (const e of d('manahij').filter(e => e.book)) assert.ok(e.died && e.kind, `manahij/${e.id}: died and kind`);
  if (files.makki) assert.strictEqual(files.makki.meta.length, 114, 'all surahs on the mosaic');
  if (files.nuzul) assert.strictEqual(files.nuzul.meta.length, 114);
  assert.strictEqual(HURUF.length, 29); if (files.huruf) assert.strictEqual(files.huruf.huruf.length, 29);
});
