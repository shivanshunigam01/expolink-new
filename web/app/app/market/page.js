'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ProductGrid } from '@/components/shop';
import { Empty, Field, Load, Pager, useDebounced } from '@/components/ui';
import { useGet } from '@/lib/api';

const blank = { q: '', category: '', min: '', max: '', sort: 'newest', page: 1 };
function Market() {
  const params = useSearchParams(), key = params.toString();
  const [f, setF] = useState(blank);
  // A link from elsewhere (a category tile, a search) starts a fresh filter.
  useEffect(() => { const p = new URLSearchParams(key); setF({ ...blank, q: p.get('q') ?? '', category: p.get('category') ?? '' }); }, [key]);
  const set = (patch) => setF((s) => ({ ...s, page: 1, ...patch }));
  const query = useDebounced(new URLSearchParams(Object.entries(f).filter(([, v]) => v !== '')).toString());
  const products = useGet(`/products?${query}`), categories = useGet('/categories');
  const cats = useRef(null);
  useEffect(() => {
    const on = cats.current?.querySelector('[aria-pressed="true"]');
    on?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [f.category, categories.data]);
  const number = (k) => ({ value: f[k], inputMode: 'numeric', onChange: (e) => set({ [k]: e.target.value.replace(/\D/g, '') }) });
  return <>
    <h1 className="mb-4 text-2xl md:text-3xl">Supplies</h1>
    <div className="mb-4 grid grid-cols-3 gap-3 md:grid-cols-[2fr_1fr_1fr_1.2fr]">
      <div className="col-span-3 md:col-span-1"><Field label="Search" type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} /></div>
      <Field label="Min price" placeholder="₹ any" {...number('min')} /><Field label="Max price" placeholder="₹ any" {...number('max')} />
      <div><Field label="Sort by"><div className="select-wrap"><select className="input" value={f.sort} onChange={(e) => set({ sort: e.target.value })}><option value="newest">Newest</option><option value="price_asc">Lowest price</option><option value="price_desc">Highest price</option></select></div></Field></div>
    </div>
    <div ref={cats} className="h-scroll no-bar -mx-4 mb-6 w-full px-4 pb-2" role="group" aria-label="Category">
      {[{ slug: '', name: 'All' }, ...(categories.data?.items ?? [])].map((c) => <button key={c.slug} type="button" aria-pressed={f.category === c.slug} onClick={() => set({ category: c.slug })} className={`press min-h-10 whitespace-nowrap rounded-full px-4 font-semibold transition-colors ${f.category === c.slug ? 'bg-ink text-white' : 'bg-hall'}`}>{c.name}</button>)}
    </div>
    <Load q={products} empty={<div><Empty title="Nothing matches">Try a wider price range or a different word.</Empty><button className="btn btn-quiet" onClick={() => setF(blank)}>Clear filters</button></div>}>
      {(d) => <><p className="mb-4 text-slate" role="status">{d.total} {d.total === 1 ? 'item' : 'items'}</p><ProductGrid items={d.items} /><Pager data={d} onPage={(page) => { set({ page }); window.scrollTo({ top: 0 }); }} /></>}
    </Load>
  </>;
}
export default function Page() { return <Suspense><Market /></Suspense>; }
