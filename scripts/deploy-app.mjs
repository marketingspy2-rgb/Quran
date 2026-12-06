// Uploads the built app (dist/) to the qisas-app Worker's KV, through the admin Worker (it holds the upload key).
// Only changed files are sent; files no longer in dist/ are removed. The shell (index.html, sw.js) goes last,
// so a reader never gets a page that points at files not uploaded yet.
// Usage: DEPLOY_KEY=... node scripts/deploy-app.mjs [--dir dist] [--dry]
//        or: node scripts/deploy-app.mjs --key-file /path/to/.deploy-key
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const dir = path.resolve(arg('--dir', 'dist'));
const ADMIN = process.env.ADMIN_URL || 'https://qisas-admin.marketingspy2.workers.dev';
const keyFile = arg('--key-file');
const KEY = (process.env.DEPLOY_KEY || (keyFile ? fs.readFileSync(keyFile, 'utf8') : '')).trim();
const dry = process.argv.includes('--dry');
if (!KEY) { console.error('DEPLOY_KEY (or --key-file) is required'); process.exit(1); }
// Files missing from dist/ are DELETED from the live site. A plain "npm run build" makes only the Arabic edition (and
// wipes dist/en), so refuse to go on unless both editions are there: build with "npm run build:all".
for (const must of ['index.html', 'sw.js', 'en/index.html', 'en/sw.js']) {
  if (!fs.existsSync(path.join(dir, must))) { console.error(`${path.join(dir, must)} is missing. Build both editions first: npm run build:all`); process.exit(1); }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const SKIP = new Set(['_headers', '_redirects']);

function walk(d, out = []) {
  for (const f of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, f.name);
    if (f.isDirectory()) walk(p, out); else if (!SKIP.has(f.name)) out.push(path.relative(dir, p).split(path.sep).join('/'));
  }
  return out;
}
async function call(method, headers = {}, body) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(ADMIN + '/__app', { method, headers: { 'X-Deploy-Key': KEY, ...headers }, body });
      if (!r.ok) throw new Error(`${method} ${headers['X-Path'] || ''}: ${r.status} ${await r.text()}`);
      return r.json();
    } catch (e) { if (i >= 3) throw e; await new Promise(r => setTimeout(r, 1000 * 2 ** i)); }
  }
}

const files = walk(dir).map(p => {
  const buf = fs.readFileSync(path.join(dir, p));
  return { p, buf, h: crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16), t: TYPES[path.extname(p)] || 'application/octet-stream' };
});
const live = new Map((await call('GET')).map(f => [f.path, f.h]));
// Every edition's shell (index.html, en/index.html...) and worker go after the files they name (app.<version>.js/.css).
const last = p => /(^|\/)index\.html$/.test(p) ? 2 : /(^|\/)sw\.js$/.test(p) ? 1 : 0;
const LAST = files.map(f => f.p).filter(last);
const changed = files.filter(f => live.get(f.p) !== f.h).sort((a, b) => last(a.p) - last(b.p));
const gone = [...live.keys()].filter(p => !files.some(f => f.p === p));
console.log(`${files.length} files, ${changed.length} to upload, ${gone.length} to remove${dry ? ' (dry run)' : ''}`);
if (dry) { changed.forEach(f => console.log('  +', f.p)); gone.forEach(p => console.log('  -', p)); process.exit(0); }

const first = changed.filter(f => !LAST.includes(f.p)), shell = changed.filter(f => LAST.includes(f.p));
let done = 0;
const put = f => call('PUT', { 'X-Path': f.p, 'X-Type': f.t, 'X-Hash': f.h, 'Content-Type': 'application/octet-stream' }, f.buf)
  .then(() => { if (++done % 25 === 0) console.log(`  ${done}/${changed.length}`); });
for (let i = 0; i < first.length; i += 6) await Promise.all(first.slice(i, i + 6).map(put));
for (const f of shell) await put(f);
for (const p of gone) await call('DELETE', { 'X-Path': p });
console.log(`uploaded ${changed.length}, removed ${gone.length}`);
