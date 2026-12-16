'use client';
import Link from 'next/link';
import { Figures, Title } from '@/components/panel';
import { Load, Note } from '@/components/ui';
import { useGet } from '@/lib/api';
import { rupees } from '@/lib/format';

export default function Overview() {
  const q = useGet('/vendor/summary');
  return <Load q={q}>{(d) => <><Title>{d.vendor.businessName}</Title><div className="space-y-6">
    {d.vendor.status === 'pending' && <Note>Your shop is waiting for approval. Add your products and shop details now, and they will go on sale as soon as ExpoLink approves you.</Note>}
    {d.vendor.status === 'suspended' && <Note>Your shop is suspended, so your products are hidden. Contact ExpoLink to sort this out.</Note>}
    <Figures items={[['New orders', d.newOrders, '/vendor/orders'], ['In progress', d.inProgress, '/vendor/orders'], ['Products on sale', d.products, '/vendor/products'], ['Earned after commission', rupees(d.earned)]]} />
    {d.newOrders > 0 && <Link className="btn w-full sm:w-auto" href="/vendor/orders">Review new orders</Link>}
    {d.products === 0 && <Link className="btn w-full sm:w-auto" href="/vendor/products">Add your first product</Link>}
    {d.lowStock.length > 0 && <section><h2 className="mb-2 text-xl">Running low</h2><ul>{d.lowStock.map((p) => <li key={p._id} className="py-1">{p.name}: <strong className="num">{p.stock}</strong> left</li>)}</ul></section>}
  </div></>}</Load>;
}
