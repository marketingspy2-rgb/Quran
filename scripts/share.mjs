// Share cards: every verse a story quotes is tied to its place in the mushaf at build time, so a card
// can print the mushaf's own text and the right surah and ayah number (never the story's typing of it).
import { wordKey } from './story.mjs';

// The few words our pages type differently from the app's mushaf text (word keys: ours, then the mushaf's).
// Looked up only when a verse was not found as typed, so a verse that is found today keeps its place.
const SPELL = {
  تتلوا: 'تتلو', ويبصط: 'ويبسط', بصطه: 'بسطه', الزني: 'الزنا', نجي: 'ننجي', بنعمه: 'بنعمت', بايكم: 'باييكم',
  اءذا: 'ااذا', اءنا: 'اانا', اءنك: 'اانك', والو: 'وان لو',
};
// Openings of surahs that are too short to look for as a word. Alone on a line they are the first word of the surah.
const LETTERS = ['ص', 'ق', 'ن', 'طه', 'طس', 'يس', 'حم', 'الم', 'الر', 'طسم'];

// One surah as a flat list of words: [ayah, index in ayah, key].
function flat(ayahs) {
  const out = [];
  ayahs.forEach((t, a) => t.split(/\s+/).filter(Boolean).forEach((w, i) => out.push([a + 1, i, wordKey(w)])));
  return out.filter(x => x[2]);
}

// Finds a quoted verse (any tashkeel, waqf marks or punctuation) as a run of whole words in the mushaf.
// Tries the story's own surah first, then every other surah. Returns "S:A:i:A2:j" (from word i of ayah A
// to word j of ayah A2, both counted from 0) or null.
export function makeLocator(ayahsBySurah) {
  const flats = ayahsBySurah.map(flat);
  const find = (keys, s) => {
    const f = flats[s - 1];
    for (let i = 0; i + keys.length <= f.length; i++) {
      let k = 0;
      while (k < keys.length && f[i + k][2] === keys[k]) k++;
      if (k === keys.length) { const a = f[i], b = f[i + keys.length - 1]; return `${s}:${a[0]}:${a[1]}:${b[0]}:${b[1]}`; }
    }
    return null;
  };
  // surah: the story's surah, or a list of surahs to try first (a mushaf page: its own surahs, so 61:1 on page 551
  // is found in الصف and not in الحشر, whose first ayah has the same words)
  return (text, surah) => {
    const keys = text.split(/\s+/).map(wordKey).filter(Boolean);
    const first = [].concat(surah || []);
    if (keys.length === 1 && LETTERS.includes(keys[0])) {
      const s = first.find(n => flats[n - 1][0][2] === keys[0]);
      return s ? `${s}:1:0:1:0` : null;
    }
    if (keys.length < 2 && !(keys.length === 1 && keys[0].length >= 4)) return null;
    const search = ks => {
      for (const s of first) { const r = find(ks, s); if (r) return r; }
      for (let s = 1; s <= flats.length; s++) if (!first.includes(s)) { const r = find(ks, s); if (r) return r; }
      return null;
    };
    return search(keys) || (keys.some(k => Object.hasOwn(SPELL, k)) ? search(keys.flatMap(k => Object.hasOwn(SPELL, k) ? SPELL[k].split(' ') : k)) : null);
  };
}

// Adds data-a to every verse span (class exactly "v") whose text is found in the mushaf.
export function annotateVerses(html, locate, surah) {
  let seen = 0, found = 0;
  const out = html.replace(/<span class="v"((?: data-v="\d+")?)>((?:[^<]|<span class="g"[^>]*>[^<]*<\/span>)*)<\/span>/g, (m, attrs, inner) => {
    seen++;
    const r = locate(inner.replace(/<[^>]+>/g, ''), surah);
    if (!r) return m;
    found++;
    return `<span class="v"${attrs} data-a="${r}">${inner}</span>`;
  });
  return { html: out, seen, found };
}
