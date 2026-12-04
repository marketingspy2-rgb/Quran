// «أهدِ قصة»: a reader's personal gift link (?h=<gift id>#<story>) and the quiet count behind it: how many people
// opened a story they were given, and how many finished it. No names, no accounts: the gift id and each visitor id
// are random strings made on the device. Stored in D1 (binding DB), table made on first use.
//   POST /api/g/open {g, slug, v}   someone opened a gifted story (counted once per visitor and story)
//   POST /api/g/done {g, slug, v}   that visitor finished it
//   GET  /api/g/<g>                  { opens, dones, stories: [{slug, opens, dones}] } for the giver's own page
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const ID = /^[a-z0-9]{10,24}$/;
const SLUG = /^[a-z0-9-]{1,60}$/;
const ready = new WeakMap();
const table = db => ready.get(db) || ready.set(db, db.prepare('CREATE TABLE IF NOT EXISTS gifts (g TEXT NOT NULL, slug TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (g, slug, v))').run().catch(e => { ready.delete(db); throw e; })).get(db);

export async function giftApi(req, env, url) {
  const db = env.DB;
  if (!db) return json({ error: 'no-db' }, 503);
  await table(db);
  const p = url.pathname, m = req.method;
  if ((p === '/api/g/open' || p === '/api/g/done') && m === 'POST') {
    let b = {};
    try { b = await req.json(); } catch (e) {}
    const g = String(b.g || ''), slug = String(b.slug || ''), v = String(b.v || '');
    if (!ID.test(g) || !ID.test(v) || !SLUG.test(slug) || g === v) return json({ error: 'bad' }, 400);
    if (p === '/api/g/open') await db.prepare('INSERT OR IGNORE INTO gifts (g, slug, v, at) VALUES (?, ?, ?, ?)').bind(g, slug, v, Date.now()).run();
    else await db.prepare('INSERT INTO gifts (g, slug, v, at, done) VALUES (?, ?, ?, ?, 1) ON CONFLICT (g, slug, v) DO UPDATE SET done = 1').bind(g, slug, v, Date.now()).run();
    return json({ ok: true });
  }
  const mm = p.match(/^\/api\/g\/([a-z0-9]+)$/);
  if (mm && m === 'GET') {
    if (!ID.test(mm[1])) return json({ error: 'bad' }, 400);
    const rows = (await db.prepare('SELECT slug, COUNT(DISTINCT v) AS opens, SUM(done) AS dones FROM gifts WHERE g = ? GROUP BY slug ORDER BY opens DESC LIMIT 50').bind(mm[1]).all()).results || [];
    const people = await db.prepare('SELECT COUNT(DISTINCT v) AS n, COUNT(DISTINCT CASE WHEN done = 1 THEN v END) AS d FROM gifts WHERE g = ?').bind(mm[1]).first();
    return json({ opens: (people && people.n) || 0, dones: (people && people.d) || 0, stories: rows.map(r => ({ slug: r.slug, opens: r.opens || 0, dones: r.dones || 0 })) });
  }
  return json({ error: 'not-found' }, 404);
}
