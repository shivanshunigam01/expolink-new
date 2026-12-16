'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Guard } from '@/components/auth';
import { Empty, Load, Pager, Status, Success } from '@/components/ui';
import { useFlag } from '@/lib/motion';
import { useGet } from '@/lib/api';
import { longDate, rupees } from '@/lib/format';

function Orders() {
  const [page, setPage] = useState(1), q = useGet(`/orders?page=${page}`), [placed, done] = useFlag('placed');
  return <><h1 className="mb-4 text-2xl md:text-3xl">Your orders</h1>
    {placed && <Success title={`${placed} orders placed!`} onClose={done} actions={(close) => <><button type="button" className="btn w-full" onClick={close}>See my orders</button><Link className="btn btn-quiet w-full" href="/app/market">Keep shopping</Link></>}><p>Your cart had supplies from {placed} vendors, so each one gets its own order. Track them all below.</p></Success>}
    <Load q={q} empty={<Empty title="No orders yet" href="/app/market" action="Browse supplies">Orders you place will show their progress here.</Empty>}>{(d) => <><ul className="stagger divide-y divide-line">{d.items.map((o) => <li key={o._id}><Link href={`/app/orders/${o._id}`} className="press flex items-start justify-between gap-4 rounded-xl py-4 transition-colors hover:bg-hall md:px-2"><span className="min-w-0"><strong className="block font-semibold">{o.items[0].name}{o.items.length > 1 && ` and ${o.items.length - 1} more`}</strong><span className="block text-sm text-slate">{o.vendor?.businessName}, for {longDate(o.delivery.date)}</span></span><span className="shrink-0 text-right"><strong className="num mb-1 block">{rupees(o.total)}</strong><Status value={o.status} /></span></Link></li>)}</ul><Pager data={d} onPage={setPage} /></>}</Load></>;
}
export default function Page() { return <Guard><Orders /></Guard>; }
