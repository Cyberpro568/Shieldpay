import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getDb } from '../db.js';

const router = Router();
router.use(authenticateToken);

router.get('/', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const { search } = req.query;
  let rows;
  if (search && String(search).trim()) {
    const q = String(search).trim().slice(0, 100);
    const like = `%${q}%`;
    rows = db
      .prepare(
        `SELECT * FROM customers
         WHERE merchant_id = ?
           AND (name LIKE ? OR email LIKE ?)
         ORDER BY created_at DESC`,
      )
      .all(merchantId, like, like);
  } else {
    rows = db
      .prepare(
        'SELECT * FROM customers WHERE merchant_id = ? ORDER BY created_at DESC',
      )
      .all(merchantId);
  }
  res.json({ customers: rows });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const row = db
    .prepare(
      'SELECT * FROM customers WHERE id = ? AND merchant_id = ?',
    )
    .get(req.params.id, merchantId);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

router.post('/', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const { name, email, phone } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO customers (merchant_id, name, email, phone) VALUES (?,?,?,?)`,
    )
    .run(merchantId, name, email || null, phone || null);
  const row = db.prepare('SELECT * FROM customers WHERE id = ?').get(lastInsertRowid);
  res.status(201).json(row);
});

// Fixed: enforce customer ownership by merchant_id on updates.
router.put('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const customerId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(customerId) || customerId <= 0) {
    return res.status(400).json({ error: 'Invalid customer id' });
  }
  const { name, email, phone } = req.body || {};
  const existing = db
    .prepare('SELECT * FROM customers WHERE id = ? AND merchant_id = ?')
    .get(customerId, merchantId);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare(
    'UPDATE customers SET name = COALESCE(?, name), email = COALESCE(?, email), phone = COALESCE(?, phone) WHERE id = ? AND merchant_id = ?',
  ).run(
    name ?? existing.name,
    email ?? existing.email,
    phone ?? existing.phone,
    customerId,
    merchantId,
  );
  const row = db
    .prepare('SELECT * FROM customers WHERE id = ? AND merchant_id = ?')
    .get(customerId, merchantId);
  res.json(row);
});

// Fixed: enforce customer ownership by merchant_id on deletes.
router.delete('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const customerId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(customerId) || customerId <= 0) {
    return res.status(400).json({ error: 'Invalid customer id' });
  }
  const existing = db
    .prepare('SELECT id FROM customers WHERE id = ? AND merchant_id = ?')
    .get(customerId, merchantId);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM customers WHERE id = ? AND merchant_id = ?').run(
    customerId,
    merchantId,
  );
  res.json({ ok: true });
});

export default router;
