'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { Price, Stepper } from '@/components/shop';
import { Empty, Picture } from '@/components/ui';
import { cartTotal, refreshCart, setQty, useCart } from '@/lib/cart';
import { rupees } from '@/lib/format';

export default function Cart() {
  const cart = useCart();
  useEffect(() => { refreshCart(); }, []);
  if (!cart.length) return <Empty title="Your cart is empty" href="/app/market" action="Browse supplies">Add carpet, lights, sound or flowers and they will wait here for you.</Empty>;
  const gone = cart.some((l) => l.gone), vendors = [...new Set(cart.map((l) => l.vendor))];
  return <div className="grid gap-8 lg:grid-cols-[1.7fr_1fr]">
    <div><h1 className="mb-5 text-2xl md:text-3xl">Cart</h1>
      {vendors.map((v) => <section key={v} className="mb-7"><h2 className="mb-1 text-lg">{v}</h2><ul className="divide-y divide-line">
        {cart.filter((l) => l.vendor === v).map((l) => <li key={l.id} className="flex gap-4 py-4"><Link href={`/app/product/${l.id}`} tabIndex={-1} aria-hidden><Picture image={l.image} category={l.category} size={30} className="size-20 rounded-lg" /></Link>
          <div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><p className="font-semibold leading-snug">{l.name}</p>{!l.gone && <strong className="num">{rupees(l.price * l.qty)}</strong>}</div>
            {l.gone ? <p className="my-1 font-semibold text-stop">No longer available</p> : <Price item={l} className="mb-2 text-sm" />}
            <div className="flex items-center gap-4">{!l.gone && <Stepper item={l} qty={l.qty} />}<button className="py-2 text-sm font-semibold text-slate" onClick={() => setQty(l, 0)}>Remove<span className="sr-only"> {l.name}</span></button></div></div></li>)}</ul></section>)}
    </div>
    <aside className="h-fit rounded-xl bg-hall p-5 lg:sticky lg:top-24"><p className="flex items-baseline justify-between text-lg font-semibold">Total <strong className="num text-2xl">{rupees(cartTotal(cart))}</strong></p>
      <p className="mb-4 mt-2 text-slate">{vendors.length > 1 ? `You will get ${vendors.length} orders, one from each vendor.` : 'Delivered to your stall.'}</p>
      {gone ? <p className="font-semibold text-stop">Remove unavailable items to continue.</p> : <Link className="btn w-full" href="/app/checkout">Continue to delivery</Link>}</aside>
  </div>;
}
