'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check } from 'lucide-react';
import { Guard } from '@/components/auth';
import { PayPanel } from '@/components/pay';
import { Confirm, Load, Picture, Status, Success } from '@/components/ui';
import { useFlag } from '@/lib/motion';
import { api, useGet } from '@/lib/api';
import { dateTime, longDate, rupees, statusText } from '@/lib/format';

const steps = ['placed', 'accepted', 'dispatched', 'delivered'];
function Order() {
  const { id } = useParams(), q = useGet(`/orders/${id}`), [placed, donePlaced] = useFlag('placed'), [paid, setPaid] = useState(false);
  return <Load q={q}>{({ item: o, payment }) => { const now = steps.indexOf(o.status); return <div className="mx-auto max-w-2xl">
    <Link className="link inline-block py-2" href="/app/orders">All orders</Link>
    <div className="mb-6 mt-1 flex flex-wrap items-center gap-3"><h1 className="text-2xl md:text-3xl">Order {o.number}</h1><Status value={o.status} /></div>
    {payment && <PayPanel payment={payment} what="your order" onChange={() => q.mutate()} onPaid={() => setPaid(true)} />}
    {(placed || paid) && <Success title={paid ? 'Payment received' : 'Order placed!'} onClose={() => { donePlaced(); setPaid(false); }} actions={(close) => <><button type="button" className="btn w-full" onClick={close}>Track this order</button><Link className="btn btn-quiet w-full" href="/app/market">Keep shopping</Link></>}>
      <p><strong className="text-ink">{o.vendor?.businessName}</strong> {paid ? 'has your paid order' : 'will confirm it soon'}. Order {o.number}, {rupees(o.total)}, for Stall {o.delivery.stall} on {longDate(o.delivery.date)}.</p></Success>}
    {now >= 0 && <ol className="mb-8 grid grid-cols-4 gap-2">{steps.map((s, i) => { const at = o.history.find((h) => h.status === s)?.at; return <li key={s} className={`relative pt-3 text-sm ${i <= now ? '' : 'text-slate'}`}><span aria-hidden className="absolute inset-x-0 top-0 h-1 rounded-full bg-line" />{i <= now && <span aria-hidden className="fill-grow absolute inset-x-0 top-0 h-1 rounded-full bg-gradient-to-r from-blue to-violet" style={{ animationDelay: `${i * 180}ms` }} />}<span className="flex items-center gap-1 font-semibold">{i <= now && <Check size={15} aria-label="Done" />}{statusText[s]}</span>{at && <span className="text-slate">{dateTime(at)}</span>}</li>; })}</ol>}
    {o.status === 'cancelled' && <p className="mb-6">{o.cancelReason}.{o.paymentStatus === 'refund_due' && ' Your refund is being processed.'}{o.paymentStatus === 'refunded' && ' Your payment was refunded.'}</p>}
    <h2 className="text-lg">From {o.vendor?.businessName}</h2>
    <ul className="divide-y divide-line">{o.items.map((i) => <li key={i.product} className="flex items-center gap-4 py-3"><Picture image={i.image} category={i.category} size={24} className="size-14 shrink-0 rounded-lg" /><span className="flex-1"><strong className="block font-semibold leading-snug">{i.name}</strong><span className="num text-sm text-slate">{i.qty} at {rupees(i.price)} per {i.unit}</span></span><strong className="num">{rupees(i.price * i.qty)}</strong></li>)}</ul>
    <p className="flex justify-between border-t-2 border-ink py-3 text-lg font-bold"><span>Total</span><span className="num">{rupees(o.total)}</span></p>
    <p className="text-slate">{o.paymentMethod === 'cod' ? (o.paymentStatus === 'paid' ? 'Paid on delivery' : 'Pay the vendor on delivery') : `Online payment: ${statusText[o.paymentStatus]}`}</p>
    <h2 className="mt-7 text-lg">Delivery</h2><p className="mt-1 leading-relaxed">{o.delivery.expoName}<br />{o.delivery.hall && `Hall ${o.delivery.hall}, `}Stall {o.delivery.stall}<br />{longDate(o.delivery.date)}<br />{o.delivery.contactName}, {o.delivery.phone}</p>{o.delivery.notes && <p className="mt-2 text-slate">{o.delivery.notes}</p>}
    {o.status === 'placed' && <div className="mt-7"><Confirm label="Cancel order" className="btn btn-stop" title="Cancel this order?" done="Order cancelled" onConfirm={async () => { await api('POST', `/orders/${id}/cancel`, {}); await q.mutate(); }}>The vendor has not started on it yet.{o.paymentStatus === 'paid' && ' Your payment will be refunded.'}</Confirm></div>}
  </div>; }}</Load>;
}
export default function Page() { return <Guard><Order /></Guard>; }
