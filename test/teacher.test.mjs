import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTeacher } from '../scripts/teacher.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('every Juz Amma lesson passes the source checks', () => {
  const { index, files, problems } = loadTeacher(root);
  assert.deepStrictEqual(problems, []);
  assert.strictEqual(index.length, 37);
  for (let s = 78; s <= 114; s++) {
    const L = files[s]; assert.ok(L, `lesson ${s}`);
    assert.ok(L.verses.length >= 3 && L.verses.length === L.ayat[1] - L.ayat[0] + 1, `verses of ${s} come from the mushaf text`);
  }
});

// A copy of one lesson in a scratch root, so a single field can be broken on purpose.
function withLesson(edit) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'teacher-'));
  fs.mkdirSync(path.join(tmp, 'data')); fs.mkdirSync(path.join(tmp, 'content/stories'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'content/teacher'));
  fs.copyFileSync(path.join(root, 'data/quran-simple.json'), path.join(tmp, 'data/quran-simple.json'));
  const story = fs.readdirSync(path.join(root, 'content/stories')).find(f => f.startsWith('105-'));
  fs.copyFileSync(path.join(root, 'content/stories', story), path.join(tmp, 'content/stories', story));
  const L = JSON.parse(fs.readFileSync(path.join(root, 'content/teacher/105.json'), 'utf8'));
  edit(L);
  fs.writeFileSync(path.join(tmp, 'content/teacher/105.json'), JSON.stringify(L));
  try { return loadTeacher(tmp).problems; } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

test('the copy of a good lesson passes', () => assert.deepStrictEqual(withLesson(() => {}), []));

test('a word meaning that is not quoted in the story is rejected', () => {
  const p = withLesson(L => { L.words[0].m = 'معنى من عندي'; });
  assert.ok(p.some(x => x.includes('not quoted word for word')), p.join('\n'));
});

test('a word that is not in the verse it names is rejected', () => {
  const p = withLesson(L => { L.words[0].a = 1; L.words[0].w = 'كلمة غير موجودة'; });
  assert.ok(p.some(x => x.includes('is not in verse')), p.join('\n'));
});

test('a long «quote» that is in neither the story nor the verses is rejected', () => {
  const p = withLesson(L => { L.close.say = 'قال المفسر: «هذه جملة طويلة لم ترد في القصة»'; });
  assert.ok(p.some(x => x.includes('quote not found')), p.join('\n'));
});
