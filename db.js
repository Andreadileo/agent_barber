import Database from "better-sqlite3";

export const db = new Database("barbiere.db");

// tabella minimale
db.prepare(`
  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    hour INTEGER NOT NULL,
    created_at TEXT NOT NULL
  )
`).run();

// indice per evitare doppioni nello stesso giorno/ora
db.prepare(`
  CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_slot
  ON bookings (date, hour)
`).run();