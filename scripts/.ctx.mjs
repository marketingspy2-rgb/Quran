import { loadStories } from '/home/user/nakhil/scripts/build.mjs';
import { norm } from '/home/user/nakhil/scripts/story.mjs';
const N = s => norm(s).replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const all = loadStories().filter(s => s.juz === 30);
for (const arg of process.argv.slice(2)) {
  const [w, slug] = arg.split('@'); const k = N(w); const s = all.find(x => x.slug === slug);
  const toks = s.paras.flatMap(p => p.items ? p.items.flat() : p.segs).filter(x=>x.t==='text').map(x=>x.s).join(' ').split(/\s+/);
  toks.forEach((t,i) => { if (N(t).includes(k)) console.log(`${w}@${slug}: …${toks.slice(Math.max(0,i-6), i+12).join(' ')}…`); });
}
