import express from 'express';
import session from 'express-session';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

import {
  PORT,
  SESSION_SECRET,
} from './config.js';
import { initDb, ensureDemoMerchant } from './db.js';
import { requestBodyLogger } from './middleware/requestLogger.js';

import authRoutes from './routes/auth.js';
import customersRoutes from './routes/customers.js';
import cardsRoutes from './routes/cards.js';
import transactionsRoutes from './routes/transactions.js';
import paymentsRoutes from './routes/payments.js';
import statsRoutes from './routes/stats.js';
import settingsRoutes from './routes/settings.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const frontendRoot = path.join(__dirname, '../frontend');
const distDir = path.join(frontendRoot, 'dist');

async function main() {
  initDb();
  ensureDemoMerchant();

  const app = express();

  app.use(
    session({
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, maxAge: 86400000 },
    }),
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(requestBodyLogger);

  app.get('/api/health', (req, res) => {
    res.json({
      ok: true,
      service: 'shieldpay',
      env: process.env.NODE_ENV || 'development',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/customers', customersRoutes);
  app.use('/api/cards', cardsRoutes);
  app.use('/api/transactions', transactionsRoutes);
  app.use('/api/payments', paymentsRoutes);
  app.use('/api/stats', statsRoutes);
  app.use('/api/settings', settingsRoutes);
  app.use('/api/admin', adminRoutes);

  if (isProd) {
    if (!fs.existsSync(distDir)) {
      console.error(
        '[ShieldPay] Production build missing: run `npm run build` to create frontend/dist.',
      );
      process.exit(1);
    }
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'Not found' });
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      configFile: path.join(frontendRoot, 'vite.config.js'),
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.use((err, req, res, next) => {
    console.error(err);
    const status = err.status || 500;
    if (process.env.NODE_ENV === 'production') {
      return res.status(status).json({
        error: status >= 500 ? 'Internal server error' : err.message || 'Request failed',
      });
    }
    return res.status(status).json({
      error: err.message || 'Server error',
      stack: err.stack,
    });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ShieldPay listening at http://127.0.0.1:${PORT}`);
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
