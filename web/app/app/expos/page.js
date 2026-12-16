'use client';
import { useState } from 'react';
import { ExpoRow } from '@/components/shop';
import { Empty, Field, Load, Pager, useDebounced } from '@/components/ui';
import { useGet } from '@/lib/api';

export default function Expos() {
  const [q, setQ] = useState(''), [page, setPage] = useState(1), term = useDebounced(q);
  const expos = useGet(`/expos?page=${page}&q=${encodeURIComponent(term)}`);
  return <><h1 className="mb-4 text-2xl md:text-3xl">Upcoming expos</h1>
    <div className="mb-4 max-w-md"><Field label="Search by name, venue or city" type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
    <Load q={expos} empty={<Empty title="No expos found">{q ? 'Try another name or city.' : 'New expos appear here as soon as they are announced.'}</Empty>}>{(d) => <><ul className="divide-y divide-line">{d.items.map((e) => <ExpoRow key={e._id} expo={e} />)}</ul><Pager data={d} onPage={setPage} /></>}</Load></>;
}
