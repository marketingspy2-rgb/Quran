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
    if (id.endsWith('-ayat') || id.endsWith('-jard') || /^khatma-t\d+$/.test(id)) continue; // verse indexes and the mushaf pages of رحلة ختمة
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
  for (const e of d('manahij').filter(e => e.book)) assert.ok(e.kind, `manahij/${e.id}: kind of book`);
  if (files.makki) assert.strictEqual(files.makki.meta.length, 114, 'all surahs on the mosaic');
  if (files.nuzul) assert.strictEqual(files.nuzul.meta.length, 114);
  assert.strictEqual(HURUF.length, 29); if (files.huruf) assert.strictEqual(files.huruf.huruf.length, 29);
});

test('الموجة الرابعة: each section ships its interactive fields', () => {
  const d = id => files[id] ? files[id].items : [];
  for (const e of d('mawdui')) assert.ok(Number.isInteger(e.st), `mawdui/${e.id}: station number`);
  for (const g of new Set(d('mawdui').map(e => e.g))) { const ns = d('mawdui').filter(e => e.g === g).map(e => e.st); assert.deepStrictEqual(ns, ns.map((_, i) => i + 1), `mawdui/${g}: stations 1..n in order`); }
  for (const e of d('asma')) assert.ok(e.nm && e.nm.length && e.athar && e.athar.length >= 2, `asma/${e.id}: names and their effect`);
  for (const e of d('khawatim').filter(e => e.end)) { assert.strictEqual(e.end.alt.length, 2, `khawatim/${e.id}: two wrong endings`); assert.ok(!e.end.alt.includes(e.end.end), `khawatim/${e.id}: the right ending is not among the wrong ones`); }
  for (const e of d('akhlaq')) assert.ok(e.do && e.do.length >= 2, `akhlaq/${e.id}: things to do`);
  const yrs = d('sira').map(e => e.yr); assert.deepStrictEqual(yrs, yrs.slice().sort((a, b) => a - b), 'sira: events in time order');
  for (const e of d('sira')) assert.ok(e.when && yrs.every(y => y >= -13 && y <= 11), `sira/${e.id}: when, and a year on the line`);
  if (files.khatma) {
    const m = files.khatma.mushaf; assert.strictEqual(m.pages.length, 604); assert.strictEqual(m.juz.length, 30); assert.strictEqual(m.juz[0], 1);
    let n = 0; for (let c = 1; files['khatma-t' + c]; c++) n += Object.keys(files['khatma-t' + c]).length;
    assert.strictEqual(n, 604, 'every mushaf page ships its text');
    assert.deepStrictEqual(files['khatma-t1'][1].map(v => v[1]), [1, 2, 3, 4, 5, 6, 7], 'page 1 is al-Fatiha');
  }
});

test('أسئلة تدبّرية: steps in order with their two questions, shelves, and a full inventory', () => {
  const d = files.asila; if (!d) return;
  for (const e of d.items) assert.ok(Number.isInteger(e.st) && e.think && e.you, `asila/${e.id}: step number, think and you`);
  for (const g of new Set(d.items.map(e => e.g))) { const ns = d.items.filter(e => e.g === g).map(e => e.st); assert.deepStrictEqual(ns, ns.map((_, i) => i + 1), `asila/${g}: steps 1..n in order`); }
  const keys = d.shelves.flatMap(s => s[2]); assert.deepStrictEqual([...new Set(d.items.map(e => e.g))].sort(), keys.slice().sort(), 'every question with steps is on a shelf');
  const j = files['asila-jard']; if (!j) return;
  for (const v of j.items) { assert.ok(keys.includes(v.g) && v.tag && v.d && v.t, `jard ${v.g} ${v.s}:${v.a}`); }
  for (const [g, n] of Object.entries(d.jn)) assert.strictEqual(j.items.filter(v => v.g === g).length, n, `jard count of ${g}`);
});

test('الوعود الربانية: every passage is explained by an entry, counts agree, and the root is accounted for', () => {
  const d = files.wuud; if (!d) return;
  const ids = new Set(d.items.map(e => e.id));
  for (const e of d.items.filter(e => e.g !== 'fahm')) assert.ok(e.wad && e.who && e.amal && e.amal.length >= 2, `wuud/${e.id}: wad, who and amal`);
  const j = files['wuud-jard']; if (!j) return;
  assert.strictEqual(j.items.length, d.stats.n, 'stats count every passage');
  for (const v of j.items) assert.ok(v.e && ids.has(v.e) && v.t && v.t.length && v.g, `jard ${v.s}:${v.a} has its entry`);
  for (const [e, n] of Object.entries(d.je)) assert.strictEqual(j.items.filter(v => v.e === e).length, n, `passages of ${e}`);
  for (const e of d.items.filter(e => e.g !== 'fahm')) assert.ok(d.je[e.id] > 0, `wuud/${e.id} gathers at least one passage`);
  assert.strictEqual(d.root.inJ + d.root.other.length, d.root.verses, 'every verse with the root و ع د is in the inventory or explained');
});

test('فأتوا بسورة: every entry has the scholars and «وش يعني لك», and its wonders and links point to real entries', () => {
  const d = files.ijaz; if (!d) return;
  for (const e of d.items) assert.ok(e.ulama && e.ant && e.h, `ijaz/${e.id}: ulama, ant and hook`);
  for (const k of d.groups.map(g => g[0])) assert.ok(d.items.some(e => e.g === k), `ijaz: the door ${k} has entries`);
  for (const e of d.items) for (const w of e.sh || []) assert.ok(w.id && w.t, `ijaz/${e.id}: wonder ${w.id}`);
  for (const e of d.items) for (const r of e.rel || []) assert.ok(r.x && r.id && r.t, `ijaz/${e.id}: rel ${r.x}/${r.id}`);
  assert.ok(d.items.some(e => e.id === 'tahaddi-daraj'), 'the film of the challenge has its entry');
  assert.ok(!d.items.some(e => 'flag' in e), 'reviewer flags are not shipped');
});

test('من كل مثل: each entry shows the picture and its meaning, and the inventory adds up', () => {
  const d = files.mathal; if (!d) return;
  for (const e of d.items.filter(e => e.g !== 'fahm')) assert.ok(e.ant, `mathal/${e.id}: «وأنت؟»`);
  for (const e of d.items.filter(e => !['fahm', 'kamina'].includes(e.g))) assert.ok(e.jadwal && e.jadwal.length >= 2, `mathal/${e.id}: the picture and its meaning`);
  for (const e of d.items.filter(e => e.g === 'kamina')) assert.ok(e.kamin && e.kamin.m && e.kamin.n, `mathal/${e.id}: the saying and its book`);
  for (const e of d.items.filter(e => e.g === 'mursala')) assert.ok(e.adab, `mathal/${e.id}: when quoting fits`);
  const j = files['mathal-jard']; if (!j) return;
  assert.strictEqual(j.items.length, d.stats.n, 'stats count every parable');
  assert.strictEqual(d.stats.A + d.stats.B, d.stats.n, 'every parable has its tier');
  const ids = new Set(d.items.map(e => e.id));
  for (const v of j.items) assert.ok(v.t.length && v.g && v.l && v.p && v.m && v.an.length && (!v.e || ids.has(v.e)), `jard ${v.s}:${v.a}`);
  for (const e of d.items.filter(e => e.jard)) assert.ok(j.items.some(v => v.e === e.id), `${e.id} is linked from its parable`);
});

test('خطوات الشيطان: every entry but the opening has today and things to do, and the inventory adds up', () => {
  const d = files.khutuwat; if (!d) return;
  for (const e of d.items.filter(e => e.g !== 'fahm')) assert.ok(e.alan && e.ilaj && e.ilaj.length >= 2, `khutuwat/${e.id}: alan and ilaj`);
  for (const e of d.items) for (const s of e.src.filter(s => / ص[٠-٩]/.test(s.n))) assert.ok(!/[{}]/.test(s.q), `khutuwat/${e.id}: a book quote keeps no braces`);
  assert.strictEqual(d.words.shaytan + d.words.shayatin, 88, 'the word شيطان, one and many, 88 times');
  assert.strictEqual(d.words.iblis, 11, 'the name إبليس 11 times');
  const j = files['khutuwat-jard']; if (!j) return;
  assert.strictEqual(j.items.length, d.stats.n, 'stats count every passage');
  const ids = new Set(d.items.map(e => e.id));
  for (const v of j.items) assert.ok(v.t && v.t.length && v.g && v.tg && v.d && (!v.e || ids.has(v.e)), `jard ${v.s}:${v.a}`);
  for (const [e, n] of Object.entries(d.je)) assert.strictEqual(j.items.filter(v => v.e === e).length, n, `passages of ${e}`);
});

test('الرد على الشبهات: every entry but the opening has the doubt, a question, the short answer and who asks; every doubt gathered is answered', () => {
  const d = files.shubuhat; if (!d) return;
  for (const e of d.items.filter(e => e.g !== 'fahm')) assert.ok(e.qawl && e.fakkir && e.jawab && e.who && e.who.length, `shubuhat/${e.id}: qawl, fakkir, jawab, who`);
  for (const e of d.items) for (const r of e.rel || []) assert.ok(r.x && r.id && r.t, `shubuhat/${e.id}: a link with its title`);
  const j = files['shubuhat-jard']; if (!j) return;
  assert.strictEqual(j.items.length, d.nj, 'the count is every row');
  const ids = new Set(d.items.map(e => e.id));
  for (const v of j.items) assert.ok(v.w && v.d && v.g && ((v.e && ids.has(v.e)) || (v.x && v.xid && v.xt)), `jard ${v.id} is answered somewhere`);
});

test('خُلِقَ الإنسان: every trait entry has its scene, cure, virtue and مرآتي; the films and the inventory hold together', () => {
  const d = files.insan; if (!d) return;
  const ids = new Set(d.items.map(e => e.id));
  for (const e of d.items.filter(e => e.g !== 'fahm')) assert.ok(e.mawqif && e.imsak && e.imsak.length >= 2 && e.ghayrak && e.sual, `insan/${e.id}: mawqif, imsak, ghayrak and sual`);
  for (const e of d.items.filter(e => e.g === 'sifat')) assert.ok(d.traits[e.trait] && e.dhidd && e.mir && e.mir.length === 3, `insan/${e.id}: trait, dhidd and three moments for مرآتي`);
  for (const e of d.items) for (const r of e.rel || []) assert.ok(r.t, `insan/${e.id}: rel ${r.x}/${r.id} has its title`);
  for (const F of d.films || []) {
    assert.ok(F.s.length >= 5 && F.end.v.length && F.end.say, `film ${F.id}: scenes and its closing verses`);
    if (F.e) assert.ok(ids.has(F.e), `film ${F.id} points at an entry`);
  }
  const j = files['insan-jard']; if (!j) return;
  assert.strictEqual(j.items.length, d.stats.n, 'stats count every row');
  for (const v of j.items) assert.ok(v.t.length && d.traits[v.tr] && d.kinds[v.k] && v.d && v.src.n && (!v.e || ids.has(v.e)), `jard ${v.s}:${v.a}`);
});

test('ذو الفضل العظيم: the measures carry deed and reward, films stand on bank hadith, and the inventory adds up', () => {
  const d = files.fadl; if (!d) return;
  const ids = new Set(d.items.map(e => e.id));
  for (const e of d.items.filter(e => e.g === 'maqayees')) assert.ok(e.amal && e.ajr && e.takhayyal && e.hd && e.hd.length, `fadl/${e.id}: amal, ajr, takhayyal and a hadith`);
  for (const e of d.items) assert.ok(!e.miqyas || e.g === 'maqayees', `fadl/${e.id}: only a measure has a miqyas`);
  assert.strictEqual(d.films.length, 12, 'twelve films');
  for (const F of d.films) {
    assert.ok(F.s.length >= 5 && Array.isArray(F.hd) && F.end.v.length, `film ${F.id}: scenes, its hadith list and closing verses`);
    if (F.e) assert.ok(ids.has(F.e), `film ${F.id} points at an entry`);
  }
  assert.ok(d.words.all > 0 && d.words.verses > 0, 'the root words are counted');
  const j = files['fadl-jard']; if (!j) return;
  assert.strictEqual(j.items.length, d.stats.n, 'stats count every passage');
  for (const v of j.items) assert.ok(v.t && v.t.length && v.g && v.tg && v.d && (!v.e || ids.has(v.e)), `jard ${v.s}:${v.a}`);
  for (const [e, n] of Object.entries(d.je)) assert.strictEqual(j.items.filter(v => v.e === e).length, n, `passages of ${e}`);
});

test('قد فعلتُ: every station is words of 2:285-286, every card has what was on them and what became ours, every entry ends with «وأنت؟»', () => {
  const d = files.qadfaalt; if (!d) return;
  const two = d.two.join(' ');
  assert.strictEqual(d.two.length, 2, 'the two verses');
  for (const e of d.items) assert.ok(e.amal, `qadfaalt/${e.id}: amal`);
  for (const e of d.items.filter(e => e.g === 'jumal')) assert.ok(e.phrase && two.includes(e.phrase), `qadfaalt/${e.id}: phrase`);
  for (const e of d.items.filter(e => e.g === 'qabl')) for (const k of ['kan', 'sar']) assert.ok(e[k] && e[k].t && e[k].d && d.tags[e[k].tag], `qadfaalt/${e.id}: ${k}`);
  for (const F of d.films) assert.ok(F.s.length && F.end && (!F.e || d.items.some(e => e.id === F.e)), `film ${F.id}`);
});

test('ليست سواء: each group shows its words, its grade, whether it holds, and never an altered verse', () => {
  const d = files.sawa; if (!d) return;
  for (const e of d.items.filter(e => e.g !== 'fahm')) {
    assert.ok(e.words && e.words.length >= 2 && new Set(e.words.map(w => w.w)).size === e.words.length, `sawa/${e.id}: its words, each once`);
    assert.ok(['qawi', 'mashhur', 'khilaf'].includes(e.daraja) && e.tard, `sawa/${e.id}: grade and «هل يطّرد؟»`);
    assert.ok(e.vw && e.vw.length === e.v.length && e.v.every((v, k) => v.q.includes(e.vw[k])), `sawa/${e.id}: the word lit in each verse`);
    if (e.swap) assert.ok(e.swap.q.includes(e.swap.w) && !/[ً-ْ]/.test(e.swap.to), `sawa/${e.id}: swap keeps the real verse`);
  }
  assert.ok(d.items.filter(e => e.g === 'fahm').length >= 2, 'the two opening entries');
  assert.ok(!d.items.some(e => 'flag' in e), 'reviewer flags are not shipped');
});
