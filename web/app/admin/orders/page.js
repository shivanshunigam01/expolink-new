'use client';
import { useState } from 'react';
import { OrderCard, Tabs, Title } from '@/components/panel';
import { Empty, Field, Load, Pager, useDebounced } from '@/components/ui';
import { useGet } from '@/lib/api';
import { useStartParam } from '@/lib/motion';

export default function Orders() {
  const [status, setStatus] = useState(''), [text, setText] = useState(''), [page, setPage] = useState(1), term = useDebounced(text);
  const q = useGet(`/admin/orders?status=${status}&q=${encodeURIComponent(term)}&page=${page}`);
  useStartParam('status', setStatus);
  return <><Title sub="Every order across all vendors. You can move or cancel one on a vendor's behalf.">Orders</Title><div className="mb-4 max-w-sm"><Field label="Search by order number" type="search" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} /></div>
    <Tabs label="Order status" value={status} onChange={(s) => { setStatus(s); setPage(1); }} options={[['', 'All'], ['awaiting_payment', 'Payment pending'], ['placed', 'Placed'], ['accepted', 'Accepted'], ['dispatched', 'On the way'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']]} />
    <Load q={q} empty={<Empty title="No orders here">Try another status or order number.</Empty>}>{(d) => <><ul className="divide-y divide-line">{d.items.map((o) => <OrderCard key={o.id ?? o._id} order={o} scope="admin" onChange={() => q.mutate()} />)}</ul><Pager data={d} onPage={setPage} /></>}</Load></>;
}
