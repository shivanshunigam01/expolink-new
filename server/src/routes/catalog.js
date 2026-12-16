import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { config, onlineProvider } from '../config.js';
import { checkId, found, paginate, parse, search, text } from '../http.js';
import { Category, Expo, Message, Product, Vendor } from '../models.js';

const r = Router();
export default r;
r.param('id', checkId);

const live = { active: true, listed: true };
const vendorFields = 'businessName city logo description';
export const startOfToday = () => {
  // Midnight in India, where the expos run.
  const ist = new Date(Date.now() + 330 * 60_000);
  return new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - 330 * 60_000);
};

r.get('/config', (_req, res) => res.json({ onlinePayment: onlineProvider(), uploads: Boolean(config.cloudinary) }));
r.get('/categories', async (_req, res) => res.json({ items: await Category.find({ active: true }).sort('order name') }));

r.get('/products', async (req, res) => {
  const q = parse(z.object({
    q: z.string().trim().max(80).optional(), category: z.string().max(60).optional(), vendor: z.string().regex(/^[a-f0-9]{24}$/).optional(),
    min: z.coerce.number().min(0).optional(), max: z.coerce.number().min(0).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).default('newest'),
  }), req.query);
  const filter = { ...live };
  if (q.category) filter.category = q.category;
  if (q.vendor) filter.vendor = q.vendor;
  if (q.min !== undefined || q.max !== undefined) {
    filter.price = { ...(q.min !== undefined && { $gte: q.min }), ...(q.max !== undefined && { $lte: q.max }) };
  }
  if (q.q) {
    const match = search(q.q);
    const [vendors, categories] = await Promise.all([Vendor.distinct('_id', { businessName: match }), Category.distinct('slug', { name: match })]);
    filter.$or = [{ name: match }, { description: match }, { vendor: { $in: vendors } }, { category: { $in: categories } }];
  }
  const sort = { newest: '-createdAt _id', price_asc: 'price _id', price_desc: '-price _id' }[q.sort];
  res.json(await paginate(req, Product.find(filter).sort(sort).populate('vendor', vendorFields), Product.countDocuments(filter), 24));
});
r.get('/products/:id', async (req, res) =>
  res.json({ item: found(await Product.findOne({ _id: req.params.id, ...live }).populate('vendor', vendorFields), 'Product') }));
r.get('/vendors/:id', async (req, res) =>
  res.json({ item: found(await Vendor.findOne({ _id: req.params.id, status: 'approved' }).select(vendorFields), 'Vendor') }));

r.get('/expos', async (req, res) => {
  const filter = { status: 'published', endDate: { $gte: startOfToday() } };
  if (req.query.q) { const m = search(req.query.q); filter.$or = [{ title: m }, { city: m }, { venue: m }]; }
  res.json(await paginate(req, Expo.find(filter).sort('startDate'), Expo.countDocuments(filter)));
});
r.get('/expos/:id', async (req, res) =>
  res.json({ item: found(await Expo.findOne({ _id: req.params.id, status: { $ne: 'draft' } }), 'Expo') }));

r.post('/contact', rateLimit({ windowMs: 60 * 60_000, limit: 10, message: { error: 'Too many messages. Try again in an hour.' } }), async (req, res) => {
  await Message.create(parse(z.object({
    name: text(80), email: z.email('Enter a valid email').max(160), phone: z.string().trim().max(20).optional(), message: text(2000),
  }), req.body));
  res.status(201).json({ ok: true });
});
