-- وضع المعلم: Cloudflare D1 schema for worker/class.js (binding DB).
-- Create once:  npx wrangler d1 create qisas-class   (put the id in wrangler.jsonc)
-- Apply:        npx wrangler d1 execute qisas-class --remote --file worker/schema.sql
-- Times are milliseconds since 1970. Passwords and recovery codes are PBKDF2 hashes; tokens are stored as SHA-256 only.
CREATE TABLE IF NOT EXISTS teachers (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL DEFAULT '', salt TEXT NOT NULL, pw TEXT NOT NULL, rec TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, teacher TEXT NOT NULL, exp INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS sessions_teacher ON sessions (teacher);
CREATE TABLE IF NOT EXISTS kits (id TEXT PRIMARY KEY, teacher TEXT NOT NULL, data TEXT NOT NULL, share TEXT UNIQUE, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS kits_teacher ON kits (teacher);
CREATE TABLE IF NOT EXISTS classes (id TEXT PRIMARY KEY, teacher TEXT NOT NULL, name TEXT NOT NULL, code TEXT NOT NULL, s INTEGER NOT NULL, step INTEGER NOT NULL DEFAULT 0, open INTEGER NOT NULL DEFAULT 1, ask TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS classes_teacher ON classes (teacher);
CREATE INDEX IF NOT EXISTS classes_code ON classes (code, open);
CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, class TEXT NOT NULL, nick TEXT NOT NULL, h TEXT NOT NULL UNIQUE, exp INTEGER NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS students_class ON students (class);
CREATE TABLE IF NOT EXISTS entries (id TEXT PRIMARY KEY, class TEXT NOT NULL, student TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', text TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS entries_class ON entries (class);
CREATE INDEX IF NOT EXISTS entries_student ON entries (student);
-- «أهدِ قصة» (worker/gift.js makes this table itself on first use; listed here so the schema is complete)
CREATE TABLE IF NOT EXISTS gifts (g TEXT NOT NULL, slug TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (g, slug, v));
-- The anonymous count (worker/count.js makes this table itself on first use; listed here so the schema is complete):
-- one row per day, edition, event and key, and how many times it happened. Nothing in it belongs to a visitor.
CREATE TABLE IF NOT EXISTS counts (day TEXT NOT NULL, lang TEXT NOT NULL, ev TEXT NOT NULL, k TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, lang, ev, k));
-- worker/store.js (made on first use too): the editor's extra explanations, one row each, and "only N tries" counters.
CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, data TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL);
