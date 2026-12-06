// The English edition swaps the Arabic UI texts of each src file by exact match (i18n/en/<file>.json, scripts/i18n.mjs).
// The build already stops when a pair no longer matches; these checks make the test suite say so too, and also fail on
// an Arabic UI text that reaches the English page untranslated (the build only warns about that without --strict),
// and on a pair of another language (i18n/<lang>/<file>.json) whose Arabic text the English list no longer has.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { translateSource, leftovers } from '../scripts/i18n.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const en = path.join(root, 'i18n/en');
const files = fs.readdirSync(en).filter(f => /\.(js|html|css)\.json$/.test(f)).map(f => f.slice(0, -5)).filter(f => fs.existsSync(path.join(root, 'src', f)));

test('every English pair still finds its Arabic text, and no Arabic UI text is left in the English code', () => {
  assert.ok(files.length > 10);
  const left = [];
  for (const f of files) {
    const out = translateSource(root, f, fs.readFileSync(path.join(root, 'src', f), 'utf8'));
    if (f.endsWith('.js') || f.endsWith('.html')) left.push(...leftovers(root, f, out));
  }
  assert.deepStrictEqual(left.map(l => l.join(':')), []);
});

test("another language's pairs all belong to an English pair", () => {
  for (const lang of fs.readdirSync(path.join(root, 'i18n'))) {
    const d = path.join(root, 'i18n', lang);
    if (lang === 'en' || !fs.statSync(d).isDirectory()) continue;
    for (const f of fs.readdirSync(d).filter(f => /\.(js|html|css)\.json$/.test(f))) {
      const froms = new Set(fs.existsSync(path.join(en, f)) ? JSON.parse(fs.readFileSync(path.join(en, f), 'utf8')).map(p => p[0]) : []);
      const stale = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')).filter(p => !froms.has(p[0]));
      assert.deepStrictEqual(stale.map(p => p[0].slice(0, 60)), [], `i18n/${lang}/${f}`);
    }
  }
});
