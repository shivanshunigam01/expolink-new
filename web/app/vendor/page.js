'use client';
import Link from 'next/link';
import { Figures, Title } from '@/components/panel';
import { Load, Note } from '@/components/ui';
import { useGet } from '@/lib/api';
import { rupees } from '@/lib/format';

function kycNote(status) {
  if (status === 'verified') return null;
  if (status === 'submitted') return <Note>Your verification documents are under review. Nothing goes on sale until ExpoLink approves your KYC.</Note>;
  if (status === 'rejected') return <Note>We could not verify your documents. <Link className="link" href="/vendor/verify">Open verification</Link> to see what to fix and resubmit.</Note>;
  return <Note><Link className="link" href="/vendor/verify">Verify your business</Link> with photo ID, PAN and bank proof. Products stay hidden from the marketplace until an admin approves your documents.</Note>;
}

export default function Overview() {
  const q = useGet('/vendor/summary');
  return <Load q={q}>{(d) => <><Title>{d.vendor.businessName}</Title><div className="space-y-6">
    {kycNote(d.kycStatus)}
    {d.vendor.status === 'suspended' && <Note>Your shop is suspended, so your products are hidden. Contact ExpoLink to sort this out.</Note>}
    <Figures items={[['New orders', d.newOrders, '/vendor/orders'], ['In progress', d.inProgress, '/vendor/orders'], ['Products on sale', d.products, '/vendor/products'], ['Earned after commission', rupees(d.earned)]]} />
    {d.newOrders > 0 && <Link className="btn w-full sm:w-auto" href="/vendor/orders">Review new orders</Link>}
    {d.products === 0 && <Link className="btn w-full sm:w-auto" href="/vendor/products">Add your first product</Link>}
    {d.lowStock.length > 0 && <section><h2 className="mb-2 text-xl">Running low</h2><ul>{d.lowStock.map((p) => <li key={p._id} className="py-1">{p.name}: <strong className="num">{p.stock}</strong> left</li>)}</ul></section>}
  </div></>}</Load>;
}
