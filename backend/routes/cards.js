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
  const rows = db
    .prepare(
      `SELECT c.id, c.merchant_id, c.customer_id, c.brand, c.exp_month, c.exp_year, c.label, c.created_at,
              cu.name AS customer_name,
              ('**** **** **** ' || substr(c.pan, -4, 4)) AS pan_masked
       FROM cards c
       JOIN customers cu ON cu.id = c.customer_id
       WHERE c.merchant_id = ?
       ORDER BY c.created_at DESC`,
    )
    .all(merchantId);
  res.json({ cards: rows });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const row = db
    .prepare(
      `SELECT c.id, c.merchant_id, c.customer_id, c.brand, c.exp_month, c.exp_year, c.label, c.created_at,
              cu.name AS customer_name,
              ('**** **** **** ' || substr(c.pan, -4, 4)) AS pan_masked
       FROM cards c
       JOIN customers cu ON cu.id = c.customer_id
       WHERE c.id = ? AND c.merchant_id = ?`,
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
  const {
    customer_id,
    pan,
    cvv,
    brand,
    exp_month,
    exp_year,
    label,
  } = req.body || {};
  if (!customer_id || !pan || !cvv) {
    return res.status(400).json({ error: 'customer_id, pan, cvv required' });
  }
  const cust = db
    .prepare('SELECT id FROM customers WHERE id = ? AND merchant_id = ?')
    .get(customer_id, merchantId);
  if (!cust) return res.status(400).json({ error: 'Invalid customer' });
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO cards (merchant_id, customer_id, pan, cvv, brand, exp_month, exp_year, label)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(
      merchantId,
      customer_id,
      String(pan),
      String(cvv),
      brand || 'unknown',
      exp_month || 12,
      exp_year || 2030,
      label || null,
    );
  const row = db.prepare('SELECT * FROM cards WHERE id = ?').get(lastInsertRowid);
  res.status(201).json({
    ...row,
    pan_masked: `**** **** **** ${String(row.pan).slice(-4)}`,
    cvv: undefined,
  });
});

// Fixed: enforce card ownership by merchant_id on updates.
router.put('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const cardId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    return res.status(400).json({ error: 'Invalid card id' });
  }
  const row = db
    .prepare('SELECT * FROM cards WHERE id = ? AND merchant_id = ?')
    .get(cardId, merchantId);
  if (!row) return res.status(404).json({ error: 'Not found' });
  const { label, exp_month, exp_year } = req.body || {};
  db.prepare(
    'UPDATE cards SET label = COALESCE(?, label), exp_month = COALESCE(?, exp_month), exp_year = COALESCE(?, exp_year) WHERE id = ? AND merchant_id = ?',
  ).run(
    label ?? row.label,
    exp_month ?? row.exp_month,
    exp_year ?? row.exp_year,
    cardId,
    merchantId,
  );
  const updated = db
    .prepare('SELECT * FROM cards WHERE id = ? AND merchant_id = ?')
    .get(cardId, merchantId);
  res.json({
    ...updated,
    pan_masked: `**** **** **** ${String(updated.pan).slice(-4)}`,
    cvv: undefined,
  });
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const cardId = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(cardId) || cardId <= 0) {
    return res.status(400).json({ error: 'Invalid card id' });
  }
  const existing = db
    .prepare('SELECT id FROM cards WHERE id = ? AND merchant_id = ?')
    .get(cardId, merchantId);
  if (!existing) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM cards WHERE id = ? AND merchant_id = ?').run(
    cardId,
    merchantId,
  );
  res.json({ ok: true });
});

export default router;
