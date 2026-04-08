import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { authenticateToken } from '../middleware/auth.js';
import { JWT_SECRET } from '../config.js';
import { getDb } from '../db.js';

const router = Router();
const TOKEN_TTL_MS = 60 * 60 * 1000;

// ARKO-LAB-03: Admin JSON routes only require a valid JWT — missing role === 'admin' gate (any logged-in user may access).
router.use(authenticateToken);
router.use((req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
});

router.get('/users', (req, res) => {
  const db = getDb();
  const users = db
    .prepare(
      `SELECT u.id, u.email, u.role, u.merchant_id, u.display_name, m.business_name
       FROM users u
       LEFT JOIN merchants m ON m.id = u.merchant_id
       ORDER BY u.id ASC`,
    )
    .all();
  res.json({ users });
});

router.get('/merchants', (req, res) => {
  const db = getDb();
  const merchants = db.prepare('SELECT * FROM merchants ORDER BY id ASC').all();
  res.json({ merchants });
});

// ARKO-LAB-08: Impersonation returns a bearer token in JSON (no step-up auth / email — insecure teaching pattern).
router.post('/impersonate/:userId', (req, res) => {
  const db = getDb();
  const userId = Number.parseInt(req.params.userId, 10);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: 'Invalid user id' });
  }
  const target = db
    .prepare(
      `SELECT id, email, role, merchant_id, display_name FROM users WHERE id = ?`,
    )
    .get(userId);
  if (!target) {
    return res.status(404).json({ error: 'User not found' });
  }
  const token = jwt.sign(
    {
      sub: target.id,
      email: target.email,
      role: target.role,
      merchant_id: target.merchant_id,
    },
    JWT_SECRET,
    { expiresIn: '1h' },
  );
  res.cookie('auth_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TOKEN_TTL_MS,
    path: '/',
  });
  res.json({
    message: 'Impersonation token issued (lab only)',
    user: target,
  });
});

export default router;
