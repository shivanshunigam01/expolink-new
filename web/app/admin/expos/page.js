'use client';
import { useEffect, useState } from 'react';
import { ImageInput, Table, Title } from '@/components/panel';
import { Empty, ErrorNote, Field, Load, Pager, Sheet, Status, Submit } from '@/components/ui';
import { api, formData, useAction, useGet } from '@/lib/api';
import { dateRange, inputDate } from '@/lib/format';
import { toast } from '@/components/toast';
import { useFlag } from '@/lib/motion';

function Editor({ expo: e, done }) {
  const [types, setTypes] = useState(e.ticketTypes ?? [{ name: 'Visitor', price: 0, quota: 100 }]), [image, setImage] = useState(e.image ? [e.image] : []), [status, setStatus] = useState(e.status ?? 'draft');
  const change = (i, k, v) => setTypes(types.map((t, j) => (j === i ? { ...t, [k]: v } : t)));
  const save = useAction(async (d) => {
    const { title, description, venue, city, startDate, endDate } = d;
    await api(e._id ? 'PUT' : 'POST', `/admin/expos${e._id ? `/${e._id}` : ''}`, { title, description, venue, city, startDate, endDate, status, image: image[0] ?? '', ticketTypes: types.map((t) => ({ ...(t._id && { _id: t._id }), name: t.name, price: Number(t.price), quota: Number(t.quota) })) });
    await done();
    toast(status === 'cancelled' ? `${title} cancelled` : e._id ? `${title} saved` : `${title} added${status === 'published' ? ' and on sale' : ' as a draft'}`, status === 'cancelled' ? 'info' : 'go');
  });
  return <form className="space-y-4" onSubmit={(ev) => save.run(formData(ev))}><Field label="Expo name" name="title" required maxLength={160} defaultValue={e.title} /><Field label="Venue" name="venue" required maxLength={160} defaultValue={e.venue} /><Field label="City" name="city" required maxLength={80} defaultValue={e.city} />
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><Field label="First day" name="startDate" type="date" required defaultValue={e.startDate && inputDate(e.startDate)} /><Field label="Last day" name="endDate" type="date" required defaultValue={e.endDate && inputDate(e.endDate)} /></div>
    <Field label="Description" name="description" rows={4} maxLength={4000} defaultValue={e.description} /><ImageInput label="Cover photo" scope="admin" value={image} onChange={setImage} />
    <fieldset><legend className="mb-2 text-lg font-bold">Tickets</legend><div className="space-y-4">{types.map((t, i) => <div key={t._id ?? i} className="rounded-lg bg-hall p-3"><Field label="Ticket name" required maxLength={60} value={t.name} onChange={(ev) => change(i, 'name', ev.target.value)} /><div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2"><Field label="Price (₹, 0 for free)" type="number" min={0} step={1} required value={t.price} onChange={(ev) => change(i, 'price', ev.target.value)} /><Field label="How many" type="number" min={t.sold ?? 0} step={1} required value={t.quota} onChange={(ev) => change(i, 'quota', ev.target.value)} /></div><p className="mt-2 flex items-center justify-between text-sm">{t.sold ? `${t.sold} booked` : <button type="button" className="py-1 font-semibold text-stop" onClick={() => setTypes(types.filter((_, j) => j !== i))}>Remove ticket</button>}</p></div>)}</div>
      {types.length < 10 && <button type="button" className="link mt-2 py-2" onClick={() => setTypes([...types, { name: '', price: 0, quota: 100 }])}>Add another ticket</button>}</fieldset>
    <Field label="Visibility"><div className="select-wrap"><select className="input" value={status} onChange={(ev) => setStatus(ev.target.value)}><option value="draft">Draft, hidden from the app</option><option value="published">Published, tickets on sale</option>{e._id && <option value="cancelled">Cancelled</option>}</select></div></Field>
    {status === 'cancelled' && <ErrorNote>Saving cancels every ticket for this expo, marks paid ones for refund, and cannot be undone.</ErrorNote>}<ErrorNote>{save.error}</ErrorNote><Submit busy={save.busy} className={status === 'cancelled' ? 'btn-stop' : ''}>{status === 'cancelled' ? 'Cancel this expo' : 'Save expo'}</Submit></form>;
}
export default function Expos() {
  const [page, setPage] = useState(1), [editing, edit] = useState(null), q = useGet(`/admin/expos?page=${page}`), [fresh] = useFlag('new');
  useEffect(() => { if (fresh) edit({}); }, [fresh]); // "Add expo" on the overview lands here with ?new=1
  return <><Title sub="Create expos, set ticket types and publish them to the app." action={<button className="btn" onClick={() => edit({})}>Add expo</button>}>Expos</Title>
    <Load q={q} empty={<Empty title="No expos yet">Add an expo, then publish it to start selling tickets.</Empty>}>{(d) => <><Table head={['Expo', 'Dates', 'Tickets booked', 'Status', '']}>{d.items.map((e) => <tr key={e._id}><td><strong className="font-semibold">{e.title}</strong><br /><span className="text-slate">{e.venue}, {e.city}</span></td><td>{dateRange(e.startDate, e.endDate)}</td><td className="num min-w-44">{e.ticketTypes.map((t) => <span key={t._id} className="mb-2 block text-sm">{t.name}: {t.sold} of {t.quota}<span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-hall"><span className="fill-grow block h-full rounded-full bg-gradient-to-r from-blue to-violet" style={{ width: `${Math.max(2, (t.sold / (t.quota || 1)) * 100)}%` }} /></span></span>)}</td><td><Status value={e.status} /></td><td>{e.status !== 'cancelled' && <button className="btn btn-quiet btn-sm" onClick={() => edit(e)}>Edit</button>}</td></tr>)}</Table><Pager data={d} onPage={setPage} /></>}</Load>
    {editing && <Sheet title={editing._id ? 'Edit expo' : 'Add expo'} onClose={() => edit(null)}><Editor expo={editing} done={async () => { await q.mutate(); edit(null); }} /></Sheet>}</>;
}
