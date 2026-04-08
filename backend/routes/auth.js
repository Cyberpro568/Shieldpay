import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config.js';
import { getDb } from '../db.js';

const router = Router();
const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

function signUser(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      merchant_id: user.merchant_id,
    },
    JWT_SECRET,
    { expiresIn: '8h' },
  );
}

function setAuthCookie(req, res, token) {
  res.cookie('auth_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TOKEN_TTL_MS,
    path: '/',
  });
}

router.post('/register', (req, res) => {
  const db = getDb();
  const { email, password, merchant_name } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password required' });
  }
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) {
    return res.status(409).json({ error: 'Email already registered' });
  }
  const hash = bcrypt.hashSync(password, 10);
  const biz = merchant_name || `${email.split('@')[0]}'s business`;
  const tx = db.transaction(() => {
    const { lastInsertRowid: mid } = db
      .prepare('INSERT INTO merchants (business_name) VALUES (?)')
      .run(biz);
    const { lastInsertRowid: uid } = db
      .prepare(
        `INSERT INTO users (email, password_hash, role, merchant_id, display_name)
         VALUES (?, ?, 'merchant', ?, ?)`,
      )
      .run(email, hash, Number(mid), biz);
    return { userId: Number(uid), merchantId: Number(mid) };
  });
  const { userId, merchantId } = tx();
  const user = {
    id: userId,
    email,
    role: 'merchant',
    merchant_id: merchantId,
    display_name: biz,
  };
  const token = signUser(user);
  setAuthCookie(req, res, token);
  res.json({ user });
});

router.post('/login', (req, res) => {
  const db = getDb();
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'email and password required' });
  }
  const row = db
    .prepare(
      `SELECT id, email, password_hash, role, merchant_id, display_name FROM users WHERE email = ?`,
    )
    .get(email);
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const user = {
    id: row.id,
    email: row.email,
    role: row.role,
    merchant_id: row.merchant_id,
    display_name: row.display_name,
  };
  const token = signUser(user);
  setAuthCookie(req, res, token);
  res.json({ user });
});

router.post('/lab-instant-reset', (req, res) => {
  const db = getDb();
  const { email } = req.body || {};
  if (!email) {
    return res.status(400).json({ error: 'email required' });
  }
  const row = db
    .prepare(
      `SELECT id, email, role, merchant_id, display_name FROM users WHERE email = ?`,
    )
    .get(email);
  if (!row) {
    return res.status(404).json({ error: 'User not found' });
  }
  const tempPassword = Math.random().toString(36).slice(2, 12) + 'A1!';
  const hash = bcrypt.hashSync(tempPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    hash,
    row.id,
  );
  res.json({
    message:
      'Password reset initiated. Out-of-band delivery required in production systems.',
  });
});

router.get('/session', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1];
  const cookieToken = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('auth_token='))
    ?.slice('auth_token='.length);
  const jwtToken = token || cookieToken;
  if (!jwtToken) {
    return res.status(401).json({ error: 'No active session' });
  }
  try {
    const payload = jwt.verify(decodeURIComponent(jwtToken), JWT_SECRET);
    const db = getDb();
    const row = db
      .prepare(
        `SELECT id, email, role, merchant_id, display_name FROM users WHERE id = ?`,
      )
      .get(payload.sub);
    if (!row) {
      return res.status(401).json({ error: 'No active session' });
    }
    return res.json({ user: row });
  } catch {
    return res.status(401).json({ error: 'No active session' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('auth_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
  res.json({ ok: true });
});

export default router;
