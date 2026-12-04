// The other languages (i18n/langs.json): their ayah meanings files, the checker translators run on every story,
// the story parser in another language, and the Worker serving a language's folder.
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, OTHER, checkToken, words, loadVerses } from '../scripts/langs.mjs';
import { parseStoryEn, renderSources, SURAH_EN } from '../scripts/story.mjs';
import worker, { cleanMessage } from '../worker/index.js';
import { memoryKV } from './worker-server.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('every language is fully described, and its published ayah meanings are all there and clean', () => {
  assert.deepStrictEqual(OTHER, ['id', 'ur', 'tr', 'fr', 'bn', 'ms']);
  for (const k of OTHER) {
    const L = LANGS[k];
    for (const f of ['native', 'dir', 'wpm', 'episode', 'ayahs', 'ayahsText', 'sourcesLabel', 'sourcesNote']) assert.ok(L[f], `${k}.${f}`);
    assert.ok(L.verses && L.verses.label && L.verses.source, `${k}.verses`);
    assert.ok(Array.isArray(L.sections) || L.sections === 'all', `${k}.sections`);
    const v = loadVerses(k);
    assert.strictEqual(v.length, 115, k);
    assert.strictEqual(v.slice(1).reduce((n, s) => n + s.length, 0), 6236, `${k}: 6236 ayahs`);
    for (let s = 1; s <= 114; s++) for (const t of v[s]) {
      assert.ok(t && t.trim() === t, `${k} ${s}: empty or untrimmed ayah`);
      assert.ok(!/\[\s*[0-9০-৯]+\s*\]|`|[ﹰ-ﻼ]/.test(t), `${k} ${s}: footnote mark, typewriter quote or presentation form left: ${t.slice(0, 60)}`);
    }
  }
});

test('an ayah token must be copied from the published translation (brackets and "..." allowed)', () => {
  const id = loadVerses('id');
  assert.strictEqual(id[93][2], 'Tuhan-mu tiada meninggalkan kamu dan tiada (pula) benci kepadamu');
  assert.ok(checkToken('id', id, '93:3', 'Tuhan-mu tiada meninggalkan kamu dan tiada (pula) benci kepadamu'));
  assert.ok(checkToken('id', id, '93:3', 'Tuhan-mu tiada meninggalkan kamu dan tiada benci kepadamu'), 'words in (brackets) may be left out');
  assert.ok(checkToken('id', id, '93:3', 'tuhan-mu tiada meninggalkan kamu ... benci kepadamu'), '"..." skips words, case does not count');
  assert.ok(!checkToken('id', id, '93:3', 'Tuhanmu tidak meninggalkan kamu'), 'a different wording is refused');
  assert.ok(!checkToken('id', id, '93:4', 'Tuhan-mu tiada meninggalkan kamu'), 'the wrong ayah is refused');
  assert.ok(checkToken('id', id, '93:1-2', `${id[93][0]} ${id[93][1]}`), 'a range of ayahs');
  const tr = loadVerses('tr');
  assert.ok(checkToken('tr', tr, '93:3', 'RABBİN SENİ NE BIRAKTI'), 'Turkish dotted and dotless i');
  const ur = loadVerses('ur');
  assert.ok(checkToken('ur', ur, '93:3', ur[93][2].replace(/ی/g, 'ي')), 'Urdu: Arabic and Persian yeh are the same letter');
  assert.deepStrictEqual(words('fr', 'C’est Toi [Seul]').map(w => w[0]), ["c'est", 'toi', 'seul']);
});

test('a story in another language: its own word for "Episode", its "Ayahs X to Y", and its sources note', () => {
  const L = LANGS.fr;
  const md = '> Brouillon.\n\n# Al-Baqarah : Épisode 2 (Versets 30 à 39)\n\nUn paragraphe {{2:30|Et lorsque Ton Seigneur confia aux Anges}}.\n\n<details>\n<summary>Sources</summary>\n\n- Ibn Kathir\n</details>\n';
  const s = parseStoryEn(md, '002-al-baqarah-2.md', L, SURAH_EN);
  assert.strictEqual(s.title, 'Al-Baqarah: Épisode 2');
  assert.strictEqual(s.sub, 'Versets 30 à 39');
  assert.throws(() => parseStoryEn(md.replace('Épisode 2', 'Episode 2'), '002-al-baqarah-2.md', L, SURAH_EN), /must say "Épisode 2"/);
  const html = renderSources(s, L);
  assert.match(html, /<summary>Sources<\/summary>/);
  assert.ok(html.includes('Hamidullah'), 'names the translation of the ayahs');
  // English stays exactly as it was
  assert.match(renderSources(s, 'en'), /Saheeh International/);
});

test('the Worker opens a language folder and takes contact messages from every edition', async () => {
  const APP = memoryKV();
  APP.map.set('f:index.html', { value: new TextEncoder().encode('<p>ar</p><script>var SITE_CFG=null;</script>').buffer, metadata: { t: 'text/html', h: 'a' } });
  APP.map.set('f:id/index.html', { value: new TextEncoder().encode('<p>id</p><script>var SITE_CFG=null;</script>').buffer, metadata: { t: 'text/html', h: 'b' } });
  const get = p => worker.fetch(new Request('https://app.test' + p, { headers: { Accept: 'text/html' } }), { APP });
  assert.match(await (await get('/id/')).text(), /<p>id<\/p>/, '/id/ opens the Indonesian edition');
  assert.match(await (await get('/id/index.html')).text(), /<p>id<\/p>/);
  assert.match(await (await get('/xx/')).text(), /<p>ar<\/p>/, 'an unknown folder falls back to Arabic');
  for (const l of ['ar', 'en', ...OTHER]) assert.strictEqual(cleanMessage({ text: 'hello there', lang: l }).m.lang, l);
  assert.strictEqual(cleanMessage({ text: 'hello there', lang: 'xx' }).m.lang, 'ar');
});

test('the build lists a language only once it has stories', async () => {
  const { liveLangs } = await import('../scripts/build.mjs');
  const live = liveLangs(root);
  assert.ok(live.includes('ar') && live.includes('en'));
  for (const k of OTHER) assert.strictEqual(live.includes(k), fs.existsSync(path.join(root, `content-${k}/stories`)) && fs.readdirSync(path.join(root, `content-${k}/stories`)).some(f => f.endsWith('.md')), k);
});
