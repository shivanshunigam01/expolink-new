'use client';
import { useState } from 'react';
import { ImageInput, Table, Title } from '@/components/panel';
import { Confirm, Empty, ErrorNote, Field, Load, Pager, Picture, Sheet, Submit } from '@/components/ui';
import { api, formData, useAction, useGet } from '@/lib/api';
import { rupees } from '@/lib/format';

const units = ['piece', 'set', 'sq ft', 'metre', 'day', 'hour', 'kg'];
function Editor({ product: p, done }) {
  const categories = useGet('/categories'), [images, setImages] = useState(p.images ?? []);
  const save = useAction(async (d) => {
    await api(p._id ? 'PUT' : 'POST', `/vendor/products${p._id ? `/${p._id}` : ''}`, { ...d, price: Number(d.price), stock: Number(d.stock), minQty: Number(d.minQty), active: d.active === 'on', images });
    await done();
  });
  return <Load q={categories}>{({ items }) => <form className="space-y-4" onSubmit={(e) => save.run(formData(e))}>
    <Field label="Product name" name="name" required maxLength={120} defaultValue={p.name} />
    <Field label="Category"><div className="select-wrap"><select className="input" name="category" required defaultValue={p.category ?? ''}><option value="" disabled>Choose a category</option>{items.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div></Field>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="Price (₹)" name="price" type="number" min={1} step={1} required defaultValue={p.price} /><Field label="Price is per"><div className="select-wrap"><select className="input" name="unit" defaultValue={p.unit ?? 'piece'}>{[...new Set([...units, ...(p.unit ? [p.unit] : [])])].map((u) => <option key={u}>{u}</option>)}</select></div></Field>
      <Field label="Quantity available" name="stock" type="number" min={0} step={1} required defaultValue={p.stock} /><Field label="Minimum order" name="minQty" type="number" min={1} step={1} required defaultValue={p.minQty ?? 1} /></div>
    <Field label="Description" name="description" rows={3} maxLength={2000} defaultValue={p.description} />
    <ImageInput label="Photos (up to 5)" scope="vendor" max={5} value={images} onChange={setImages} />
    <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" name="active" defaultChecked={p.active ?? true} className="size-5 accent-blue" />Show in the marketplace</label>
    <ErrorNote>{save.error}</ErrorNote><Submit busy={save.busy}>Save product</Submit></form>}</Load>;
}
export default function Products() {
  const [page, setPage] = useState(1), [editing, edit] = useState(null), q = useGet(`/vendor/products?page=${page}`);
  return <><Title action={<button className="btn" onClick={() => edit({})}>Add product</button>}>Products</Title>
    <Load q={q} empty={<Empty title="Nothing on your shelf yet">Add what you rent or sell, with a price and how many you have.</Empty>}>{(d) => <><Table head={['Product', 'Price', 'Available', 'Shown', '']}>{d.items.map((p) => <tr key={p._id}><td><span className="flex items-center gap-3"><Picture image={p.images[0]} category={p.category} size={20} className="size-11 shrink-0 rounded-lg" /><span className="font-semibold">{p.name}</span></span></td><td className="num">{rupees(p.price)} per {p.unit}</td><td className="num">{p.stock}</td><td>{p.active ? 'Yes' : 'No'}</td><td className="whitespace-nowrap"><button className="btn btn-quiet btn-sm mr-2" onClick={() => edit(p)}>Edit</button><Confirm label="Delete" title={`Delete ${p.name}?`} done={`${p.name} deleted`} onConfirm={async () => { await api('DELETE', `/vendor/products/${p._id}`); await q.mutate(); }}>It leaves the marketplace for good. Past orders are not affected.</Confirm></td></tr>)}</Table><Pager data={d} onPage={setPage} /></>}</Load>
    {editing && <Sheet title={editing._id ? 'Edit product' : 'Add product'} onClose={() => edit(null)}><Editor product={editing} done={async () => { await q.mutate(); edit(null); }} /></Sheet>}</>;
}
