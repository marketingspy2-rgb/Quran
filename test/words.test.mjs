import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWords, loadWords, normAr } from '../scripts/words.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'words-'));
const names = buildWords(root, out);
const rd = f => JSON.parse(fs.readFileSync(path.join(out, 'words', f), 'utf8'));
const index = rd('index.json'), content = rd('content.json'), occ = rd('occ.json'), q = rd('q.json');

test('the words build writes its five files', () => {
  assert.deepEqual(names.sort(), ['words/content.json', 'words/index.json', 'words/lex.json', 'words/occ.json', 'words/q.json']);
});

test('the Quran text is whole: 114 surahs, 6236 verses', () => {
  assert.equal(q.length, 114);
  assert.equal(q.reduce((n, s) => n + s.length, 0), 6236);
  assert.equal(index.names.length, 114);
});

test('every word points at a real root and a real place in the text', () => {
  const flat = q.flat();
  assert.equal(index.lem.length, occ.length);
  index.lem.forEach(([, ri, n], i) => {
    assert.ok(index.roots[ri], 'root of word ' + i);
    assert.equal(occ[i].length, n * 2);
    for (let k = 0; k < occ[i].length; k += 2) assert.ok(occ[i][k + 1] < flat[occ[i][k]].split(' ').length, `word ${i} occurrence ${k / 2}`);
  });
});

test('a root count is the sum of its words', () => {
  const sum = new Array(index.roots.length).fill(0);
  for (const [, ri, n] of index.lem) sum[ri] += n;
  index.roots.forEach((r, i) => assert.equal(r[1], sum[i], 'root ' + r[0]));
});

test('written entries carry no unfilled placeholder and every example lights a word', () => {
  const texts = [];
  const walk = o => { if (typeof o === 'string') texts.push(o); else if (o && typeof o === 'object') Object.values(o).forEach(walk); };
  walk(content);
  for (const t of texts) assert.ok(!/\{[ns]:/.test(t), t);
  for (const e of content.roots) for (const s of e.senses) assert.ok(s.ex.length >= 2, e.root);
  for (const e of content.furuq) for (const w of e.words) assert.ok(w.ex.length >= 2 && w.n > 0, e.id);
  assert.ok(content.roots.length >= 60 && content.furuq.length >= 25 && content.maps.length >= 8);
});

test('the quiz has enough to ask about: every pair word has its own clue', () => {
  for (const e of content.furuq) {
    const clues = e.words.map(w => w.clue);
    assert.ok(clues.every(Boolean), e.id);
    assert.equal(new Set(clues).size, clues.length, e.id);
  }
});

test('known counts hold', () => {
  const W = loadWords(root);
  assert.equal(W.byRoot.get('رحم').n, index.roots.find(r => r[0] === 'رحم')[1]);
  assert.equal(W.byRoot.get('لبب').n, 16);
  assert.equal(normAr('الرَّحْمَٰنِ'), 'الرحمن');
});
