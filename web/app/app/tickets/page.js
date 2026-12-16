'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Guard } from '@/components/auth';
import { Empty, Load, Pager, Status, Success } from '@/components/ui';
import { useFlag } from '@/lib/motion';
import { useGet } from '@/lib/api';
import { dateRange } from '@/lib/format';

function Tickets() {
  const [page, setPage] = useState(1), q = useGet(`/tickets?page=${page}`), [booked, done] = useFlag('booked');
  return <><h1 className="mb-4 text-2xl md:text-3xl">Your tickets</h1>
    {booked && <Success title={`${booked} passes booked!`} onClose={done} actions={(close) => <button type="button" className="btn w-full" onClick={close}>See my passes</button>}><p>Each person has their own QR pass below. Each one works once at the gate.</p></Success>}
    <Load q={q} empty={<Empty title="No tickets yet" href="/app/expos" action="Find an expo">Book an expo and your QR pass will be here, ready for the gate.</Empty>}>{(d) => <><ul className="stagger divide-y divide-line">{d.items.map((t) => <li key={t._id}><Link href={`/app/tickets/${t._id}`} className="press flex items-start justify-between gap-4 rounded-xl py-4 transition-colors hover:bg-hall md:px-2"><span><strong className="block font-semibold">{t.expo.title}</strong><span className="block text-slate">{t.attendeeName}, {t.typeName}</span><span className="block text-sm text-slate">{dateRange(t.expo.startDate, t.expo.endDate)}</span></span><Status value={t.status} /></Link></li>)}</ul><Pager data={d} onPage={setPage} /></>}</Load></>;
}
export default function Page() { return <Guard><Tickets /></Guard>; }
