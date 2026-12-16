'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { Guard } from '@/components/auth';
import { PayPanel } from '@/components/pay';
import { Load, Status, Success } from '@/components/ui';
import { useFlag } from '@/lib/motion';
import { useGet } from '@/lib/api';
import { dateRange, dateTime, rupees } from '@/lib/format';

function Ticket() {
  const q = useGet(`/tickets/${useParams().id}`), [booked, doneBooked] = useFlag('booked'), [paid, setPaid] = useState(false);
  return <Load q={q}>{({ item: t, payment }) => <div className="mx-auto max-w-sm">
    <Link className="link inline-block py-2" href="/app/tickets">All tickets</Link>
    {payment && <div className="mt-2"><PayPanel payment={payment} what="your tickets" onChange={() => q.mutate()} onPaid={() => setPaid(true)} /></div>}
    {(booked || paid) && <Success title="You're in!" onClose={() => { doneBooked(); setPaid(false); }} actions={(close) => <><button type="button" className="btn w-full" onClick={close}>Show my pass</button><Link className="btn btn-quiet w-full" href="/app/expos">Back to expos</Link></>}>
      <p>Your pass for <strong className="text-ink">{t.expo.title}</strong> is ready{paid ? ' and paid' : ''}. Show the QR code at the gate. It works once.</p></Success>}
    <article className="sheen pop mt-2 rounded-3xl bg-gradient-to-br from-[#5b3be8] via-violet to-[#9a3fd8] text-white shadow-[0_24px_60px_-24px_rgb(116_49_224/.8)]">
      <div className="p-6"><h1 className="text-2xl">{t.expo.title}</h1><p className="mt-3 text-lg font-semibold">{dateRange(t.expo.startDate, t.expo.endDate)}</p><p>{t.expo.venue}, {t.expo.city}</p></div>
      <div className="relative border-t-2 border-dashed border-white/60"><span className="absolute -left-3.5 -top-3.5 size-7 rounded-full bg-white" /><span className="absolute -right-3.5 -top-3.5 size-7 rounded-full bg-white" /></div>
      <div className="p-6 text-center">
        {t.status === 'valid' && <div className="mx-auto mb-4 w-fit rounded-xl bg-white p-4"><QRCodeSVG value={t.code} size={216} level="M" title="Gate pass QR code" className="h-auto max-w-full" /></div>}
        {t.status === 'used' && <p className="mb-4 rounded-xl bg-white p-6 text-lg font-bold text-ink">Checked in {t.checkedInAt && dateTime(t.checkedInAt)}</p>}
        <p className="text-2xl font-extrabold" style={{ fontStretch: '115%' }}>{t.attendeeName}</p><p>{t.typeName}, {t.price ? rupees(t.price) : 'free'}</p>{t.code && <p className="num mt-3 break-all text-sm">{t.code}</p>}
      </div></article>
    <div className="mt-4 flex items-center gap-3"><Status value={t.status} />{t.status === 'valid' && <p className="text-slate">Show this QR at the gate. It works once.</p>}{t.paymentStatus === 'refund_due' && <p className="text-slate">Your refund is being processed.</p>}</div>
  </div>}</Load>;
}
export default function Page() { return <Guard><Ticket /></Guard>; }
