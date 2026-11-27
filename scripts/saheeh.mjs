// Saheeh International (content-en/saheeh.json): the only source of the English meaning of an ayah in the English
// edition. checkPiece() says whether an English quote is a faithful piece of it (same rules as the translation tools:
// case and punctuation ignored, [bracketed] words optional, "..." may skip words).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

let SAH = null;
export function saheeh() {
  if (!SAH) SAH = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../content-en/saheeh.json'), 'utf8'));
  return SAH;
}
const norm = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/(?<=[a-z]) '(s|t|ll|re|ve|d|m)\b/g, "'$1").replace(/(?<![a-z0-9])'|'(?![a-z0-9])/g, ' ').replace(/[^a-z0-9']+/g, ' ').trim();
function toks(s) {
  const out = []; let opt = false;
  for (const part of s.split(/(\[|\])/)) {
    if (part === '[') { opt = true; continue; }
    if (part === ']') { opt = false; continue; }
    for (const w of norm(part).split(' ').filter(Boolean)) out.push([w, opt]);
  }
  return out;
}
export function meaning(s, a, b = a) { const v = saheeh()[s]; const t = []; for (let k = a; k <= b; k++) t.push(v[k - 1]); return t.join(' '); }
export function checkPiece(s, a, b, text) {
  const full = toks(meaning(s, a, b));
  const pieces = text.split(/\.\.\.|…/).map(p => norm(p).split(' ').filter(Boolean)).filter(p => p.length);
  if (!pieces.length) return false;
  let pos = 0;
  for (const words of pieces) {
    let found = -1;
    for (let st = pos; st < full.length && found < 0; st++) {
      let i = st, j = 0;
      while (j < words.length && i < full.length) { if (full[i][0] === words[j]) { i++; j++; } else if (full[i][1]) i++; else break; }
      if (j === words.length) found = i;
    }
    if (found < 0) return false;
    pos = found;
  }
  return true;
}
