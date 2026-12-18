import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { endSession, fail, parse, requireUser, startSession, text } from '../http.js';
import { deleteVendorKyc } from '../kyc.js';
import { Order, Product, User, Vendor } from '../models.js';
import { isProd } from '../config.js';

const r = Router();
export default r;

const limit = rateLimit({ windowMs: 15 * 60_000, limit: isProd ? 20 : 500, message: { error: 'Too many attempts. Wait 15 minutes and try again.' } });
const phone = z.string().trim().regex(/^\+?[0-9 ]{10,15}$/, 'Enter a valid phone number');
// bcrypt ignores everything past 72 bytes, so longer passwords are refused.
const password = z.string().min(8, 'Use at least 8 characters').refine((v) => Buffer.byteLength(v) <= 72, 'Use a shorter password');
const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email'));
const dummyHash = bcrypt.hashSync('no-such-user', 12);

export const userView = (u) => u && ({ id: u.id, name: u.name, email: u.email, phone: u.phone, company: u.company, role: u.role, status: u.status });

r.post('/register', limit, async (req, res) => {
  const data = parse(z.object({
    name: text(80), email, phone, password, company: text(120).optional(),
    role: z.enum(['exhibitor', 'vendor', 'visitor']),
  }).refine((d) => d.role !== 'vendor' || d.company, { path: ['company'], message: 'Enter your business name' }), req.body);
  if (await User.exists({ email: data.email })) fail(409, 'An account with this email already exists. Sign in instead.');
  const { password: plain, ...rest } = data;
  const user = await User.create({ ...rest, passwordHash: await bcrypt.hash(plain, 12) });
  if (user.role === 'vendor') {
    try { await Vendor.create({ user: user._id, businessName: data.company }); }
    catch (e) { await User.deleteOne({ _id: user._id }); throw e; }
  }
  startSession(res, user);
  res.status(201).json({ user: userView(user) });
});

r.post('/login', limit, async (req, res) => {
  const data = parse(z.object({ email, password: z.string().min(1, 'Enter your password').max(200) }), req.body);
  const user = await User.findOne({ email: data.email }).select('+passwordHash');
  const ok = await bcrypt.compare(data.password, user?.passwordHash ?? dummyHash);
  if (!user || !ok) fail(401, 'Email or password is incorrect');
  if (user.status !== 'active') fail(403, 'This account is blocked. Contact ExpoLink support.');
  startSession(res, user);
  res.json({ user: userView(user) });
});

r.post('/logout', (_req, res) => { endSession(res); res.json({ ok: true }); });
r.get('/me', (req, res) => res.json({ user: userView(req.user) ?? null }));

r.patch('/me', requireUser, async (req, res) => {
  Object.assign(req.user, parse(z.object({ name: text(80), phone, company: z.string().trim().max(120).optional() }), req.body));
  await req.user.save();
  res.json({ user: userView(req.user) });
});

const confirmPassword = async (req, plain) => {
  const { passwordHash } = await User.findById(req.user._id).select('+passwordHash');
  if (!await bcrypt.compare(plain, passwordHash)) fail(400, 'Your current password is incorrect');
};

r.post('/password', requireUser, limit, async (req, res) => {
  const data = parse(z.object({ current: z.string().max(200), next: password }), req.body);
  await confirmPassword(req, data.current);
  req.user.passwordHash = await bcrypt.hash(data.next, 12);
  req.user.tokenVersion += 1;
  await req.user.save();
  startSession(res, req.user);
  res.json({ ok: true });
});

// Apple requires apps with sign-up to offer account deletion in the app.
r.post('/delete-account', requireUser, limit, async (req, res) => {
  const { password: plain } = parse(z.object({ password: z.string().max(200) }), req.body);
  if (req.user.role === 'admin') fail(403, 'Admin accounts cannot be deleted here');
  await confirmPassword(req, plain);
  const vendor = await Vendor.findOne({ user: req.user._id });
  const open = { status: { $in: ['awaiting_payment', 'placed', 'accepted', 'dispatched'] } };
  if (await Order.exists({ ...open, $or: [{ buyer: req.user._id }, ...(vendor ? [{ vendor: vendor._id }] : [])] })) {
    fail(409, 'Finish or cancel your open orders first');
  }
  if (vendor) {
    await deleteVendorKyc(vendor);
    await Vendor.updateOne({ _id: vendor._id }, { status: 'suspended' });
    await Product.updateMany({ vendor: vendor._id }, { active: false, listed: false });
  }
  // Order records must survive, so the person is erased but the record stays.
  Object.assign(req.user, { name: 'Deleted user', email: `deleted-${req.user.id}@invalid.example`, phone: undefined, company: undefined, status: 'deleted' });
  req.user.tokenVersion += 1;
  await req.user.save();
  endSession(res);
  res.json({ ok: true });
});
