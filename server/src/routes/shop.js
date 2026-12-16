import { Router } from 'express';
import { z } from 'zod';
import { cancelOrder, createPayment, paymentView, releaseSeats, reserveSeats, reserveStock, restock } from '../commerce.js';
import { checkId, fail, found, objectId, paginate, parse, requireRole, requireUser, text } from '../http.js';
import { Expo, Order, Payment, Product, Ticket, getSettings } from '../models.js';
import { startOfToday } from './catalog.js';

const r = Router();
export default r;
r.param('id', checkId);

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a date').transform((v) => new Date(`${v}T00:00:00+05:30`)).refine((d) => !isNaN(d), 'Choose a date');

// One checkout becomes one order per vendor, so each vendor fulfils separately.
r.post('/orders', requireRole('exhibitor', 'visitor'), async (req, res) => {
  const data = parse(z.object({
    items: z.array(z.object({ product: objectId, qty: z.number().int().min(1).max(100_000) })).min(1, 'Your cart is empty').max(50),
    delivery: z.object({
      expo: objectId.optional(), expoName: text(160), hall: z.string().trim().max(60).default(''), stall: text(60),
      date: day.refine((d) => d >= startOfToday(), 'Choose today or later'),
      contactName: text(80), phone: z.string().trim().regex(/^\+?[0-9 ]{10,15}$/, 'Enter a valid phone number'), notes: z.string().trim().max(500).default(''),
    }),
    paymentMethod: z.enum(['cod', 'online']),
  }), req.body);

  const qtyOf = new Map();
  for (const i of data.items) qtyOf.set(i.product, (qtyOf.get(i.product) ?? 0) + i.qty);
  const products = await Product.find({ _id: { $in: [...qtyOf.keys()] }, active: true, listed: true });
  if (products.length !== qtyOf.size) fail(409, 'Something in your cart is no longer available. Review your cart.');
  const lines = products.map((product) => ({ product, qty: qtyOf.get(product.id) }));
  for (const { product, qty } of lines) if (qty < product.minQty) fail(400, `${product.name} has a minimum order of ${product.minQty}`);

  const { commissionPercent } = await getSettings();
  await reserveStock(lines);
  const saved = [];
  let payment;
  try {
    const total = lines.reduce((n, l) => n + l.product.price * l.qty, 0);
    if (data.paymentMethod === 'online') payment = await createPayment({ user: req.user._id, kind: 'order', amount: total });
    const status = payment ? 'awaiting_payment' : 'placed';
    for (const [vendor, group] of Map.groupBy(lines, (l) => String(l.product.vendor))) {
      const sum = group.reduce((n, l) => n + l.product.price * l.qty, 0);
      saved.push(await Order.create({
        buyer: req.user._id, vendor, total: sum, commissionPercent, commission: Math.round(sum * commissionPercent / 100),
        items: group.map(({ product: p, qty }) => ({ product: p._id, name: p.name, unit: p.unit, category: p.category, image: p.images[0], price: p.price, qty })),
        delivery: data.delivery, paymentMethod: data.paymentMethod, payment: payment?._id, status, history: [{ status }],
      }));
    }
  } catch (e) {
    await Order.deleteMany({ _id: { $in: saved.map((o) => o._id) } });
    if (payment) await Payment.deleteOne({ _id: payment._id });
    await restock(lines.map((l) => ({ product: l.product._id, qty: l.qty })));
    throw e;
  }
  res.status(201).json({ orders: saved.map((o) => o.id), payment: paymentView(payment) });
});

const buyerView = '-commission -commissionPercent';
r.get('/orders', requireUser, async (req, res) => {
  const filter = { buyer: req.user._id };
  res.json(await paginate(req, Order.find(filter).sort('-createdAt').populate('vendor', 'businessName').select(buyerView), Order.countDocuments(filter)));
});
r.get('/orders/:id', requireUser, async (req, res) => {
  const item = found(await Order.findOne({ _id: req.params.id, buyer: req.user._id }).populate('vendor', 'businessName city').select(buyerView), 'Order');
  res.json({ item, payment: item.status === 'awaiting_payment' ? paymentView(await Payment.findById(item.payment)) : undefined });
});
r.post('/orders/:id/cancel', requireUser, async (req, res) => {
  const order = found(await Order.findOne({ _id: req.params.id, buyer: req.user._id }), 'Order');
  if (order.status !== 'placed') fail(409, 'This order can no longer be cancelled here');
  await cancelOrder(order, 'Cancelled by buyer');
  res.json({ ok: true });
});

r.post('/tickets', requireUser, async (req, res) => {
  const data = parse(z.object({ expo: objectId, ticketType: objectId, attendees: z.array(text(80)).min(1).max(10) }), req.body);
  const expo = found(await Expo.findOne({ _id: data.expo, status: 'published' }), 'Expo');
  if (expo.endDate < startOfToday()) fail(409, 'This expo has ended');
  const type = found(expo.ticketTypes.id(data.ticketType), 'Ticket type');
  const qty = data.attendees.length;
  await reserveSeats(expo._id, type, qty);
  let payment, tickets;
  try {
    if (type.price > 0) payment = await createPayment({ user: req.user._id, kind: 'ticket', amount: type.price * qty });
    tickets = await Ticket.insertMany(data.attendees.map((attendeeName) => ({
      user: req.user._id, expo: expo._id, ticketType: type._id, typeName: type.name, price: type.price, attendeeName, payment: payment?._id,
      status: payment ? 'awaiting_payment' : 'valid', paymentStatus: payment ? 'unpaid' : 'free',
    })));
  } catch (e) {
    if (payment) { await Ticket.deleteMany({ payment: payment._id }); await Payment.deleteOne({ _id: payment._id }); }
    await releaseSeats(expo._id, type._id, qty);
    throw e;
  }
  res.status(201).json({ tickets: tickets.map((t) => t.id), payment: paymentView(payment) });
});

const expoFields = 'title venue city startDate endDate status';
// An unpaid ticket never reveals the code that goes in its QR.
const ticketView = (t) => { const o = t.toObject(); if (!['valid', 'used'].includes(t.status)) delete o.code; return o; };
r.get('/tickets', requireUser, async (req, res) => {
  const filter = { user: req.user._id };
  const page = await paginate(req, Ticket.find(filter).sort('-createdAt').populate('expo', expoFields), Ticket.countDocuments(filter));
  res.json({ ...page, items: page.items.map(ticketView) });
});
r.get('/tickets/:id', requireUser, async (req, res) => {
  const t = found(await Ticket.findOne({ _id: req.params.id, user: req.user._id }).populate('expo', expoFields), 'Ticket');
  res.json({ item: ticketView(t), payment: t.status === 'awaiting_payment' ? paymentView(await Payment.findById(t.payment)) : undefined });
});
