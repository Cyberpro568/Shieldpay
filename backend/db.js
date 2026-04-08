import Database from 'better-sqlite3';
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  DATABASE_PATH,
} from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db;

export function getDb() {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export function initDb() {
  const resolved = path.isAbsolute(DATABASE_PATH)
    ? DATABASE_PATH
    : path.join(process.cwd(), DATABASE_PATH);
  const dir = path.dirname(resolved);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(resolved);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS merchants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      business_name TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin','merchant')),
      merchant_id INTEGER REFERENCES merchants(id),
      display_name TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      merchant_id INTEGER NOT NULL REFERENCES merchants(id),
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- ARKO-LAB-09: Full test PAN + CVV stored in plaintext (lab only — illegal in production; use vault/tokenization in real systems).
    CREATE TABLE IF NOT EXISTS cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      merchant_id INTEGER NOT NULL REFERENCES merchants(id),
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      pan TEXT NOT NULL,
      cvv TEXT NOT NULL,
      brand TEXT,
      exp_month INTEGER,
      exp_year INTEGER,
      label TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      merchant_id INTEGER NOT NULL REFERENCES merchants(id),
      customer_id INTEGER REFERENCES customers(id),
      card_id INTEGER REFERENCES cards(id),
      amount_cents INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      status TEXT NOT NULL,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS api_keys (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      merchant_id INTEGER NOT NULL REFERENCES merchants(id),
      label TEXT NOT NULL,
      key_value TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS webhooks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      merchant_id INTEGER NOT NULL REFERENCES merchants(id),
      url TEXT NOT NULL,
      secret TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_customers_merchant ON customers(merchant_id);
    CREATE INDEX IF NOT EXISTS idx_cards_merchant ON cards(merchant_id);
    CREATE INDEX IF NOT EXISTS idx_tx_merchant ON transactions(merchant_id);
  `);

  seedIfNeeded();
}

function seedIfNeeded() {
  const userCount = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (userCount > 0) return;

  const hash = (p) => bcrypt.hashSync(p, 10);

  const insertMerchant = db.prepare(
    'INSERT INTO merchants (business_name) VALUES (?)',
  );
  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, role, merchant_id, display_name)
    VALUES (?, ?, ?, ?, ?)
  `);

  const tx = db.transaction(() => {
    const { lastInsertRowid: mid } = insertMerchant.run('Demo Merchant Co.');
    insertUser.run(
      'merchant@demo.com',
      hash('Demo1234!'),
      'merchant',
      Number(mid),
      'Demo Merchant',
    );

    const { lastInsertRowid: aid } = insertMerchant.run('ShieldPay Platform');
    insertUser.run(
      ADMIN_EMAIL,
      hash(ADMIN_PASSWORD),
      'admin',
      null,
      'Platform Admin',
    );
  });
  tx();

  const demoMerchant = db
    .prepare(
      "SELECT u.merchant_id FROM users u WHERE u.email = 'merchant@demo.com'",
    )
    .get();
  const merchantId = demoMerchant.merchant_id;

  const cust1 = db
    .prepare(
      'INSERT INTO customers (merchant_id, name, email, phone) VALUES (?,?,?,?)',
    )
    .run(merchantId, 'Alex Test', 'alex@test.demo', '555-0100');
  const cust2 = db
    .prepare(
      'INSERT INTO customers (merchant_id, name, email, phone) VALUES (?,?,?,?)',
    )
    .run(merchantId, 'Jordan Sample', 'jordan@test.demo', '555-0101');

  const c1 = cust1.lastInsertRowid;
  const c2 = cust2.lastInsertRowid;

  db.prepare(
    `INSERT INTO cards (merchant_id, customer_id, pan, cvv, brand, exp_month, exp_year, label)
     VALUES (?,?,?,?,?,?,?,?)`,
  ).run(
    merchantId,
    c1,
    '4111111111111111',
    '123',
    'visa',
    12,
    2028,
    'Visa test',
  );
  db.prepare(
    `INSERT INTO cards (merchant_id, customer_id, pan, cvv, brand, exp_month, exp_year, label)
     VALUES (?,?,?,?,?,?,?,?)`,
  ).run(
    merchantId,
    c1,
    '5555555555554444',
    '456',
    'mastercard',
    6,
    2027,
    'MC test',
  );
  db.prepare(
    `INSERT INTO cards (merchant_id, customer_id, pan, cvv, brand, exp_month, exp_year, label)
     VALUES (?,?,?,?,?,?,?,?)`,
  ).run(
    merchantId,
    c2,
    '378282246310005',
    '789',
    'amex',
    3,
    2029,
    'Amex test',
  );

  const cards = db
    .prepare('SELECT id FROM cards WHERE merchant_id = ?')
    .all(merchantId);
  const amounts = [1299, 4500, 999, 25000, 1200];
  const statuses = ['succeeded', 'succeeded', 'pending', 'succeeded', 'failed'];
  for (let i = 0; i < 5; i++) {
    const day = 5 - i;
    db.prepare(
      `INSERT INTO transactions (merchant_id, customer_id, card_id, amount_cents, status, description, created_at)
       VALUES (?,?,?,?,?,?, datetime('now', ?))`,
    ).run(
      merchantId,
      i % 2 === 0 ? c1 : c2,
      cards[i % cards.length].id,
      amounts[i],
      statuses[i],
      `Demo charge ${i + 1}`,
      `-${day} days`,
    );
  }

  db.prepare(
    'INSERT INTO api_keys (merchant_id, label, key_value) VALUES (?,?,?)',
  ).run(merchantId, 'Default', 'sp_test_' + 'demo'.repeat(8));
  db.prepare(
    'INSERT INTO webhooks (merchant_id, url, secret) VALUES (?,?,?)',
  ).run(
    merchantId,
    'https://example.com/webhooks/shieldpay',
    'whsec_lab_only',
  );
}

export function ensureDemoMerchant() {
  const row = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get('merchant@demo.com');
  if (row) return;

  const hash = (p) => bcrypt.hashSync(p, 10);
  const insertMerchant = db.prepare(
    'INSERT INTO merchants (business_name) VALUES (?)',
  );
  const insertUser = db.prepare(`
    INSERT INTO users (email, password_hash, role, merchant_id, display_name)
    VALUES (?, ?, ?, ?, ?)
  `);
  const tx = db.transaction(() => {
    const { lastInsertRowid: mid } = insertMerchant.run('Demo Merchant Co.');
    insertUser.run(
      'merchant@demo.com',
      hash('Demo1234!'),
      'merchant',
      Number(mid),
      'Demo Merchant',
    );
  });
  tx();
}
