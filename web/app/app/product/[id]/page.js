'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AddToCart, Price } from '@/components/shop';
import { Load, Picture } from '@/components/ui';
import { useGet } from '@/lib/api';

export default function Product() {
  const q = useGet(`/products/${useParams().id}`), [shown, show] = useState(0);
  return <Load q={q}>{({ item: p }) => (
    <div className="grid gap-6 md:grid-cols-2 md:gap-12">
      <div><Picture image={p.images[shown]} category={p.category} alt={p.name} size={96} className="aspect-[4/3] w-full rounded-xl" />
        {p.images.length > 1 && <div className="mt-3 flex gap-2">{p.images.map((src, i) => <button key={src} aria-label={`Photo ${i + 1}`} aria-pressed={i === shown} onClick={() => show(i)} className={`overflow-hidden rounded-lg border-2 ${i === shown ? 'border-blue' : 'border-transparent'}`}><Picture image={src} className="size-16" /></button>)}</div>}</div>
      <div><h1 className="text-3xl">{p.name}</h1><Price item={p} className="mt-3 text-xl" />
        <p className="mt-4 max-w-prose whitespace-pre-line leading-relaxed">{p.description}</p>
        <p className="mb-5 mt-4 text-slate">{p.stock} available{p.minQty > 1 && `, minimum order ${p.minQty}`}</p><AddToCart product={p} className="min-w-44" />
        <div className="mt-8 border-t border-line pt-5"><h2 className="text-lg">{p.vendor.businessName}</h2><p className="mt-1 text-slate">{p.vendor.description}{p.vendor.city && ` Based in ${p.vendor.city}.`}</p><Link className="link inline-block py-2" href={`/app/vendors/${p.vendor._id}`}>See everything from this vendor</Link></div></div>
    </div>)}</Load>;
}
