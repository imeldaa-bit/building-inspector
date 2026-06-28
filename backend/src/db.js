const Database = require('better-sqlite3')
const path = require('path')

const db = new Database(path.join(__dirname, '..', 'inspector.db'))

db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    building_name TEXT,
    client TEXT,
    date TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS floors (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    floor_name TEXT NOT NULL,
    floor_order INTEGER DEFAULT 0,
    map_filename TEXT,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS faults (
    id TEXT PRIMARY KEY,
    floor_id TEXT NOT NULL,
    fault_number INTEGER NOT NULL,
    x_pct REAL NOT NULL,
    y_pct REAL NOT NULL,
    fault_type TEXT DEFAULT '',
    reading TEXT DEFAULT '',
    photo_codes TEXT DEFAULT '[]',
    notes TEXT DEFAULT '',
    FOREIGN KEY (floor_id) REFERENCES floors(id) ON DELETE CASCADE
  );
`)

module.exports = db
