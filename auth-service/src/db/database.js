import initSqlJs from 'sql.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { env } from '../config/env.js';

const require = createRequire(import.meta.url);

let db;

function ensureSchema(database) {
  database.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  database.run(`
    CREATE TABLE IF NOT EXISTS password_otps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      otp_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);
  database.run(`
    CREATE TABLE IF NOT EXISTS simulations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      product_id TEXT,
      product_name TEXT,
      product_type TEXT,
      issuer TEXT,
      amount REAL NOT NULL,
      months INTEGER NOT NULL,
      gross_value REAL,
      net_value REAL,
      ir_amount REAL,
      b3_fee REAL,
      is_tax_exempt INTEGER DEFAULT 0,
      result_json TEXT,
      photo_data TEXT,
      is_favorite INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(user_id) REFERENCES users(id)
    );
  `);
}

export async function getDb() {
  if (db) return db;
  const SQL = await initSqlJs({
    locateFile: (file) => {
      try {
        return require.resolve(`sql.js/dist/${file}`);
      } catch {
        return file;
      }
    },
  });
  const dbPath = resolve(env.dbPath);
  mkdirSync(dirname(dbPath), { recursive: true });
  if (existsSync(dbPath)) {
    const file = readFileSync(dbPath);
    db = new SQL.Database(file);
  } else {
    db = new SQL.Database();
  }
  ensureSchema(db);
  persistDb();
  return db;
}

export function persistDb() {
  if (!db) return;
  const dbPath = resolve(env.dbPath);
  mkdirSync(dirname(dbPath), { recursive: true });
  const data = db.export();
  writeFileSync(dbPath, Buffer.from(data));
}

export function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows[0] || null;
}

export function execute(sql, params = []) {
  db.run(sql, params);
  persistDb();
  const last = queryOne('SELECT last_insert_rowid() AS id');
  return { lastInsertRowid: last?.id };
}
