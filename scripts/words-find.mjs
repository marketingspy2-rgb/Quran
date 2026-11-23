// Helper for writing entries: lists where a root or word occurs, so examples are picked from the real text.
//   node scripts/words-find.mjs رحم            the root's words with their counts
//   node scripts/words-find.mjs رحم رَحْمَة     every verse of one word (add a number to limit, default 40)
//   node scripts/words-find.mjs 2:157          one verse
//   node scripts/words-find.mjs ? نص           search the text itself (diacritics ignored)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadWords, normAr } from './words.mjs';
const W = loadWords(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const ref = vi => { const s = W.surahOf(vi); return `${s + 1}:${vi - W.starts[s] + 1}`; };
const show = (vi, at = []) => { const w = W.flat[vi].split(' '); const a = Math.max(0, Math.min(...at, 99) - 8), b = Math.min(w.length, Math.max(...at, 0) + 9); return `${ref(vi)} ${W.quran.names[W.surahOf(vi)]}: ` + (a ? '… ' : '') + w.slice(a, b).map((x, i) => at.includes(i + a) ? `[${x}]` : x).join(' ') + (b < w.length ? ' …' : ''); };
const [a, b, c] = process.argv.slice(2);
if (/^\d+:\d+$/.test(a)) console.log(show(W.viOf(a), [0, 200]));
else if (a === '?') { const q = normAr(b); let n = 0; W.flat.forEach((t, vi) => { if (normAr(t).includes(q) && n++ < (+c || 40)) console.log(show(vi, [0, 200])); }); console.log(n + ' verses'); }
else {
  const r = W.byRoot.get(a) || W.byRoot.get('علم:' + a);
  if (!r) { console.log('not found. close:', [...W.byRoot.keys()].filter(k => normAr(k).includes(normAr(a))).join(' ')); process.exit(1); }
  if (!b) console.log(`${a}: ${r.n} مرة\n` + r.lem.map(l => `  ${l.l}  ${l.p}${l.f || ''}  ${l.occ.length / 2}`).join('\n'));
  else for (const l of r.lem.filter(l => b === '*' || l.l === b || normAr(l.l) === normAr(b))) {
    const by = new Map();
    for (let i = 0; i < l.occ.length; i += 2) by.set(l.occ[i], [...(by.get(l.occ[i]) || []), l.occ[i + 1]]);
    console.log(`-- ${l.l} (${l.occ.length / 2})`);
    [...by].slice(0, +c || 40).forEach(([vi, at]) => console.log(show(vi, at)));
  }
}
