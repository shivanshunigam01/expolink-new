import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { cancelOrder } from '../commerce.js';
import { isProd } from '../config.js';
import { checkId, fail, found, paginate, parse, requireVendor, rupees, text } from '../http.js';
import {
  allKindsPresent, canEditKyc, ensureKyc, kycUpload, kycView, KYC_KINDS, pushHistory,
  replaceDocument, sendKycFile, validateFields,
} from '../kyc.js';
import { Category, Order, Product } from '../models.js';
import { isOwnImage, upload } from '../uploads.js';

const r = Router();
export default r;
r.param('id', checkId);
const kycLimit = rateLimit({ windowMs: 15 * 60_000, limit: isProd ? 40 : 500, message: { error: 'Too many uploads. Wait a few minutes and try again.' } });
r.use(requireVendor);

export const checkImage = (next, old) => { if (next && next !== old && !isOwnImage(next)) fail(400, 'Upload the image first'); };
r.post('/uploads', ...upload);

r.get('/summary', async (req, res) => {
  const vendor = req.vendor._id;
  const [byStatus, products, lowStock] = await Promise.all([
    Order.aggregate([{ $match: { vendor } }, { $group: { _id: '$status', count: { $sum: 1 }, total: { $sum: '$total' }, commission: { $sum: '$commission' } } }]),
    Product.countDocuments({ vendor, active: true }),
    Product.find({ vendor, active: true, stock: { $lte: 5 } }).select('name stock').limit(5),
  ]);
  const of = (s) => byStatus.find((x) => x._id === s) ?? { count: 0, total: 0, commission: 0 };
  const kyc = ensureKyc(req.vendor);
  res.json({
    vendor: req.vendor, products, lowStock, newOrders: of('placed').count, inProgress: of('accepted').count + of('dispatched').count,
    delivered: of('delivered').count, earned: of('delivered').total - of('delivered').commission,
    kycStatus: kyc.status, verifyBadge: kyc.status !== 'verified',
  });
});

r.get('/kyc', (req, res) => res.json({ kyc: kycView(req.vendor) }));
r.param('kind', (_req, _res, next, kind) => next(KYC_KINDS.includes(kind) ? undefined : fail(404, 'Not found')));
r.post('/kyc/documents/:kind', kycLimit, kycUpload, async (req, res) => {
  const kind = req.params.kind;
  if (!canEditKyc(req.vendor, kind)) fail(409, 'These documents are locked while we review them');
  if (!req.file?.buffer) fail(400, 'Choose a file to upload');
  const fields = validateFields(kind, req.body);
  await replaceDocument(req.vendor, kind, fields, req.file.buffer);
  await req.vendor.save();
  res.status(201).json({ kyc: kycView(req.vendor) });
});
r.post('/kyc/submit', kycLimit, async (req, res) => {
  const k = ensureKyc(req.vendor);
  if (!['not_submitted', 'rejected'].includes(k.status) && !k.documents.some((d) => d.status === 'rejected')) {
    fail(409, 'Your documents are already with ExpoLink for review');
  }
  if (!allKindsPresent(req.vendor)) fail(400, 'Upload all four documents before submitting');
  k.status = 'submitted';
  k.submittedAt = new Date();
  k.note = undefined;
  for (const doc of k.documents) { doc.status = 'pending'; doc.note = undefined; }
  pushHistory(req.vendor, req.user, 'submitted', 'Vendor submitted KYC');
  req.vendor.markModified('kyc');
  await req.vendor.save();
  res.json({ kyc: kycView(req.vendor) });
});
r.get('/kyc/documents/:kind/file', async (req, res) => sendKycFile(req, res, req.vendor, req.params.kind));
r.put('/profile', async (req, res) => {
  const data = parse(z.object({ businessName: text(120), description: z.string().trim().max(1000), city: text(80), logo: z.string().max(500).optional() }), req.body);
  checkImage(data.logo, req.vendor.logo);
  Object.assign(req.vendor, data);
  await req.vendor.save();
  res.json({ vendor: req.vendor });
});

const productSchema = z.object({
  name: text(120), description: z.string().trim().max(2000).default(''), category: z.string().max(60), price: rupees.min(1, 'Enter a price'),
  unit: text(30), minQty: z.number().int().min(1).max(100_000).default(1), stock: z.number().int().min(0).max(10_000_000),
  images: z.array(z.string().max(500)).max(5).default([]), active: z.boolean().default(true),
});
async function productData(req, existing = []) {
  const data = parse(productSchema, req.body);
  if (!await Category.exists({ slug: data.category, active: true })) fail(400, 'Choose a category');
  for (const url of data.images) if (!existing.includes(url)) checkImage(url);
  return data;
}
r.get('/products', async (req, res) => {
  const filter = { vendor: req.vendor._id };
  res.json(await paginate(req, Product.find(filter).sort('-createdAt'), Product.countDocuments(filter)));
});
r.post('/products', async (req, res) =>
  res.status(201).json({ item: await Product.create({ ...await productData(req), vendor: req.vendor._id, listed: req.vendor.status === 'approved' }) }));
r.put('/products/:id', async (req, res) => {
  const product = found(await Product.findOne({ _id: req.params.id, vendor: req.vendor._id }), 'Product');
  Object.assign(product, await productData(req, product.images));
  res.json({ item: await product.save() });
});
// Past orders keep their own copy of the product, so deleting is safe.
r.delete('/products/:id', async (req, res) => {
  found(await Product.findOneAndDelete({ _id: req.params.id, vendor: req.vendor._id }), 'Product');
  res.json({ ok: true });
});

r.get('/orders', async (req, res) => {
  // Vendors see an order only once it is really placed, never an unpaid checkout.
  const filter = { vendor: req.vendor._id, 'history.status': 'placed' };
  if (['placed', 'accepted', 'dispatched', 'delivered', 'cancelled'].includes(req.query.status)) filter.status = req.query.status;
  res.json(await paginate(req, Order.find(filter).sort('-createdAt').populate('buyer', 'name company'), Order.countDocuments(filter)));
});
const nextStatus = { placed: 'accepted', accepted: 'dispatched', dispatched: 'delivered' };
export async function advanceOrder(order, status) {
  if (status === 'cancelled') {
    if (!['placed', 'accepted'].includes(order.status)) fail(409, 'This order can no longer be cancelled');
    return cancelOrder(order, 'Cancelled by vendor');
  }
  if (order.status === 'awaiting_payment') fail(409, 'Waiting for payment before you can progress this order.');
  if (['delivered', 'cancelled'].includes(order.status)) fail(409, 'This order is already finished.');
  const expected = nextStatus[order.status];
  if (!expected) fail(409, 'This order cannot be updated.');
  if (expected !== status) fail(409, `Move this order to "${expected}" next.`);
  const updated = await Order.findOneAndUpdate({ _id: order._id, status: order.status }, {
    status, ...(status === 'delivered' && order.paymentMethod === 'cod' && { paymentStatus: 'paid' }), $push: { history: { status, at: new Date() } },
  }, { returnDocument: 'after' });
  if (!updated) fail(409, 'This order just changed. Refresh and try again.');
  return updated;
}
r.post('/orders/:id/status', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['accepted', 'dispatched', 'delivered', 'cancelled']) }), req.body);
  const order = found(await Order.findOne({ _id: req.params.id, vendor: req.vendor._id }), 'Order');
  if (req.vendor.status === 'suspended' && status === 'accepted') fail(403, 'Your shop is suspended');
  res.json({ item: await advanceOrder(order, status) });
});
