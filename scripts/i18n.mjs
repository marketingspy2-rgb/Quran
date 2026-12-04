// The English edition: the Arabic app's own source, with every Arabic UI text swapped at build time.
// i18n/en/<file>.json holds [from, to] pairs for src/<file> (every "from" must still be found: if the Arabic
// source changes, the build stops and says which pair to update). After the swap no Arabic letter may be left in
// the shell's code except on lines i18n/en/_allow.json lets through (regexes, letter tables, Quran-text helpers).
import fs from 'node:fs';
import path from 'node:path';

const ARABIC = /[؀-ۿ]/;

// Other languages (i18n/<lang>/<file>.json) use the same pairs with their own "to"; a pair they have not
// translated yet keeps the English one, so a language can be filled in gradually.
export function translateSource(root, file, text, lang = 'en') {
  const f = path.join(root, 'i18n/en', file + '.json');
  if (!fs.existsSync(f)) return text;
  let pairs = JSON.parse(fs.readFileSync(f, 'utf8'));
  const fx = path.join(root, 'i18n', lang, file + '.json');
  if (lang !== 'en' && fs.existsSync(fx)) {
    const own = new Map(JSON.parse(fs.readFileSync(fx, 'utf8')));
    pairs = pairs.map(([from, to]) => [from, own.has(from) ? own.get(from) : to]);
  }
  const missing = [];
  for (const [from, to] of pairs) {
    if (!text.includes(from)) { missing.push(from); continue; }
    text = text.split(from).join(to);
  }
  if (missing.length) throw new Error(`i18n/en/${file}.json: ${missing.length} Arabic text(s) no longer in src/${file}:\n  ${missing.map(m => m.slice(0, 90)).join('\n  ')}`);
  return text;
}

// Lines that still hold Arabic after the swap, minus the allowed ones. Returns [file, lineNo, text].
export function leftovers(root, file, text) {
  const dir = path.join(root, 'i18n/en');
  const allow = fs.readdirSync(dir).filter(f => /^_allow.*\.json$/.test(f)).flatMap(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))).map(r => new RegExp(r));
  const out = [];
  text.split('\n').forEach((line, i) => {
    if (!ARABIC.test(line)) return;
    // Arabic inside comments does not reach the reader.
    const code = line.replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '').replace(/<!--.*?-->/g, '').replace(/\/\*.*?\*\//g, '');
    if (!ARABIC.test(code)) return;
    if (allow.some(r => r.test(line))) return;
    out.push([file, i + 1, line.trim().slice(0, 160)]);
  });
  return out;
}
