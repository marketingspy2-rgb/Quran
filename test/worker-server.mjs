// Runs the app's Worker (worker/index.js) locally for tests: an in-memory KV, with the built files read from dist/.
// startServer({ dir, env }) -> { url, kv, close() }
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../worker/index.js';

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

export function memoryKV(dir) {
  const m = new Map();
  const file = key => {
    if (!dir || !key.startsWith('f:')) return null;
    const f = path.join(dir, key.slice(2));
    if (!f.startsWith(dir) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return null;
    const buf = fs.readFileSync(f);
    return { value: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), metadata: { t: TYPES[path.extname(f)] || 'application/octet-stream', h: String(fs.statSync(f).mtimeMs) } };
  };
  const as = (v, type) => (type = type && typeof type === 'object' ? type.type : type, v == null) ? null : type === 'json' ? JSON.parse(typeof v === 'string' ? v : new TextDecoder().decode(v)) : type === 'arrayBuffer' ? (typeof v === 'string' ? new TextEncoder().encode(v).buffer : v) : (typeof v === 'string' ? v : new TextDecoder().decode(v));
  return {
    map: m,
    async get(k, type) { const e = m.get(k) || file(k); return e ? as(e.value, type) : null; },
    async getWithMetadata(k, type) { const e = m.get(k) || file(k); return e ? { value: as(e.value, type), metadata: e.metadata || null } : { value: null, metadata: null }; },
    async put(k, value, opts = {}) { m.set(k, { value, metadata: opts.metadata || null }); },
    async list({ prefix = '' } = {}) { return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).sort().map(name => ({ name, metadata: m.get(name).metadata })), list_complete: true }; },
    async delete(k) { m.delete(k); },
  };
}

export function startServer({ dir, env = {} } = {}) {
  const kv = memoryKV(dir && path.resolve(dir));
  const fullEnv = { APP: kv, ...env };
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      const r = await worker.fetch(new Request('http://' + req.headers.host + req.url, { method: req.method, headers, body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body }), fullEnv);
      const out = {}; r.headers.forEach((v, k) => { out[k] = v; });
      res.writeHead(r.status, out);
      res.end(r.body ? Buffer.from(await r.arrayBuffer()) : undefined);
    } catch (e) { console.error(e); res.writeHead(500); res.end(String(e)); }
  });
  return new Promise(ok => server.listen(0, () => ok({ url: `http://localhost:${server.address().port}/`, kv, close: () => server.close() })));
}

// A stand-in for Cloudflare D1 on node:sqlite, with worker/schema.sql applied. Only what the Worker's own modules use.
export async function memoryD1() {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(new URL('../worker/schema.sql', import.meta.url), 'utf8'));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first() { return db.prepare(sql).get(...args) ?? null; },
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes) } }; },
  });
  return { raw: db, prepare: sql => stmt(sql), async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; } };
}
