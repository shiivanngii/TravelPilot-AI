import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config, redactSecrets } from '../config.js';

let dbInstance: Database.Database | null = null;

export function getDb(customPath?: string): Database.Database {
  if (dbInstance) return dbInstance;

  const dbPath = customPath ?? config.databasePath;
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trips (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      title TEXT NOT NULL,
      destination TEXT NOT NULL,
      country TEXT,
      start_date TEXT NOT NULL,
      days INTEGER NOT NULL,
      travelers INTEGER NOT NULL,
      budget REAL NOT NULL,
      currency TEXT NOT NULL,
      travel_style TEXT NOT NULL,
      itinerary_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_trips_owner ON trips(owner_id, updated_at DESC);

    CREATE TABLE IF NOT EXISTS mcp_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id TEXT,
      tool_name TEXT NOT NULL,
      arguments_json TEXT NOT NULL,
      result_json TEXT,
      status TEXT NOT NULL,
      duration_ms INTEGER NOT NULL,
      error_message TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_mcp_logs_created ON mcp_logs(id DESC);
  `);

  dbInstance = db;
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export interface SavedTripRow {
  id: string;
  owner_id: string;
  title: string;
  destination: string;
  country: string | null;
  start_date: string;
  days: number;
  travelers: number;
  budget: number;
  currency: string;
  travel_style: string;
  itinerary_json: string;
  created_at: string;
  updated_at: string;
}

export function insertTrip(trip: Omit<SavedTripRow, 'created_at' | 'updated_at'>): SavedTripRow {
  const db = getDb();
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO trips (id, owner_id, title, destination, country, start_date, days, travelers, budget, currency, travel_style, itinerary_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    trip.id,
    trip.owner_id,
    trip.title,
    trip.destination,
    trip.country,
    trip.start_date,
    trip.days,
    trip.travelers,
    trip.budget,
    trip.currency,
    trip.travel_style,
    trip.itinerary_json,
    now,
    now
  );
  return db.prepare('SELECT * FROM trips WHERE id = ?').get(trip.id) as SavedTripRow;
}

export function listTripsByOwner(ownerId: string): SavedTripRow[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM trips WHERE owner_id = ? ORDER BY updated_at DESC')
    .all(ownerId) as SavedTripRow[];
}

export function getTripByIdForOwner(id: string, ownerId: string): SavedTripRow | undefined {
  const db = getDb();
  return db
    .prepare('SELECT * FROM trips WHERE id = ? AND owner_id = ?')
    .get(id, ownerId) as SavedTripRow | undefined;
}

export function renameTripForOwner(id: string, ownerId: string, title: string): SavedTripRow | undefined {
  const db = getDb();
  const now = new Date().toISOString();
  const info = db
    .prepare('UPDATE trips SET title = ?, updated_at = ? WHERE id = ? AND owner_id = ?')
    .run(title, now, id, ownerId);
  if (info.changes === 0) return undefined;
  return getTripByIdForOwner(id, ownerId);
}

export function deleteTripForOwner(id: string, ownerId: string): boolean {
  const db = getDb();
  const info = db.prepare('DELETE FROM trips WHERE id = ? AND owner_id = ?').run(id, ownerId);
  return info.changes > 0;
}

export interface McpLogRow {
  id: number;
  owner_id: string | null;
  tool_name: string;
  arguments_json: string;
  result_json: string | null;
  status: string;
  duration_ms: number;
  error_message: string | null;
  created_at: string;
}

export function recordMcpLog(entry: {
  ownerId?: string | null;
  toolName: string;
  argumentsObj: unknown;
  resultObj?: unknown;
  status: 'success' | 'error';
  durationMs: number;
  errorMessage?: string | null;
}): void {
  const db = getDb();
  const argsJson = redactSecrets(JSON.stringify(entry.argumentsObj ?? {}));
  const resJson =
    entry.resultObj !== undefined
      ? redactSecrets(JSON.stringify(entry.resultObj)).slice(0, 16000)
      : null;
  const errMsg = entry.errorMessage ? redactSecrets(entry.errorMessage).slice(0, 1000) : null;

  db.prepare(
    `INSERT INTO mcp_logs (owner_id, tool_name, arguments_json, result_json, status, duration_ms, error_message, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    entry.ownerId ?? null,
    entry.toolName,
    argsJson,
    resJson,
    entry.status,
    entry.durationMs,
    errMsg,
    new Date().toISOString()
  );
}

export function listRecentMcpLogs(limit = 25): McpLogRow[] {
  const db = getDb();
  return db
    .prepare('SELECT * FROM mcp_logs ORDER BY id DESC LIMIT ?')
    .all(Math.min(Math.max(limit, 1), 100)) as McpLogRow[];
}

export function getMcpExecutionStats(): { totalCalls: number; successCalls: number; errorCalls: number } {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT COUNT(*) AS totalCalls,
              SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) AS successCalls,
              SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END) AS errorCalls
       FROM mcp_logs`
    )
    .get() as { totalCalls: number; successCalls: number | null; errorCalls: number | null };
  return {
    totalCalls: row.totalCalls ?? 0,
    successCalls: row.successCalls ?? 0,
    errorCalls: row.errorCalls ?? 0,
  };
}
