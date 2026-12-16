import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { z } from 'zod';
import { config, isProd } from './config.js';
import { User, Vendor } from './models.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new HttpError(status, message); };
export const found = (doc, what = 'Item') => doc ?? fail(404, `${what} not found`);

export const objectId = z.string().refine(mongoose.isValidObjectId, 'Invalid id');
export const text = (max, min = 1) => z.string().trim().min(min, min === 1 ? 'Required' : `Use at least ${min} characters`).max(max);
export const rupees = z.number().int().min(0).max(100_000_000);

export const parse = (schema, data) => {
  const result = schema.safeParse(data ?? {});
  if (result.success) return result.data;
  const { path, message } = result.error.issues[0];
  // "delivery.contactName" reads as "Contact name" to the person filling the form.
  const field = path.findLast((k) => typeof k === 'string')?.replace(/([A-Z])/g, ' $1').toLowerCase();
  throw new HttpError(400, field ? `${field[0].toUpperCase()}${field.slice(1)}: ${message}` : message);
};

export const checkId = (req, _res, next, id) => next(mongoose.isValidObjectId(id) ? undefined : new HttpError(404, 'Not found'));

const pageSchema = z.object({ page: z.coerce.number().int().min(1).max(10_000).default(1) });
export async function paginate(req, query, count, size = 20) {
  const { page } = parse(pageSchema, { page: req.query.page });
  const [items, total] = await Promise.all([query.skip((page - 1) * size).limit(size), count]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / size)) };
}
export const search = (q) => new RegExp(String(q).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

const COOKIE = 'el_session';
const DAYS = 30;
const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' };
export function startSession(res, user) {
  const token = jwt.sign({ sub: user.id, v: user.tokenVersion }, config.jwtSecret, { expiresIn: `${DAYS}d`, algorithm: 'HS256' });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: DAYS * 864e5 });
}
export const endSession = (res) => res.clearCookie(COOKIE, cookieOptions);

export async function loadUser(req, _res, next) {
  const token = req.cookies[COOKIE];
  if (token) {
    let claims;
    try { claims = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }); } catch { /* expired or forged: signed out */ }
    const user = claims && await User.findById(claims.sub);
    if (user?.status === 'active' && user.tokenVersion === claims.v) req.user = user;
  }
  next();
}
export const requireUser = (req, _res, next) => next(req.user ? undefined : new HttpError(401, 'Sign in to continue'));
export const requireRole = (...roles) => [requireUser, (req, _res, next) =>
  next(roles.includes(req.user.role) ? undefined : new HttpError(403, 'Your account cannot do this'))];
export const requireVendor = [...requireRole('vendor'), async (req, _res, next) => {
  req.vendor = found(await Vendor.findOne({ user: req.user._id }), 'Vendor profile');
  next();
}];

// Browsers cannot add this header cross-site without a CORS preflight, which we never allow.
export const csrfGuard = (req, _res, next) =>
  next(['GET', 'HEAD', 'OPTIONS'].includes(req.method) || req.get('x-expolink') ? undefined : new HttpError(403, 'Missing request header'));
