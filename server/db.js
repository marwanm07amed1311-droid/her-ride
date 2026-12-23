import { mkdirSync } from 'node:fs';
import path from 'node:path';

/**
 * SQLite, with no build step required.
 *
 * Prefers Node's built-in `node:sqlite` (Node 22.13+ / 24). Falls back to the
 * `better-sqlite3` package if the built-in is not available, so the app runs
 * on older Node versions too. Both are used through the same small surface:
 * exec(), prepare().run/get/all().
 */

// Where the database lives. On a host, set DATA_DIR to a mounted disk so the
// data survives restarts; locally it defaults to ./data.
const DATA_DIR =
  process.env.DATA_DIR || (process.env.VERCEL ? '/tmp/her-ride-data' : path.join(process.cwd(), 'data'));
const DB_PATH = process.env.HER_RIDE_DB || path.join(DATA_DIR, 'her-ride.db');
mkdirSync(path.dirname(DB_PATH), { recursive: true });

async function openDatabase() {
  const forced = process.env.HER_RIDE_DB_DRIVER;

  if (forced !== 'better-sqlite3') {
    try {
      const { DatabaseSync } = await import('node:sqlite');
      const db = new DatabaseSync(DB_PATH);
      db.exec('PRAGMA journal_mode = WAL');
      db.exec('PRAGMA foreign_keys = ON');
      return { db, driver: 'node:sqlite' };
    } catch (err) {
      if (forced === 'node:sqlite') throw err;
    }
  }

  const { default: Database } = await import('better-sqlite3');
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return { db, driver: 'better-sqlite3' };
}

const { db, driver } = await openDatabase();
export { db, driver };

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS favorites (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label      TEXT NOT NULL,
  address    TEXT,
  lat        REAL NOT NULL,
  lon        REAL NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS favorites_user ON favorites(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rides (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          TEXT NOT NULL,
  tier_id         TEXT NOT NULL,
  tier_name       TEXT NOT NULL,
  pickup_label    TEXT NOT NULL,
  pickup_address  TEXT,
  pickup_lat      REAL NOT NULL,
  pickup_lon      REAL NOT NULL,
  drop_label      TEXT NOT NULL,
  drop_address    TEXT,
  drop_lat        REAL NOT NULL,
  drop_lon        REAL NOT NULL,
  distance_m      INTEGER NOT NULL,
  duration_s      INTEGER NOT NULL,
  price_egp       REAL NOT NULL,
  price_breakdown TEXT NOT NULL,
  route_geometry  TEXT,
  demo_driver     TEXT,
  timeline        TEXT NOT NULL,
  created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS rides_user ON rides(user_id, created_at DESC);
`);
