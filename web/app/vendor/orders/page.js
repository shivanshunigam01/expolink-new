'use client';
import { useState } from 'react';
import { OrderCard, Tabs, Title } from '@/components/panel';
import { Empty, Load, Pager } from '@/components/ui';
import { useGet } from '@/lib/api';

export default function Orders() {
  const [status, setStatus] = useState(''), [page, setPage] = useState(1), q = useGet(`/vendor/orders?status=${status}&page=${page}`);
  return <><Title>Orders</Title><Tabs label="Order status" value={status} onChange={(s) => { setStatus(s); setPage(1); }} options={[['', 'All'], ['placed', 'New'], ['accepted', 'Accepted'], ['dispatched', 'On the way'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']]} />
    <Load q={q} empty={<Empty title="No orders here">New orders show up with the hall, stall number and delivery date.</Empty>}>{(d) => <><ul className="divide-y divide-line">{d.items.map((o) => <OrderCard key={o.id ?? o._id} order={o} scope="vendor" onChange={() => q.mutate()} />)}</ul><Pager data={d} onPage={setPage} /></>}</Load></>;
}
