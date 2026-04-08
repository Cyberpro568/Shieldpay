import dotenv from 'dotenv';

dotenv.config();

export const PORT = Number(process.env.PORT) || 8788;

export const DATABASE_PATH =
  process.env.DATABASE_PATH || './backend/data/shieldpay.db';

function requireStrongSecret(name, minLength = 32) {
  const value = process.env[name];
  if (!value || value.length < minLength) {
    throw new Error(
      `[ShieldPay] Missing or weak ${name}. Set ${name} in .env with at least ${minLength} characters.`,
    );
  }
  return value;
}

export const JWT_SECRET = requireStrongSecret('JWT_SECRET');

export const SESSION_SECRET = requireStrongSecret('SESSION_SECRET');

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@shieldpay.demo';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin1234!';
