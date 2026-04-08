import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getDb } from '../db.js';

const router = Router();
router.use(authenticateToken);

router.get('/dashboard', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const totals = db
    .prepare(
      `SELECT
         COUNT(DISTINCT c.id) AS customer_count,
         COUNT(DISTINCT card.id) AS card_count,
         COUNT(DISTINCT t.id) AS transaction_count,
         COALESCE(SUM(CASE WHEN t.status = 'succeeded' THEN t.amount_cents ELSE 0 END), 0) AS volume_cents
       FROM merchants m
       LEFT JOIN customers c ON c.merchant_id = m.id
       LEFT JOIN cards card ON card.merchant_id = m.id
       LEFT JOIN transactions t ON t.merchant_id = m.id
       WHERE m.id = ?`,
    )
    .get(merchantId);

  const byDay = db
    .prepare(
      `SELECT date(created_at) AS day,
              SUM(CASE WHEN status = 'succeeded' THEN amount_cents ELSE 0 END) AS succeeded_cents,
              COUNT(*) AS tx_count
       FROM transactions
       WHERE merchant_id = ? AND created_at >= datetime('now', '-7 days')
       GROUP BY date(created_at)
       ORDER BY day ASC`,
    )
    .all(merchantId);

  const recent = db
    .prepare(
      `SELECT t.id, t.amount_cents, t.status, t.description, t.created_at, c.name AS customer_name
       FROM transactions t
       LEFT JOIN customers c ON c.id = t.customer_id
       WHERE t.merchant_id = ?
       ORDER BY t.created_at DESC
       LIMIT 8`,
    )
    .all(merchantId);

  res.json({
    totals,
    by_day: byDay,
    recent_transactions: recent,
  });
});

export default router;
