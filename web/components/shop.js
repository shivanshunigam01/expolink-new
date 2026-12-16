'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Minus, Plus } from 'lucide-react';
import { setQty, useCart } from '@/lib/cart';
import { haptic } from '@/lib/motion';
import { dateRange, rupees } from '@/lib/format';
import { Picture } from './ui';

// Big-minimum items (carpet by the square foot) step by 10; everything else by one.
const stepFor = (min) => (min >= 50 ? 10 : 1);
export function Stepper({ item, qty }) {
  const [draft, setDraft] = useState(null);
  const min = item.minQty, step = stepFor(min);
  const commit = () => { const n = parseInt(draft, 10); if (draft !== null && n > 0) setQty(item, Math.max(min, n)); setDraft(null); };
  const b = 'grid size-11 shrink-0 place-items-center';
  return (
    <div className="pop inline-flex w-full max-w-44 items-center rounded-lg bg-blue text-white shadow-[0_8px_20px_-10px_rgb(33_98_238/.8)]">
      <button type="button" className={b} aria-label={qty - step < min ? `Remove ${item.name}` : `Less ${item.name}`} onClick={() => setQty(item, qty > min && qty - step < min ? min : qty - step)}><Minus size={18} /></button>
      <input className="num h-11 w-full min-w-0 bg-transparent text-center text-base font-bold" inputMode="numeric" aria-label={`Quantity of ${item.name}`} value={draft ?? qty} onFocus={(e) => e.target.select()} onChange={(e) => setDraft(e.target.value.replace(/\D/g, ''))} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <button type="button" className={b} aria-label={`More ${item.name}`} disabled={qty >= item.stock} onClick={() => setQty(item, qty + step)}><Plus size={18} /></button>
    </div>
  );
}
export function AddToCart({ product, className = '' }) {
  const line = useCart().find((l) => l.id === product._id);
  if (product.stock < product.minQty) return <p className="flex h-11 items-center font-semibold text-slate">Out of stock</p>;
  if (line) return <Stepper item={{ ...line, stock: product.stock, minQty: product.minQty, price: product.price }} qty={line.qty} />;
  return <button type="button" className={`btn btn-quiet !text-blue ${className}`} onClick={() => { setQty(product, product.minQty); haptic(10); }} aria-label={`Add ${product.name}`}>Add{product.minQty > 1 && ` ${product.minQty}`}</button>;
}
export const Price = ({ item, className = '' }) => <p className={className}><strong className="num">{rupees(item.price)}</strong> <span className="text-slate">per {item.unit}</span></p>;
export const ProductCard = ({ product: p }) => (
  <li className="flex flex-col">
    <Link href={`/app/product/${p._id}`} className="group block"><div className="overflow-hidden rounded-xl"><Picture image={p.images[0]} category={p.category} className="aspect-[4/3] w-full transition-transform duration-500 [transition-timing-function:var(--ease-out)] group-hover:scale-105" /></div><h3 className="mt-2.5 text-base font-semibold leading-snug [font-stretch:100%]">{p.name}</h3></Link>
    <p className="truncate text-sm text-slate">{p.vendor.businessName}</p><Price item={p} className="mb-2.5 mt-1" /><div className="mt-auto"><AddToCart product={p} className="w-full max-w-44" /></div>
  </li>
);
export const ProductGrid = ({ items }) => <ul className="stagger grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">{items.map((p) => <ProductCard key={p._id} product={p} />)}</ul>;

const part = (d, opts) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...opts });
export const ExpoRow = ({ expo: e }) => (
  <li><Link href={`/app/expos/${e._id}`} className="press flex items-center gap-4 rounded-xl py-3 transition-colors hover:bg-hall md:px-2">
    <span className="grid w-16 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-ink to-[#2b2f7a] py-2 text-white"><strong className="num text-2xl leading-none">{part(e.startDate, { day: 'numeric' })}</strong><span className="text-sm">{part(e.startDate, { month: 'short' })}</span></span>
    <span className="min-w-0"><strong className="block text-lg font-semibold leading-snug">{e.title}</strong><span className="block text-slate">{e.venue}, {e.city}</span><span className="block text-sm text-slate">{dateRange(e.startDate, e.endDate)}</span></span></Link></li>
);
