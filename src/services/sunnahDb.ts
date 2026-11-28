// Penyimpanan lokal (SQLite): waktu luang & sunah yang sudah dikerjakan.

import type { SQLiteDatabase } from 'expo-sqlite';

import { ymd } from '@/services/dates';
import type { Slot } from '@/services/prayerTimes';

export async function initSunnahTables(db: SQLiteDatabase) {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS free_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      start_min INTEGER NOT NULL,
      end_min INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sunnah_logs (
      sunnah_key TEXT NOT NULL,
      log_date TEXT NOT NULL,
      PRIMARY KEY (sunnah_key, log_date)
    );
  `);
}

export function getSlots(db: SQLiteDatabase) {
  return db.getAllAsync<Slot>('SELECT id, start_min, end_min FROM free_slots ORDER BY start_min');
}

export function addSlot(db: SQLiteDatabase, a: number, b: number) {
  return db.runAsync('INSERT INTO free_slots (start_min, end_min) VALUES (?, ?)', [a, b]);
}

export function deleteSlot(db: SQLiteDatabase, id: number) {
  return db.runAsync('DELETE FROM free_slots WHERE id = ?', [id]);
}

export async function getDone(db: SQLiteDatabase) {
  const rows = await db.getAllAsync<{ sunnah_key: string }>(
    'SELECT sunnah_key FROM sunnah_logs WHERE log_date = ?',
    [ymd()],
  );
  const map: Record<string, boolean> = {};
  rows.forEach((r) => (map[r.sunnah_key] = true));
  return map;
}

export function setDone(db: SQLiteDatabase, key: string, selesai: boolean) {
  return selesai
    ? db.runAsync('INSERT OR IGNORE INTO sunnah_logs (sunnah_key, log_date) VALUES (?, ?)', [
        key,
        ymd(),
      ])
    : db.runAsync('DELETE FROM sunnah_logs WHERE sunnah_key = ? AND log_date = ?', [key, ymd()]);
}