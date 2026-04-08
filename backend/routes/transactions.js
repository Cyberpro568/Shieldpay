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
      `SELECT t.*, c.name AS customer_name
       FROM transactions t
       LEFT JOIN customers c ON c.id = t.customer_id
       WHERE t.merchant_id = ?
       ORDER BY t.created_at DESC
       LIMIT 200`,
    )
    .all(merchantId);
  res.json({ transactions: rows });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const row = db
    .prepare(
      `SELECT t.*,
              c.name AS customer_name,
              ('**** **** **** ' || substr(card.pan, -4, 4)) AS card_pan_masked,
              card.brand AS card_brand
       FROM transactions t
       LEFT JOIN customers c ON c.id = t.customer_id
       LEFT JOIN cards card ON card.id = t.card_id
       WHERE t.id = ? AND t.merchant_id = ?`,
    )
    .get(req.params.id, merchantId);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

export default router;
