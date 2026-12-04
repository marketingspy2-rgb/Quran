// Copies the text corrections made in the control panel («تعديل النصوص», KV "text-edits") into the repo's own content,
// so they become part of the source and survive any rebuild. The app keeps applying them until then, so nothing is lost
// if this is never run; once a correction is in the source the panel shows it as «صار في الأصل».
//   node scripts/pull-panel-edits.mjs --key-file /mnt/project-files/admin-dashboard/.deploy-key [--dry]
// For each correction: the plain text before and after is looked up in content/ (or content-en/ for en/ files). When the
// old text is found exactly once it is replaced; anything else is listed to fix by hand.
import fs from 'node:fs';
import path from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ADMIN = process.env.ADMIN_URL || 'https://qisas-admin.marketingspy2.workers.dev';
const keyFile = arg('--key-file');
const KEY = process.env.DEPLOY_KEY || (keyFile && fs.readFileSync(keyFile, 'utf8').trim());
const dry = process.argv.includes('--dry');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// What a correction says as plain text: HTML entities or JSON escapes undone.
export function plainOf(s, isJson) {
  if (isJson) { try { return JSON.parse('"' + s + '"'); } catch (e) { return s; } }
  return s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' }[e]));
}
const walk = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]) : [];

// Applies the corrections to the files under `root` (content/ or content-en/). Returns what happened to each.
export function pull(files, roots) {
  const out = [], src = Object.fromEntries(Object.entries(roots).map(([k, d]) => [k, walk(d).filter(f => /\.(md|json|html|txt)$/.test(f))]));
  const text = new Map(), read = f => { if (!text.has(f)) text.set(f, fs.readFileSync(f, 'utf8')); return text.get(f); };
  for (const [p, list] of Object.entries(files)) {
    const isJson = p.endsWith('.json'), lang = p.startsWith('en/') ? 'en' : 'ar';
    for (const e of list) {
      const from = plainOf(e.from, isJson), to = plainOf(e.to, isJson);
      // in a JSON source the text sits escaped; in Markdown or HTML it sits as is
      const cands = [];
      for (const f of src[lang] || []) {
        const t = read(f), j = f.endsWith('.json');
        const a = j ? JSON.stringify(from).slice(1, -1) : from, b = j ? JSON.stringify(to).slice(1, -1) : to;
        const n = t.split(a).length - 1;
        if (n) cands.push({ f, a, b, n });
        else if (t.includes(b)) cands.push({ f, done: true });
      }
      const live = cands.filter(c => !c.done);
      if (!live.length) { out.push({ p, e, status: cands.length ? 'already' : 'missing' }); continue; }
      if (live.length > 1 || live[0].n > 1) { out.push({ p, e, status: 'ambiguous', where: live.map(c => path.relative(ROOT, c.f)) }); continue; }
      const c = live[0];
      text.set(c.f, read(c.f).replace(c.a, () => c.b));
      out.push({ p, e, status: 'applied', where: [path.relative(ROOT, c.f)] });
    }
  }
  return { out, text };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  if (!KEY) { console.error('DEPLOY_KEY (or --key-file) is required'); process.exit(1); }
  const r = await fetch(ADMIN + '/__edits', { headers: { 'X-Deploy-Key': KEY } });
  if (!r.ok) { console.error('could not read the corrections:', r.status); process.exit(1); }
  const { files } = await r.json();
  const { out, text } = pull(files, { ar: path.join(ROOT, 'content'), en: path.join(ROOT, 'content-en') });
  const T = { applied: 'copied into', already: 'already in the source', missing: 'NOT FOUND in the source, fix by hand', ambiguous: 'found more than once, fix by hand in' };
  for (const x of out) console.log(`${x.p}: «${plainOf(x.e.from, x.p.endsWith('.json'))}» → «${plainOf(x.e.to, x.p.endsWith('.json'))}» ${T[x.status]}${x.where ? ' ' + x.where.join(', ') : ''}`);
  const changed = [...new Set(out.filter(x => x.status === 'applied').flatMap(x => x.where))];
  if (!dry) for (const f of changed) fs.writeFileSync(path.join(ROOT, f), text.get(path.join(ROOT, f)));
  console.log(`${out.length} corrections, ${changed.length} files ${dry ? 'would change (dry run)' : 'changed'}. Rebuild and deploy as usual.`);
}
