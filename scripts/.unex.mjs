import { loadStories } from '/home/user/nakhil/scripts/build.mjs';
import { norm } from '/home/user/nakhil/scripts/story.mjs';
const N = s => norm(s).replace(/[ٱأإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
const stem = t => { let n = N(t); n = n.replace(/^(وال|فال|بال|كال|لل|ال|و|ف)(?=..{2,})/, ''); n = n.replace(/(هما|هم|كم|ها|نا|ه|ك)$/,'').replace(/^ال/,''); return n; };
const COMMON = new Set('الله من في ما لا ان الذي الذين على الي هو هم كان يوم قال ثم اذا اما كلا انا انه لهم له بما فيها بل او ربك رب الناس الارض السماء نفس لم لن قد عن مع كل هل يا ذلك هذا تلك اولئك فيه لكم عليهم اليه منها'.split(' '));
const all = loadStories().filter(s => s.juz === 30);
for (const s of all) {
  const segs = s.paras.flatMap(p => p.items ? p.items.flat() : p.segs);
  const prose = N(segs.filter(x=>x.t==='text').map(x=>x.s).join(' ').replace(/\s+/g,''));
  const out = new Set();
  for (const x of segs) if (x.t==='verse') for (const t of x.s.split(/\s+/)) {
    const n = N(t); const st = stem(t);
    if (!st || st.length < 3 || COMMON.has(n)) continue;
    if (!prose.includes(st)) out.add(t.replace(/[،.؟!]/g,''));
  }
  console.log(s.slug + ': ' + [...out].join(' '));
}
