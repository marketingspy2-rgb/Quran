// The anonymous count: how many opened the app, how many started a story, finished one, and came back.
// Nothing here can tell one visitor from another: no cookie, no visitor id, and the address a request comes from is
// never read or kept. The page itself knows from its own device storage whether this is a first visit or a return,
// and says only that; the server adds one to the day's total. Stored in D1 (binding DB), table made on first use.
//   POST /api/count  { l: 'ar', e: [[event, key], ...] }   → 204 always (a count never gets in a reader's way)
// Events (src/count.js sends them):
//   day     first open of the day on a device   key "<new|back>:<app|story|kids|sec>" (how they came in)
//   back    a return, by days since last time   key "1" | "7" | "30" | "more"
//   ret7    first return within a week of the first visit   key "1"
//   pwa     opened from the home-screen icon today          key "1"
//   read    a story read past its first tenth (once per device)   key <story slug>
//   done    a story finished (once per device)                    key <story slug>
//   share   key "link" | "pics" | "gift"
//   install the app was added to the home screen    key "app"
const FIXED = {
  day: /^(new|back):(app|story|kids|sec)$/, back: /^(1|7|30|more)$/, ret7: /^1$/, pwa: /^1$/,
  share: /^(link|pics|gift)$/, install: /^app$/,
};
const SLUG = /^[a-z0-9-]{2,40}$/;
const LANGS = ['ar', 'en', 'id', 'ur', 'tr', 'fr', 'bn', 'ms'];
// Link previews, crawlers and test browsers are not readers.
const BOT = /bot\b|bot\/|crawl|spider|preview|facebookexternalhit|whatsapp|telegram|slack|discord|headless|lighthouse|pingdom|curl|wget|python|node-fetch|axios/i;
const ready = new WeakMap();
// (admin/worker.js reads the same table for the control panel's «الأرقام»: GET /api/stats)
const table = db => ready.get(db) || ready.set(db, db.prepare('CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, lang TEXT NOT NULL, ev TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, lang, ev, k))').run().catch(e => { ready.delete(db); throw e; })).get(db);
// The day in Riyadh, where most readers are.
export const countDay = (now = Date.now()) => new Date(now + 3 * 3600e3).toISOString().slice(0, 10);

// Keeps only events the app really sends; a story event must name a real story (known: slug -> truthy).
export function cleanEvents(list, known) {
  const out = [], seen = new Set();
  for (const x of Array.isArray(list) ? list.slice(0, 8) : []) {
    if (!Array.isArray(x)) continue;
    const ev = String(x[0] || ''), k = String(x[1] || '');
    const ok = FIXED[ev] ? FIXED[ev].test(k) : (ev === 'read' || ev === 'done') && SLUG.test(k) && (!known || !!known(k));
    if (!ok || seen.has(ev + ' ' + k)) continue;
    seen.add(ev + ' ' + k); out.push([ev, k]);
  }
  return out;
}

const none = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
// storiesOf(lang): that edition's real story slugs (an object keyed by slug), or null when the list is not there.
export async function countApi(req, env, storiesOf) {
  if (req.method !== 'POST') return new Response('method', { status: 405 });
  const db = env.DB;
  // A browser that says "do not track me" is not counted at all, and neither is anything that is not a reader.
  if (!db || BOT.test(req.headers.get('User-Agent') || '') || req.headers.get('Sec-GPC') === '1' || req.headers.get('DNT') === '1') return none();
  let b = null;
  try { const t = await req.text(); if (t.length <= 1200) b = JSON.parse(t); } catch (e) {}
  if (!b || typeof b !== 'object') return none();
  const lang = LANGS.includes(b.l) ? b.l : 'ar';
  const stories = storiesOf ? await storiesOf(lang) : null;
  const list = cleanEvents(b.e, stories ? k => stories[k] : null);
  if (!list.length) return none();
  try {
    await table(db);
    const day = countDay(), sql = 'INSERT INTO counts (day, lang, ev, k, n) VALUES (?, ?, ?, ?, 1) ON CONFLICT (day, lang, ev, k) DO UPDATE SET n = n + 1';
    await db.batch(list.map(([ev, k]) => db.prepare(sql).bind(day, lang, ev, k)));
  } catch (e) { console.log(JSON.stringify({ count: 'failed', why: String(e && e.message || e).slice(0, 120) })); }
  return none();
}
