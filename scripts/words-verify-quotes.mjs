// Checks that every lexicon quote in the written word entries is found word for word in its source text.
//   node scripts/words-verify-quotes.mjs --src <folder holding furuq.txt>
// The source texts are large and are not kept in the repository, so this runs by hand after editing quotes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const i = process.argv.indexOf('--src');
if (i < 0 || !process.argv[i + 1]) { console.error('usage: node scripts/words-verify-quotes.mjs --src <folder>'); process.exit(2); }
const plain = t => t.replace(/[ؐ-ًؚ-ٰٟـ#]/g, '').replace(/\s+/g, ' ').trim();
const src = plain(fs.readFileSync(path.join(process.argv[i + 1], 'furuq.txt'), 'utf8'));
const dir = path.join(root, 'content/words');
let n = 0, bad = 0;
for (const f of fs.readdirSync(dir).filter(f => /^furuq(-[a-z0-9]+)?\.json$/.test(f))) {
  for (const e of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).entries) {
    if (!e.quote) continue;
    n++;
    if (!src.includes(plain(e.quote.text))) { bad++; console.log(`not word for word: ${e.id}: ${e.quote.text}`); }
  }
}
console.log(`${n} quotes checked, ${bad} not found`);
process.exit(bad ? 1 : 0);
