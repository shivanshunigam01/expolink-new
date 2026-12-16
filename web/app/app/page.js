'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { ExpoRow, ProductGrid } from '@/components/shop';
import { CategoryIcon, Empty, Load, tint } from '@/components/ui';
import { formData, useGet, useUser } from '@/lib/api';

export default function Home() {
  const router = useRouter(), { user } = useUser();
  const categories = useGet('/categories'), expos = useGet('/expos'), products = useGet('/products');
  return <div className="space-y-10">
    <section><h1 className="mb-4 text-2xl md:text-3xl">{user ? `Hello ${user.name.split(' ')[0]}, what does your stall need?` : 'What does your stall need?'}</h1>
      <form role="search" onSubmit={(e) => router.push(`/app/market?q=${encodeURIComponent(formData(e).q)}`)} className="relative max-w-xl"><Search size={20} aria-hidden className="absolute left-3 top-1/2 -translate-y-1/2 text-slate" /><input name="q" type="search" aria-label="Search supplies" placeholder="Carpet, cordless mic, flowers" className="input !min-h-13 !pl-10" /></form></section>
    <Load q={categories}>{({ items }) => <ul className="stagger grid grid-cols-4 gap-3 md:grid-cols-8">{items.map((c) => { const [bg, fg] = tint(c.slug); return <li key={c._id}><Link href={`/app/market?category=${c.slug}`} className="press group block text-center text-sm font-semibold"><span className="mb-1.5 grid aspect-square place-items-center rounded-2xl transition-transform duration-300 [transition-timing-function:var(--ease-spring)] group-hover:-translate-y-1" style={{ background: bg, color: fg }}><CategoryIcon slug={c.slug} size={30} strokeWidth={1.6} /></span>{c.name}</Link></li>; })}</ul>}</Load>
    <section><div className="mb-2 flex items-baseline justify-between"><h2 className="text-xl">Upcoming expos</h2><Link className="link py-2" href="/app/expos">See all</Link></div>
      <Load q={expos} empty={<Empty title="No expos listed yet">New expos appear here as soon as they are announced.</Empty>}>{({ items }) => <ul className="lg:grid lg:grid-cols-2 lg:gap-x-8">{items.slice(0, 4).map((e) => <ExpoRow key={e._id} expo={e} />)}</ul>}</Load></section>
    <section><div className="mb-4 flex items-baseline justify-between"><h2 className="text-xl">New in supplies</h2><Link className="link py-2" href="/app/market">See all</Link></div>
      <Load q={products} empty={<Empty title="No supplies listed yet">Vendors are being added. Check back soon.</Empty>}>{({ items }) => <ProductGrid items={items.slice(0, 8)} />}</Load></section>
  </div>;
}
