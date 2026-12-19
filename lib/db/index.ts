import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "kiro-travel.db");

type DbHandle = {
  sqlite: Database.Database;
  db: BetterSQLite3Database<typeof schema>;
};

const globalForDb = globalThis as unknown as {
  __kiroTravelDb?: DbHandle;
};

function ensureSchema(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      session_id TEXT,
      title TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'full_plan',
      category TEXT NOT NULL DEFAULT 'trip_plans',
      purpose TEXT,
      passport_country TEXT,
      origin_country TEXT,
      destination TEXT,
      duration TEXT,
      budget_json TEXT,
      profile_json TEXT,
      eve_session_json TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch('subsec') * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch('subsec') * 1000)
    );

    CREATE INDEX IF NOT EXISTS idx_trips_session_id ON trips(session_id);
    CREATE INDEX IF NOT EXISTS idx_trips_updated_at ON trips(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_trips_category ON trips(category);

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      parts_json TEXT NOT NULL,
      steps_json TEXT,
      quick_replies_json TEXT,
      follow_ups_json TEXT,
      created_at INTEGER NOT NULL DEFAULT (unixepoch('subsec') * 1000)
    );

    CREATE INDEX IF NOT EXISTS idx_messages_trip_id ON messages(trip_id, created_at);

    CREATE TABLE IF NOT EXISTS travel_artifacts (
      id TEXT PRIMARY KEY,
      trip_id TEXT NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      data_json TEXT NOT NULL,
      sources_json TEXT NOT NULL DEFAULT '[]',
      created_at INTEGER NOT NULL DEFAULT (unixepoch('subsec') * 1000),
      updated_at INTEGER NOT NULL DEFAULT (unixepoch('subsec') * 1000)
    );

    CREATE INDEX IF NOT EXISTS idx_artifacts_trip_id ON travel_artifacts(trip_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS search_cache (
      cache_key TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      results_json TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS trip_search_fts USING fts5(
      trip_id UNINDEXED,
      item_type UNINDEXED,
      item_id UNINDEXED,
      title,
      destination,
      body,
      tokenize = 'unicode61 remove_diacritics 2'
    );
  `);
}

function createDbHandle(): DbHandle {
  const dbPath = process.env.KIRO_DB_PATH ?? DEFAULT_DB_PATH;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const sqlite = new Database(dbPath);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("busy_timeout = 5000");
  sqlite.pragma("foreign_keys = ON");
  ensureSchema(sqlite);

  const db = drizzle(sqlite, { schema });
  return { sqlite, db };
}

export function getDbHandle(): DbHandle {
  if (!globalForDb.__kiroTravelDb) {
    globalForDb.__kiroTravelDb = createDbHandle();
  }
  return globalForDb.__kiroTravelDb;
}

export function getDb(): BetterSQLite3Database<typeof schema> {
  return getDbHandle().db;
}

export function getSqlite(): Database.Database {
  return getDbHandle().sqlite;
}
