import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { csrfGuard, HttpError, loadUser } from './http.js';
import { webhook } from './routes/payments.js';
import auth from './routes/auth.js';
import catalog from './routes/catalog.js';
import shop from './routes/shop.js';
import payments from './routes/payments.js';
import vendor from './routes/vendor.js';
import admin from './routes/admin.js';

export const app = express();
app.set('trust proxy', 1); // one proxy in front: nginx in production, Next.js in development
app.use(helmet());
app.post('/api/payments/webhook', express.raw({ type: '*/*', limit: '200kb' }), webhook);
app.use(express.json({ limit: '200kb' }), cookieParser());
app.get('/api/health', (_req, res) => {
  const ok = mongoose.connection.readyState === 1;
  res.status(ok ? 200 : 503).json({ ok });
});
app.use('/api', csrfGuard, loadUser, (_req, res, next) => { res.set('cache-control', 'no-store'); next(); });
app.use('/api/auth', auth);
app.use('/api', catalog, shop);
app.use('/api/payments', payments);
app.use('/api/vendor', vendor);
app.use('/api/admin', admin);
app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Not found')));

app.use((err, _req, res, _next) => {
  if (err.code === 11000) err = new HttpError(409, 'That already exists');
  const status = err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong on our side. Try again.' : err.message });
});
