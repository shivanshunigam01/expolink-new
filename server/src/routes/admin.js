import { Router } from 'express';
import { z } from 'zod';
import { cancelExpo, cancelOrder } from '../commerce.js';
import { checkId, fail, found, objectId, paginate, parse, requireRole, rupees, search, text } from '../http.js';
import {
  approveVendor, docFor, ensureKyc, kycView, KYC_KINDS, pushHistory, sendKycFile, vendorListKyc,
} from '../kyc.js';
import { Category, Expense, Expo, Message, Order, Payment, Product, Ticket, User, Vendor, getSettings, saveSettings } from '../models.js';
import { upload } from '../uploads.js';
import { startOfToday } from './catalog.js';
import { advanceOrder, checkImage } from './vendor.js';

const r = Router();
export default r;
r.param('id', checkId);
r.use(requireRole('admin'));
r.post('/uploads', ...upload);

const sum = async (Model, match, field) => (await Model.aggregate([{ $match: match }, { $group: { _id: null, n: { $sum: `$${field}` } } }]))[0]?.n ?? 0;
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date').transform((v) => new Date(`${v}T00:00:00+05:30`)).refine((d) => !isNaN(d), 'Choose a date');

r.get('/summary', async (_req, res) => {
  const since = new Date(startOfToday().getTime() - 13 * 864e5);
  const counted = { status: { $in: ['placed', 'accepted', 'dispatched', 'delivered'] } };
  const [users, vendors, pendingVendors, orders, openOrders, upcomingExpos, ticketsSold, sales, commission, ticketRevenue, costs, refundOrders, refundTickets, refundPayments, messages, daily, newOrders] = await Promise.all([
    User.countDocuments({ role: { $ne: 'admin' }, status: { $ne: 'deleted' } }), Vendor.countDocuments(),
    Vendor.countDocuments({ 'kyc.status': 'submitted' }),
    Order.countDocuments(counted), Order.countDocuments({ status: { $in: ['placed', 'accepted', 'dispatched'] } }),
    Expo.countDocuments({ status: 'published', endDate: { $gte: startOfToday() } }), Ticket.countDocuments({ status: { $in: ['valid', 'used'] } }),
    sum(Order, counted, 'total'), sum(Order, { status: 'delivered' }, 'commission'), sum(Ticket, { paymentStatus: 'paid' }, 'price'), sum(Expense, {}, 'amount'),
    Order.countDocuments({ paymentStatus: 'refund_due' }), Ticket.countDocuments({ paymentStatus: 'refund_due' }), Payment.countDocuments({ status: 'refund_due' }),
    Message.countDocuments({ handled: false }),
    Order.aggregate([{ $match: { ...counted, createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: '+05:30' } }, total: { $sum: '$total' } } }]),
    Order.countDocuments({ status: 'placed' }),
  ]);
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(since.getTime() + i * 864e5 + 330 * 60_000).toISOString().slice(0, 10);
    return { date, total: daily.find((d) => d._id === date)?.total ?? 0 };
  });
  res.json({
    users, vendors, pendingVendors, orders, openOrders, newOrders, upcomingExpos, ticketsSold, messages, refundsDue: refundOrders + refundTickets + refundPayments,
    // Commission counts delivered orders only. Net is what ExpoLink keeps.
    sales, commission, ticketRevenue, costs, net: commission + ticketRevenue - costs, days,
  });
});

r.get('/users', async (req, res) => {
  const filter = { status: { $ne: 'deleted' } };
  if (['exhibitor', 'vendor', 'visitor', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.q) { const m = search(req.query.q); filter.$or = [{ name: m }, { email: m }, { phone: m }, { company: m }]; }
  res.json(await paginate(req, User.find(filter).select('-tokenVersion').sort('-createdAt'), User.countDocuments(filter)));
});
r.post('/users/:id/status', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['active', 'blocked']) }), req.body);
  found(await User.findOneAndUpdate({ _id: req.params.id, role: { $ne: 'admin' }, status: { $ne: 'deleted' } }, { status, ...(status === 'blocked' && { $inc: { tokenVersion: 1 } }) }), 'User');
  res.json({ ok: true });
});

r.get('/vendors', async (req, res) => {
  const filter = {};
  if (['pending', 'approved', 'suspended'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.q) filter.businessName = search(req.query.q);
  if (req.query.kyc === 'submitted') filter['kyc.status'] = 'submitted';
  if (req.query.kyc === 'verified') filter['kyc.status'] = 'verified';
  if (req.query.kyc === 'rejected') filter['kyc.status'] = 'rejected';
  if (req.query.kyc === 'missing') {
    filter.status = 'approved';
    filter['kyc.status'] = { $ne: 'verified' };
  }
  const query = Vendor.find(filter).sort('-createdAt').populate('user', 'name email phone status');
  const page = await paginate(req, query, Vendor.countDocuments(filter));
  page.items = page.items.map((v) => {
    const doc = v.toObject();
    doc.kycSummary = vendorListKyc(v);
    return doc;
  });
  res.json(page);
});
r.get('/vendors/:id', async (req, res) => {
  const vendor = found(await Vendor.findById(req.params.id).populate('user', 'name email phone company status'), 'Vendor');
  res.json({
    vendor: {
      id: vendor.id,
      businessName: vendor.businessName,
      description: vendor.description,
      city: vendor.city,
      status: vendor.status,
      createdAt: vendor.createdAt,
      user: vendor.user,
      kyc: kycView(vendor, { includeHistory: true }),
      kycSummary: vendorListKyc(vendor),
    },
  });
});
r.param('kind', (_req, _res, next, kind) => next(KYC_KINDS.includes(kind) ? undefined : fail(404, 'Not found')));
r.get('/vendors/:id/kyc/:kind/file', async (req, res) => {
  const vendor = found(await Vendor.findById(req.params.id), 'Vendor');
  return sendKycFile(req, res, vendor, req.params.kind);
});
r.post('/vendors/:id/kyc/documents/:kind', async (req, res) => {
  const vendor = found(await Vendor.findById(req.params.id), 'Vendor');
  const { status, note } = parse(z.object({
    status: z.enum(['accepted', 'rejected']),
    note: z.string().trim().max(500).optional(),
  }).refine((d) => d.status !== 'rejected' || (d.note && d.note.length >= 3), { message: 'Say why this document was rejected', path: ['note'] }), req.body);
  const doc = docFor(vendor, req.params.kind);
  if (!doc) fail(404, 'Document not found');
  doc.status = status;
  doc.note = status === 'rejected' ? note : undefined;
  if (status === 'rejected') {
    ensureKyc(vendor).status = 'rejected';
    ensureKyc(vendor).note = note;
  }
  pushHistory(vendor, req.user, `document_${status}`, `${req.params.kind}: ${note ?? 'accepted'}`);
  vendor.markModified('kyc');
  await vendor.save();
  res.json({ kyc: kycView(vendor, { includeHistory: true }) });
});
r.post('/vendors/:id/kyc/verify', async (req, res) => {
  const vendor = found(await Vendor.findById(req.params.id).populate('user', 'status'), 'Vendor');
  if (vendor.user.status === 'deleted') fail(409, 'This vendor deleted their account');
  const k = ensureKyc(vendor);
  if (!KYC_KINDS.every((kind) => docFor(vendor, kind)?.status === 'accepted')) {
    fail(409, 'Accept every document before approving the vendor');
  }
  pushHistory(vendor, req.user, 'verified', 'Vendor approved after KYC');
  await approveVendor(vendor, req.user);
  res.json({ ok: true, kyc: kycView(vendor, { includeHistory: true }) });
});
r.post('/vendors/:id/kyc/reject', async (req, res) => {
  const vendor = found(await Vendor.findById(req.params.id), 'Vendor');
  const { note } = parse(z.object({ note: text(500, 3) }), req.body);
  const k = ensureKyc(vendor);
  k.status = 'rejected';
  k.note = note;
  k.reviewedAt = new Date();
  k.reviewedBy = req.user._id;
  vendor.status = 'pending';
  await Product.updateMany({ vendor: vendor._id }, { listed: false });
  pushHistory(vendor, req.user, 'rejected', note);
  vendor.markModified('kyc');
  await vendor.save();
  res.json({ ok: true, kyc: kycView(vendor, { includeHistory: true }) });
});
r.post('/vendors/:id/status', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['approved', 'suspended']) }), req.body);
  const vendor = found(await Vendor.findById(req.params.id).populate('user', 'status'), 'Vendor');
  if (status === 'approved') {
    if (ensureKyc(vendor).status !== 'verified') fail(409, 'Verify KYC first');
    if (vendor.user.status === 'deleted') fail(409, 'This vendor deleted their account');
  }
  vendor.status = status;
  await vendor.save();
  await Product.updateMany({ vendor: vendor._id }, { listed: status === 'approved' });
  res.json({ ok: true });
});

r.get('/orders', async (req, res) => {
  const filter = {};
  if (['awaiting_payment', 'placed', 'accepted', 'dispatched', 'delivered', 'cancelled'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.q) filter.number = search(req.query.q);
  res.json(await paginate(req, Order.find(filter).sort('-createdAt').populate('buyer', 'name email phone').populate('vendor', 'businessName'), Order.countDocuments(filter)));
});
r.post('/orders/:id/status', async (req, res) => {
  const { status } = parse(z.object({ status: z.enum(['accepted', 'dispatched', 'delivered', 'cancelled']) }), req.body);
  const order = found(await Order.findById(req.params.id), 'Order');
  if (status === 'cancelled' && ['placed', 'accepted', 'dispatched'].includes(order.status)) return res.json({ item: await cancelOrder(order, 'Cancelled by ExpoLink') });
  res.json({ item: await advanceOrder(order, status) });
});

const expoSchema = z.object({
  title: text(160), description: z.string().trim().max(4000).default(''), venue: text(160), city: text(80), startDate: day, endDate: day,
  image: z.string().max(500).optional(), status: z.enum(['draft', 'published', 'cancelled']),
  ticketTypes: z.array(z.object({ _id: objectId.optional(), name: text(60), price: rupees, quota: z.number().int().min(0).max(1_000_000) })).max(10),
}).refine((d) => d.endDate >= d.startDate, { path: ['endDate'], message: 'Must be on or after the start date' });
r.get('/expos', async (req, res) => res.json(await paginate(req, Expo.find().sort('-startDate _id'), Expo.countDocuments())));
r.post('/expos', async (req, res) => {
  const data = parse(expoSchema, req.body);
  checkImage(data.image);
  res.status(201).json({ item: await Expo.create({ ...data, ticketTypes: data.ticketTypes.map(({ _id, ...t }) => t) }) });
});
r.put('/expos/:id', async (req, res) => {
  const { ticketTypes, ...data } = parse(expoSchema, req.body);
  const expo = found(await Expo.findById(req.params.id), 'Expo');
  if (expo.status === 'cancelled') fail(409, 'A cancelled expo cannot be changed');
  checkImage(data.image, expo.image);
  const kept = new Set(ticketTypes.map((t) => t._id));
  for (const t of expo.ticketTypes) if (!kept.has(t.id) && t.sold) fail(409, `${t.name} tickets are already sold, so that type cannot be removed`);
  const next = ticketTypes.map((t) => {
    const old = t._id && expo.ticketTypes.id(t._id);
    if (old && t.quota < old.sold) fail(409, `${old.sold} ${old.name} tickets are sold, so the quantity cannot go below that`);
    return { ...(old && { _id: old._id }), name: t.name, price: t.price, quota: t.quota, sold: old ? old.sold : 0 };
  });
  // Match on the sold counts just read, so a sale in between is never overwritten.
  const unchanged = expo.ticketTypes.map((t) => ({ ticketTypes: { $elemMatch: { _id: t._id, sold: t.sold } } }));
  const item = await Expo.findOneAndUpdate({ _id: expo._id, ...(unchanged.length && { $and: unchanged }) }, { ...data, ticketTypes: next }, { returnDocument: 'after' });
  if (!item) fail(409, 'A ticket was just sold. Save again.');
  if (data.status === 'cancelled') await cancelExpo(expo._id);
  res.json({ item });
});

r.get('/tickets', async (req, res) => {
  const filter = { status: { $in: ['valid', 'used', 'cancelled'] } };
  if (/^[a-f0-9]{24}$/.test(req.query.expo ?? '')) filter.expo = req.query.expo;
  if (req.query.q) filter.attendeeName = search(req.query.q);
  res.json(await paginate(req, Ticket.find(filter).select('-code').sort('-createdAt').populate('expo', 'title').populate('user', 'name email'), Ticket.countDocuments(filter)));
});
// The gate: one QR admits one person, once, at the right expo.
r.post('/tickets/scan', async (req, res) => {
  const d = parse(z.object({ code: z.string().trim().toUpperCase().min(1, 'Enter a code').max(60), expo: objectId }), req.body);
  const ticket = await Ticket.findOne({ code: d.code }).populate('expo', 'title startDate endDate status');
  const view = ticket && { attendeeName: ticket.attendeeName, typeName: ticket.typeName, expo: ticket.expo.title };
  const deny = (reason) => res.json({ admitted: false, reason, ticket: view });
  if (!ticket) return deny('This code is not an ExpoLink ticket');
  if (ticket.expo.id !== d.expo) return deny(`This ticket is for ${ticket.expo.title}`);
  if (ticket.status === 'cancelled' || ticket.expo.status === 'cancelled') return deny('This ticket was cancelled');
  if (ticket.status === 'awaiting_payment') return deny('This ticket is not paid for');
  if (Date.now() < ticket.expo.startDate.getTime()) return deny('This expo has not started yet');
  if (Date.now() >= ticket.expo.endDate.getTime() + 864e5) return deny('This expo has ended');
  const used = await Ticket.findOneAndUpdate({ _id: ticket._id, status: 'valid' }, { status: 'used', checkedInAt: new Date() });
  if (!used) {
    const at = (await Ticket.findById(ticket._id)).checkedInAt?.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
    return deny(`Already used on ${at}`);
  }
  res.json({ admitted: true, ticket: view });
});

// Refunds are made in the Razorpay dashboard, then recorded here.
r.get('/refunds', async (_req, res) => {
  const [orders, tickets, payments] = await Promise.all([
    Order.find({ paymentStatus: 'refund_due' }).populate('buyer', 'name email').populate('payment', 'providerPaymentId').limit(200),
    Ticket.find({ paymentStatus: 'refund_due' }).populate('user', 'name email').populate('payment', 'providerPaymentId').limit(200),
    Payment.find({ status: 'refund_due' }).populate('user', 'name email').limit(200),
  ]);
  res.json({ items: [
    ...orders.map((o) => ({ id: o.id, kind: 'order', label: `Order ${o.number}`, amount: o.total, person: o.buyer, reference: o.payment?.providerPaymentId })),
    ...tickets.map((t) => ({ id: t.id, kind: 'ticket', label: `${t.typeName} ticket for ${t.attendeeName}`, amount: t.price, person: t.user, reference: t.payment?.providerPaymentId })),
    ...payments.map((p) => ({ id: p.id, kind: 'payment', label: 'Payment received after expiry', amount: p.amount, person: p.user, reference: p.providerPaymentId })),
  ] });
});
r.post('/refunds/:id', async (req, res) => {
  const { kind } = parse(z.object({ kind: z.enum(['order', 'ticket', 'payment']) }), req.body);
  const [Model, field] = { order: [Order, 'paymentStatus'], ticket: [Ticket, 'paymentStatus'], payment: [Payment, 'status'] }[kind];
  found(await Model.findOneAndUpdate({ _id: req.params.id, [field]: 'refund_due' }, { [field]: 'refunded' }), 'Refund');
  res.json({ ok: true });
});

r.get('/expenses', async (req, res) => res.json(await paginate(req, Expense.find().sort('-date _id'), Expense.countDocuments())));
r.post('/expenses', async (req, res) => res.status(201).json({ item: await Expense.create(parse(z.object({ title: text(160), amount: rupees.min(1, 'Enter an amount'), date: day }), req.body)) }));
r.delete('/expenses/:id', async (req, res) => { found(await Expense.findByIdAndDelete(req.params.id), 'Cost'); res.json({ ok: true }); });

r.get('/messages', async (req, res) => res.json(await paginate(req, Message.find().sort('handled -createdAt'), Message.countDocuments())));
r.post('/messages/:id/handled', async (req, res) => { found(await Message.findByIdAndUpdate(req.params.id, { handled: true }), 'Message'); res.json({ ok: true }); });

r.get('/settings', async (_req, res) => res.json({ settings: await getSettings(), categories: await Category.find().sort('order name') }));
r.put('/settings', async (req, res) => res.json({ settings: await saveSettings(parse(z.object({ commissionPercent: z.number().min(0).max(100) }), req.body)) }));
r.post('/categories', async (req, res) => {
  const { name } = parse(z.object({ name: text(60) }), req.body);
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fail(400, 'Use letters or numbers in the name');
  res.status(201).json({ item: await Category.create({ name, slug, order: await Category.countDocuments() }) });
});
r.patch('/categories/:id', async (req, res) =>
  res.json({ item: found(await Category.findByIdAndUpdate(req.params.id, parse(z.object({ name: text(60).optional(), active: z.boolean().optional() }), req.body), { returnDocument: 'after' }), 'Category') }));
