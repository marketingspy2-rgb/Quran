// Share cards: verses quoted in a story are tied to their exact place in the mushaf at build time.
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { makeLocator, annotateVerses } from '../scripts/share.mjs';

const ayahs = JSON.parse(readFileSync(new URL('../content/words/quran.json', import.meta.url))).ayahs;
const locate = makeLocator(ayahs);

test('finds a whole ayah typed without tashkeel', () => {
  assert.equal(locate('فجعلهم كعصف مأكول', 105), '105:5:0:5:2');
});

test('finds part of an ayah and a run across two ayahs', () => {
  assert.equal(locate('إن مع العسر يسرا', 94), '94:6:0:6:3');
  assert.equal(locate('فإن مع العسر يسرا إن مع العسر يسرا', 94), '94:5:0:6:3');
});

test('falls back to other surahs when the quote is not in the story surah', () => {
  assert.equal(locate('والليل إذا سجى', 1), '93:2:0:2:2');
});

test('rejects single short words and text not in the mushaf', () => {
  assert.equal(locate('قل', 112), null);
  assert.equal(locate('هذا كلام ليس من القرآن أبدا', 1), null);
});

test('annotateVerses adds data-a only to found verses and keeps glossary words', () => {
  const html = '<p><span class="v" data-v="5">فَجَعَلَهُمْ <span class="g" data-g="x">كَعَصْفٍ</span> مَأْكُولٍ</span> و <span class="v">كلام ما هو آية أبدا هنا</span></p>';
  const r = annotateVerses(html, locate, 105);
  assert.equal(r.seen, 2);
  assert.equal(r.found, 1);
  assert.match(r.html, /<span class="v" data-v="5" data-a="105:5:0:5:2">فَجَعَلَهُمْ <span class="g" data-g="x">/);
  assert.match(r.html, /<span class="v">كلام/);
});

test('a mushaf page looks in its own surahs first (61:1 has the same words as 59:1)', () => {
  const t = 'سَبَّحَ لِلَّهِ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ وَهُوَ الْعَزِيزُ الْحَكِيمُ';
  assert.equal(locate(t, 60), '59:1:0:1:10');
  assert.equal(locate(t, [60, 61]), '61:1:0:1:10');
});

test('finds verse lines our pages spell differently from the app mushaf text', () => {
  for (const [text, surah, at] of [
    ['وَاتَّبَعُوا مَا تَتْلُوا الشَّيَاطِينُ عَلَىٰ مُلْكِ سُلَيْمَانَ', 2, '2:102:0:102:6'],
    ['وَاللَّهُ يَقْبِضُ وَيَبْصُۜطُ وَإِلَيْهِ تُرْجَعُونَ', 2, '2:245:11:245:15'],
    ['وَزَادَكُمْ فِي الْخَلْقِ بَصْطَةً', 7, '7:69:18:69:21'],
    ['وَلَا تَقْرَبُوا الزِّنَى', 17, '17:32:0:32:2'],
    ['أَئِذَا مِتْنَا وَكُنَّا تُرَابًا وَعِظَامًا أَئِنَّا لَمَدِينُونَ', 37, '37:53:0:53:6'],
    ['يَقُولُ أَئِنَّكَ لَمِنَ الْمُصَدِّقِينَ', 37, '37:52:0:52:3'],
    ['وَكَذَٰلِكَ نُـۨجِي الْمُؤْمِنِينَ', 21, '21:88:5:88:7'],
    ['فَمَا أَنْتَ بِنِعْمَةِ رَبِّكَ بِكَاهِنٍ', 52, '52:29:1:29:5'],
    ['بِأَيِّكُمُ الْمَفْتُونُ', 68, '68:6:0:6:1'],
    ['وَأَلَّوِ اسْتَقَامُوا عَلَى الطَّرِيقَةِ', 72, '72:16:0:16:4'],
  ]) assert.equal(locate(text, surah), at, text);
});

test('letters that open a surah are found on their own, only in the surahs of the story', () => {
  assert.equal(locate('نٓ', [67, 68]), '68:1:0:1:0');
  assert.equal(locate('طسٓ', 27), '27:1:0:1:0');
  assert.equal(locate('قٓ', 49), null);
  assert.equal(locate('قُلْ', 114), null);
});
