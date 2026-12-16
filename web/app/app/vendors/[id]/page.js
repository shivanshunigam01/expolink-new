'use client';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { ProductGrid } from '@/components/shop';
import { Empty, Load, Pager, Picture } from '@/components/ui';
import { useGet } from '@/lib/api';

export default function Vendor() {
  const { id } = useParams(), [page, setPage] = useState(1);
  const vendor = useGet(`/vendors/${id}`), products = useGet(`/products?vendor=${id}&page=${page}`);
  return <Load q={vendor}>{({ item: v }) => <>
    <div className="mb-8 flex items-center gap-4">{v.logo && <Picture image={v.logo} className="size-20 shrink-0 rounded-lg" />}<div><h1 className="text-2xl md:text-3xl">{v.businessName}</h1><p className="mt-2 max-w-prose text-slate">{v.description}{v.city && ` Based in ${v.city}.`}</p></div></div>
    <Load q={products} empty={<Empty title="Nothing listed yet" href="/app/market" action="Browse all supplies">This vendor has no items available right now.</Empty>}>{(d) => <><ProductGrid items={d.items} /><Pager data={d} onPage={setPage} /></>}</Load>
  </>}</Load>;
}
