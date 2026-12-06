// Two things that must not lose a write when two requests arrive at the same moment, kept in D1 (binding DB) when it is
// bound, with the old KV way as the fallback:
//
// 1. The editor's extra explanations ("notes"). In KV they were one document: read it, change it, write it back, so two
//    saves at the same moment could drop one of them. In D1 each note is its own row, and a save touches only its row.
//    The whole list is still copied to KV "notes" after every save, for the admin Worker's /notes page and backups.
//    The first time the table is used, the notes already in KV are copied into it (once: a row in `meta` says so).
//
// 2. "Only N tries from one address" counters (wrong PIN, contact form, teacher login/sign-up/join). In KV a counter is
//    read, then written, so tries sent together all read the same number. In D1 one statement adds one and gives back
//    the new number, so each try gets its own count.
//
// The tables are made here on first use (also listed in worker/schema.sql).

const TABLES = [
  'CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, data TEXT NOT NULL, at INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL)',
];
const ready = new WeakMap();
const tables = db => ready.get(db) || ready.set(db, db.batch(TABLES.map(s => db.prepare(s))).catch(e => { ready.delete(db); throw e; })).get(db);

// ---------- try counters ----------

// How many tries `key` has used in its current window (0 when none or the window has passed).
export async function tries(env, key) {
  if (env.DB) {
    await tables(env.DB);
    const r = await env.DB.prepare('SELECT n FROM rl WHERE k = ? AND exp > ?').bind(key, Date.now()).first();
    return r ? r.n : 0;
  }
  return +(await env.APP.get(key) || 0);
}

// Counts one more try for `key` and gives back the new total. A window lasts `ttl` seconds from its first try.
export async function addTry(env, key, ttl) {
  if (env.DB) {
    await tables(env.DB);
    const now = Date.now(), exp = now + ttl * 1000;
    const r = await env.DB.prepare('INSERT INTO rl (k, n, exp) VALUES (?, 1, ?) ON CONFLICT (k) DO UPDATE SET ' +
      'n = CASE WHEN rl.exp <= ? THEN 1 ELSE rl.n + 1 END, exp = CASE WHEN rl.exp <= ? THEN excluded.exp ELSE rl.exp END RETURNING n')
      .bind(key, exp, now, now).first();
    // Old windows are cleared now and then, so the table stays small.
    if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM rl WHERE exp <= ?').bind(now).run();
    return r ? r.n : 1;
  }
  const n = +(await env.APP.get(key) || 0) + 1;
  await env.APP.put(key, String(n), { expirationTtl: ttl });
  return n;
}

// Gives back one try (a try counted ahead that turned out to be right).
export async function undoTry(env, key) {
  if (env.DB) { await env.DB.prepare('UPDATE rl SET n = MAX(n - 1, 0) WHERE k = ?').bind(key).run(); return; }
  const n = +(await env.APP.get(key) || 0);
  if (n > 0) await env.APP.put(key, String(n - 1), { expirationTtl: 900 });
}

// ---------- notes ----------

const kvNotes = async env => (await env.APP.get('notes', 'json')) || { notes: [] };

async function notesTable(env) {
  const db = env.DB;
  await tables(db);
  // Whoever adds this row first copies the KV notes in; everyone else finds it there and skips.
  const claim = await db.prepare("INSERT INTO meta (k, v) VALUES ('notes-imported', ?) ON CONFLICT (k) DO NOTHING").bind(String(Date.now())).run();
  if (claim && claim.meta && claim.meta.changes) {
    try {
      const old = await kvNotes(env);
      const list = (old.notes || []).filter(n => n && typeof n.id === 'string');
      const at = n => Date.parse(n.at) || Date.now();
      if (list.length) await db.batch(list.map(n => db.prepare('INSERT OR IGNORE INTO notes (id, data, at) VALUES (?, ?, ?)').bind(n.id, JSON.stringify(n), at(n))));
      await db.prepare("INSERT INTO meta (k, v) VALUES ('notes-v', ?) ON CONFLICT (k) DO NOTHING").bind(String(old.v || 0)).run();
    } catch (e) {
      await db.prepare("DELETE FROM meta WHERE k = 'notes-imported'").run(); // try again on the next request
      throw e;
    }
  }
}

export async function getNotes(env) {
  if (!env.DB) return kvNotes(env);
  await notesTable(env);
  const [rows, v] = await Promise.all([
    env.DB.prepare('SELECT data FROM notes ORDER BY at, id').all(),
    env.DB.prepare("SELECT v FROM meta WHERE k = 'notes-v'").first(),
  ]);
  const notes = ((rows && rows.results) || []).map(r => { try { return JSON.parse(r.data); } catch (e) { return null; } }).filter(Boolean);
  return { v: v ? +v.v || 0 : 0, notes };
}

// Saves `note` (or deletes `id` when note is null). Gives back { v } or { error: 'full' }.
export async function saveNote(env, id, note, max) {
  const v = Date.now();
  if (!env.DB) { // the old way: one document
    const doc = await kvNotes(env);
    doc.notes = doc.notes.filter(n => n.id !== id);
    if (note) { if (doc.notes.length >= max) return { error: 'full' }; doc.notes.push(note); }
    doc.v = v;
    await env.APP.put('notes', JSON.stringify(doc));
    return { v };
  }
  const db = env.DB;
  await notesTable(env);
  if (note) {
    const c = await db.prepare('SELECT COUNT(*) AS c FROM notes WHERE id != ?').bind(id).first();
    if (c && c.c >= max) return { error: 'full' };
  }
  const bump = db.prepare("INSERT INTO meta (k, v) VALUES ('notes-v', ?) ON CONFLICT (k) DO UPDATE SET v = MAX(CAST(meta.v AS INTEGER), CAST(excluded.v AS INTEGER))").bind(String(v));
  await db.batch([note
    ? db.prepare('INSERT INTO notes (id, data, at) VALUES (?, ?, ?) ON CONFLICT (id) DO UPDATE SET data = excluded.data, at = excluded.at').bind(id, JSON.stringify(note), v)
    : db.prepare('DELETE FROM notes WHERE id = ?').bind(id), bump]);
  // The copy in KV, for the admin pages. Two saves at the same moment can leave it one save behind until the next one;
  // the app itself always reads D1.
  try { await env.APP.put('notes', JSON.stringify(await getNotes(env))); } catch (e) {}
  return { v };
}
