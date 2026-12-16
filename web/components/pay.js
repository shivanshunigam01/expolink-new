'use client';
import { api, useAction, useGet } from '@/lib/api';
import { dateTime, rupees } from '@/lib/format';
import { Confirm, ErrorNote, Submit } from './ui';

const loadRazorpay = () => new Promise((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement('script');
  s.src = 'https://checkout.razorpay.com/v1/checkout.js';
  s.onload = resolve;
  s.onerror = () => { s.remove(); reject(new Error('The payment window could not load. Check your connection and try again.')); };
  document.head.append(s);
});
async function payOnline(payment, user) {
  if (payment.provider === 'test') return api('POST', `/payments/${payment.id}/test-pay`, {});
  await loadRazorpay();
  return new Promise((resolve, reject) => {
    const box = new window.Razorpay({
      key: payment.keyId, order_id: payment.providerOrderId, amount: payment.amount * 100, currency: 'INR', name: 'ExpoLink',
      prefill: { name: user?.name, email: user?.email, contact: user?.phone }, theme: { color: '#2162ee' },
      modal: { ondismiss: () => reject(new Error('Payment was not completed. You can try again.')) },
      handler: ({ razorpay_payment_id, razorpay_signature }) => api('POST', `/payments/${payment.id}/verify`, { razorpay_payment_id, razorpay_signature }).then(resolve, reject),
    });
    box.open();
  });
}
export function PayPanel({ payment, what, onChange, onPaid }) {
  const { data } = useGet('/auth/me');
  const pay = useAction(async () => { let paid = false; try { await payOnline(payment, data?.user); paid = true; } finally { await onChange(); } if (paid) onPaid?.(); });
  const test = payment.provider === 'test';
  return <section className="mb-6 rounded-2xl bg-gradient-to-br from-hall to-[#f1eafe] p-5"><h2 className="text-xl">Pay {rupees(payment.amount)} to confirm {what}</h2><p className="mb-4 mt-2">We are holding this for you until {dateTime(payment.expiresAt)}.{test && ' This site is in test mode, so no real money will be taken.'}</p>
    <ErrorNote>{pay.error}</ErrorNote><div className="mt-3 flex flex-wrap gap-3"><Submit type="button" busy={pay.busy} onClick={pay.run}>{test ? 'Make test payment' : `Pay ${rupees(payment.amount)}`}</Submit>
      <Confirm label="Cancel booking" className="btn bg-white !text-stop" title="Cancel this booking?" done="Booking cancelled" onConfirm={async () => { await api('POST', `/payments/${payment.id}/cancel`, {}); await onChange(); }}>Nothing has been charged. Everything in this payment will be released.</Confirm></div></section>;
}
