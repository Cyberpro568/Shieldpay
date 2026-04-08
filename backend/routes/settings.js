import { Router } from 'express';
import net from 'net';
import { authenticateToken } from '../middleware/auth.js';
import { getDb } from '../db.js';

const router = Router();
router.use(authenticateToken);

function isPrivateIpv4(host) {
  const parts = host.split('.').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  return (
    a === 10 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a === 127 ||
    (a === 169 && b === 254) ||
    a === 0
  );
}

function isBlockedHostname(hostname) {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h === 'metadata.google.internal' ||
    h === '169.254.169.254'
  ) {
    return true;
  }
  const ipVersion = net.isIP(h);
  if (ipVersion === 4) {
    return isPrivateIpv4(h);
  }
  if (ipVersion === 6) {
    return (
      h === '::1' ||
      h === '::' ||
      h.startsWith('fe80:') ||
      h.startsWith('fc') ||
      h.startsWith('fd')
    );
  }
  return false;
}

function validateWebhookUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return { ok: false, error: 'url required' };
  }
  const value = rawUrl.trim();
  if (value.length > 2048) {
    return { ok: false, error: 'url too long' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: 'Invalid webhook url' };
  }
  if (!(parsed.protocol === 'https:' || parsed.protocol === 'http:')) {
    return { ok: false, error: 'Webhook url must start with http:// or https://' };
  }
  if (isBlockedHostname(parsed.hostname)) {
    return { ok: false, error: 'Webhook destination is not allowed' };
  }
  return { ok: true, normalized: parsed.toString() };
}

function maskSecret(value, visible = 4) {
  if (!value) return null;
  const str = String(value);
  if (str.length <= visible) return '*'.repeat(str.length);
  return `${'*'.repeat(Math.max(0, str.length - visible))}${str.slice(-visible)}`;
}

router.get('/profile', (req, res) => {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.merchant_id, m.business_name
       FROM users u
       LEFT JOIN merchants m ON m.id = u.merchant_id
       WHERE u.id = ?`,
    )
    .get(req.user.sub);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

router.put('/profile', (req, res) => {
  const db = getDb();
  const { display_name } = req.body || {};
  db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(
    display_name ?? null,
    req.user.sub,
  );
  const row = db
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.role, u.merchant_id, m.business_name
       FROM users u
       LEFT JOIN merchants m ON m.id = u.merchant_id
       WHERE u.id = ?`,
    )
    .get(req.user.sub);
  res.json(row);
});

router.get('/api-keys', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const keys = db
    .prepare(
      'SELECT id, label, key_value, created_at FROM api_keys WHERE merchant_id = ? ORDER BY created_at DESC',
    )
    .all(merchantId)
    .map((k) => ({
      ...k,
      key_value: maskSecret(k.key_value),
    }));
  res.json({ api_keys: keys });
});

router.post('/api-keys', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const { label } = req.body || {};
  const key = 'sp_test_' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  const { lastInsertRowid } = db
    .prepare(
      'INSERT INTO api_keys (merchant_id, label, key_value) VALUES (?,?,?)',
    )
    .run(merchantId, label || 'API key', key);
  const row = db.prepare('SELECT * FROM api_keys WHERE id = ?').get(lastInsertRowid);
  res.status(201).json(row);
});

router.get('/webhooks', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const hooks = db
    .prepare(
      'SELECT id, url, secret, created_at FROM webhooks WHERE merchant_id = ? ORDER BY created_at DESC',
    )
    .all(merchantId)
    .map((h) => ({
      ...h,
      secret: maskSecret(h.secret),
    }));
  res.json({ webhooks: hooks });
});

router.post('/webhooks', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const { url, secret } = req.body || {};
  const checked = validateWebhookUrl(url);
  if (!checked.ok) {
    return res.status(400).json({ error: checked.error });
  }
  const { lastInsertRowid } = db
    .prepare(
      'INSERT INTO webhooks (merchant_id, url, secret) VALUES (?,?,?)',
    )
    .run(merchantId, checked.normalized, secret || null);
  const row = db.prepare('SELECT * FROM webhooks WHERE id = ?').get(lastInsertRowid);
  res.status(201).json({
    ...row,
    secret: maskSecret(row.secret),
  });
});

router.get('/export/customers.json', (req, res) => {
  const db = getDb();
  const merchantId = req.user.merchant_id;
  if (!merchantId) {
    return res.status(403).json({ error: 'Merchants only' });
  }
  const rows = db
    .prepare('SELECT * FROM customers WHERE merchant_id = ?')
    .all(merchantId);
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Content-Disposition', 'attachment; filename="customers.json"');
  res.send(JSON.stringify(rows, null, 2));
});

export default router;
