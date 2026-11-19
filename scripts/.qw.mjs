import { loadStories } from '/home/user/nakhil/scripts/build.mjs';
import { wordKey } from '/home/user/nakhil/scripts/story.mjs';
const all = loadStories();
const df = new Map();
for (const s of all) { const seen = new Set(); for (const p of s.paras) for (const x of (p.items ? p.items.flat() : p.segs)) for (const t of x.s.split(/\s+/)) { const k = wordKey(t); if (k && !seen.has(k)) { seen.add(k); df.set(k, (df.get(k)||0)+1); } } }
const out = [];
for (const s of all.filter(s => s.juz === 30)) {
  const txt = s.paras.flatMap(p => p.items ? p.items.flat() : p.segs).filter(x => x.t === 'text').map(x => x.s).join(' ');
  for (const q of txt.matchAll(/«([^»]+)»/g)) for (const t of q[1].split(/\s+/)) { const k = wordKey(t); if (k.length >= 4 && df.get(k) <= 2) out.push(`${s.slug}:${t.replace(/[،.؛:؟!()]/g,'')}`); }
}
console.log(out.length); console.log(out.join('  '));
