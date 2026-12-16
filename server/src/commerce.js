// Stock, seats and payment state. MongoDB on a single VPS has no multi-document
// transactions, so every claim is one conditional update and failures are undone.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { config, onlineProvider } from './config.js';
import { fail } from './http.js';
import { Expo, Order, Payment, Product, Ticket } from './models.js';

export async function reserveStock(lines) {
  const taken = [];
  for (const { product, qty } of lines) {
    const ok = await Product.updateOne({ _id: product._id, active: true, listed: true, stock: { $gte: qty } }, { $inc: { stock: -qty } });
    if (!ok.modifiedCount) {
      await restock(taken);
      fail(409, `${product.name} no longer has ${qty} in stock`);
    }
    taken.push({ product: product._id, qty });
  }
}
const productId = (ref) => (ref?._id ?? ref);
export const restock = (items) =>
  Promise.all(items.map((i) => Product.updateOne({ _id: productId(i.product) }, { $inc: { stock: i.qty } })));

export async function reserveSeats(expoId, type, qty) {
  const ok = await Expo.updateOne(
    { _id: expoId, status: 'published', ticketTypes: { $elemMatch: { _id: type._id, sold: { $lte: type.quota - qty } } } },
    { $inc: { 'ticketTypes.$.sold': qty } });
  if (!ok.modifiedCount) fail(409, `Not enough ${type.name} tickets left`);
}
export const releaseSeats = (expoId, typeId, qty) =>
  Expo.updateOne({ _id: expoId, 'ticketTypes._id': typeId }, { $inc: { 'ticketTypes.$.sold': -qty } });

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const hmac = (secret, data) => createHmac('sha256', secret).update(data).digest('hex');

export async function createPayment({ user, kind, amount }) {
  const provider = onlineProvider() ?? fail(503, 'Online payment is not available right now');
  const payment = new Payment({ user, kind, amount, provider });
  if (provider === 'razorpay') {
    const { keyId, keySecret } = config.razorpay;
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}` },
      body: JSON.stringify({ amount: amount * 100, currency: 'INR', receipt: payment.id }),
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
    if (!res?.ok) {
      console.error('Razorpay order failed', res?.status);
      fail(502, 'The payment service did not respond. Try again.');
    }
    payment.providerOrderId = (await res.json()).id;
  } else {
    payment.providerOrderId = `test_${payment.id}`;
  }
  return payment.save();
}

export const paymentView = (p) => p && ({
  id: p.id, amount: p.amount, status: p.status, provider: p.provider, providerOrderId: p.providerOrderId,
  keyId: p.provider === 'razorpay' ? config.razorpay?.keyId : undefined,
  expiresAt: new Date(p.createdAt.getTime() + config.paymentHoldMinutes * 60_000),
});

export const validCheckoutSignature = (p, paymentId, signature) =>
  Boolean(config.razorpay) && safeEqual(signature, hmac(config.razorpay.keySecret, `${p.providerOrderId}|${paymentId}`));
export const validWebhook = (raw, signature) =>
  Boolean(config.razorpay?.webhookSecret) && safeEqual(signature, hmac(config.razorpay.webhookSecret, raw));

// Safe to call twice: the checkout callback and the webhook both report the same payment.
export async function settlePayment(id, providerPaymentId) {
  const paid = await Payment.findOneAndUpdate({ _id: id, status: 'pending' }, { status: 'paid', providerPaymentId }, { returnDocument: 'after' });
  if (!paid) {
    // Paid after the hold expired: the stock is gone, so the money must go back.
    const late = await Payment.findOneAndUpdate({ _id: id, status: 'expired' }, { status: 'refund_due', providerPaymentId }, { returnDocument: 'after' });
    return late ?? Payment.findById(id);
  }
  await Order.updateMany({ payment: id, status: 'awaiting_payment' },
    { status: 'placed', paymentStatus: 'paid', $push: { history: { status: 'placed', at: new Date() } } });
  await Ticket.updateMany({ payment: id, status: 'awaiting_payment' }, { status: 'valid', paymentStatus: 'paid' });
  return paid;
}

export async function releasePayment(id) {
  const payment = await Payment.findOneAndUpdate({ _id: id, status: 'pending' }, { status: 'expired' });
  if (!payment) return false;
  for (const order of await Order.find({ payment: id, status: 'awaiting_payment' })) {
    await cancelOrder(order, 'Payment was not completed');
  }
  for (const t of await Ticket.find({ payment: id, status: 'awaiting_payment' })) {
    const ok = await Ticket.updateOne({ _id: t._id, status: 'awaiting_payment' }, { status: 'cancelled' });
    if (ok.modifiedCount) await releaseSeats(t.expo, t.ticketType, 1);
  }
  return true;
}

export async function releaseExpired() {
  const cutoff = new Date(Date.now() - config.paymentHoldMinutes * 60_000);
  for (const p of await Payment.find({ status: 'pending', createdAt: { $lt: cutoff } })) await releasePayment(p._id);
}

export async function cancelOrder(order, reason) {
  const updated = await Order.findOneAndUpdate({ _id: order._id, status: order.status }, {
    status: 'cancelled', cancelReason: reason,
    ...(order.paymentStatus === 'paid' && { paymentStatus: 'refund_due' }),
    $push: { history: { status: 'cancelled', at: new Date() } },
  }, { returnDocument: 'after' });
  if (!updated) fail(409, 'This order just changed. Refresh and try again.');
  await restock(order.items);
  return updated;
}

export async function cancelExpo(expoId) {
  const pending = await Ticket.distinct('payment', { expo: expoId, status: 'awaiting_payment' });
  for (const id of pending) await releasePayment(id);
  await Ticket.updateMany({ expo: expoId, status: 'valid', paymentStatus: 'paid' }, { status: 'cancelled', paymentStatus: 'refund_due' });
  await Ticket.updateMany({ expo: expoId, status: 'valid' }, { status: 'cancelled' });
}
