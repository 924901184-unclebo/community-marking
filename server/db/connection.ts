import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import SCHEMA_SQL from './schema.js';

const DB_PATH = process.env.DB_PATH || './data/community.db';

// Ensure data directory exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
// Enable foreign keys
db.pragma('foreign_keys = ON');

// Run schema creation
db.exec(SCHEMA_SQL);

export default db;
