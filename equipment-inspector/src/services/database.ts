import * as SQLite from "expo-sqlite";
import { JobsiteEntry } from "../domain/models";

const DB_NAME = "jobsite.db";

export async function initDatabase() {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY NOT NULL,
      photoUri TEXT NOT NULL,
      audioUri TEXT,
      transcript TEXT,
      latitude REAL,
      longitude REAL,
      accuracy REAL,
      timestamp TEXT NOT NULL,
      structuredLog TEXT NOT NULL,
      syncStatus TEXT NOT NULL,
      error TEXT
    );
  `);
}

export async function saveEntry(entry: JobsiteEntry) {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.runAsync(
    `INSERT OR REPLACE INTO entries (id, photoUri, audioUri, transcript, latitude, longitude, accuracy, timestamp, structuredLog, syncStatus, error) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      entry.id,
      entry.photoUri,
      entry.audioUri || null,
      entry.transcript || null,
      entry.latitude || null,
      entry.longitude || null,
      entry.accuracy || null,
      entry.timestamp,
      JSON.stringify(entry.structuredLog),
      entry.syncStatus,
      entry.error || null,
    ]
  );
}

export async function getAllEntries(): Promise<JobsiteEntry[]> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  const rows = await db.getAllAsync("SELECT * FROM entries ORDER BY timestamp DESC");
  
  return rows.map((row: any) => ({
    ...row,
    structuredLog: JSON.parse(row.structuredLog),
  }));
}

export async function getPendingEntries(): Promise<JobsiteEntry[]> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  const rows = await db.getAllAsync("SELECT * FROM entries WHERE syncStatus IN ('Pending', 'Failed')");
  
  return rows.map((row: any) => ({
    ...row,
    structuredLog: JSON.parse(row.structuredLog),
  }));
}

export async function updateEntryStatus(id: string, status: JobsiteEntry["syncStatus"], error?: string) {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.runAsync("UPDATE entries SET syncStatus = ?, error = ? WHERE id = ?", [status, error || null, id]);
}

export async function deleteEntry(id: string) {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.runAsync("DELETE FROM entries WHERE id = ?", [id]);
}
