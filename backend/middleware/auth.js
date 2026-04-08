import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config.js';

function readCookieToken(req) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;
  const cookies = cookieHeader.split(';');
  for (const cookie of cookies) {
    const [rawKey, ...rest] = cookie.trim().split('=');
    if (rawKey === 'auth_token') {
      return decodeURIComponent(rest.join('='));
    }
  }
  return null;
}

export function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const headerToken = authHeader?.split(' ')[1];
  const token = headerToken || readCookieToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
}
