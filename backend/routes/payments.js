import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getDb } from '../db.js';

const router = Router();
router.use(authenticateToken);

router.post('/process', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const { customer_id, card_id, amount_dollars, description } = req.body || {};
  if (!card_id || amount_dollars == null) {
    return res.status(400).json({ error: 'card_id and amount_dollars required' });
  }
  const card = db
    .prepare('SELECT * FROM cards WHERE id = ? AND merchant_id = ?')
    .get(card_id, merchantId);
  if (!card) {
    return res.status(400).json({ error: 'Invalid card' });
  }
  const cents = Math.round(Number(amount_dollars) * 100);
  if (!Number.isFinite(cents) || cents <= 0) {
    return res.status(400).json({ error: 'Invalid amount' });
  }
  const status = cents > 1_000_000 ? 'failed' : 'succeeded';
  const { lastInsertRowid } = db
    .prepare(
      `INSERT INTO transactions (merchant_id, customer_id, card_id, amount_cents, status, description)
       VALUES (?,?,?,?,?,?)`,
    )
    .run(
      merchantId,
      customer_id || card.customer_id,
      card_id,
      cents,
      status,
      description || 'Payment',
    );
  const tx = db
    .prepare(
      `SELECT t.*, c.name AS customer_name FROM transactions t
       LEFT JOIN customers c ON c.id = t.customer_id WHERE t.id = ?`,
    )
    .get(lastInsertRowid);
  res.status(201).json(tx);
});

export default router;
