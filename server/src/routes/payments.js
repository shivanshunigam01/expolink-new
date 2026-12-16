import { Router } from 'express';
import { z } from 'zod';
import { paymentView, releasePayment, settlePayment, validCheckoutSignature, validWebhook } from '../commerce.js';
import { checkId, fail, found, parse, requireUser } from '../http.js';
import { Payment } from '../models.js';
import { isProd } from '../config.js';

const r = Router();
export default r;
r.param('id', checkId);
r.use(requireUser);
const own = async (req) => found(await Payment.findOne({ _id: req.params.id, user: req.user._id }), 'Payment');
const result = (res, payment) => {
  if (payment.status === 'refund_due') fail(409, 'This payment arrived after the booking expired. It will be refunded.');
  if (payment.status !== 'paid') fail(409, 'This payment has expired. Start again.');
  res.json({ payment: paymentView(payment) });
};

r.post('/:id/verify', async (req, res) => {
  const d = parse(z.object({ razorpay_payment_id: z.string().max(100), razorpay_signature: z.string().max(200) }), req.body);
  const payment = await own(req);
  if (payment.provider !== 'razorpay' || !validCheckoutSignature(payment, d.razorpay_payment_id, d.razorpay_signature)) fail(400, 'Payment could not be verified');
  result(res, await settlePayment(payment._id, d.razorpay_payment_id));
});
r.post('/:id/test-pay', async (req, res) => {
  const payment = await own(req);
  if (isProd || payment.provider !== 'test') fail(404, 'Not found');
  result(res, await settlePayment(payment._id, `test_pay_${payment.id}`));
});
r.post('/:id/cancel', async (req, res) => {
  const payment = await own(req);
  if (!await releasePayment(payment._id)) fail(409, 'This payment is already finished');
  res.json({ ok: true });
});

export async function webhook(req, res) {
  if (!Buffer.isBuffer(req.body) || !validWebhook(req.body, req.get('x-razorpay-signature') ?? '')) return res.status(400).json({ error: 'Bad signature' });
  const event = JSON.parse(req.body);
  if (event.event === 'payment.captured' || event.event === 'order.paid') {
    const entity = event.payload?.payment?.entity;
    const payment = entity && await Payment.findOne({ provider: 'razorpay', providerOrderId: entity.order_id });
    if (payment) await settlePayment(payment._id, entity.id);
  }
  res.json({ ok: true });
}
