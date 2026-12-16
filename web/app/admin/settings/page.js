'use client';
import { Title } from '@/components/panel';
import { toast } from '@/components/toast';
import { ErrorNote, Field, Load, Submit } from '@/components/ui';
import { api, formData, useAction, useGet } from '@/lib/api';

export default function Settings() {
  const q = useGet('/admin/settings');
  const commission = useAction(async (d) => { await api('PUT', '/admin/settings', { commissionPercent: Number(d.commissionPercent) }); await q.mutate(); toast(`Commission set to ${Number(d.commissionPercent)}% for new orders`); });
  const add = useAction(async (form, d) => { await api('POST', '/admin/categories', d); form.reset(); await q.mutate(); toast(`${d.name} added to categories`); });
  const toggle = useAction(async (c) => { await api('PATCH', `/admin/categories/${c._id}`, { active: !c.active }); await q.mutate(); toast(c.active ? `${c.name} hidden from the app` : `${c.name} is back in the app`, c.active ? 'info' : 'go'); });
  return <><Title sub="Commission and the product categories in the app.">Settings</Title><Load q={q}>{(d) => <div className="max-w-lg space-y-12">
    <form className="card space-y-3 p-5" onSubmit={(e) => commission.run(formData(e))}><Field label="ExpoLink commission (%)" name="commissionPercent" type="number" min={0} max={100} step="0.1" required defaultValue={d.settings.commissionPercent} hint="Applies to new orders. Existing orders keep their rate." /><ErrorNote>{commission.error}</ErrorNote><Submit busy={commission.busy}>Save commission</Submit></form>
    <section className="card p-5"><h2 className="mb-2 text-xl">Categories</h2><ErrorNote>{toggle.error}</ErrorNote><ul className="divide-y divide-line">{d.categories.map((c) => <li key={c._id} className="flex items-center justify-between py-2.5"><span className={c.active ? 'font-semibold' : 'text-slate'}>{c.name}{!c.active && ' (hidden)'}</span><button className="btn btn-quiet btn-sm" disabled={toggle.busy} onClick={() => toggle.run(c)}>{c.active ? 'Hide' : 'Show'}<span className="sr-only"> {c.name}</span></button></li>)}</ul>
      <form className="mt-4 flex items-end gap-2" onSubmit={(e) => { const form = e.currentTarget; add.run(form, formData(e)); }}><div className="flex-1"><Field label="New category" name="name" required maxLength={60} /></div><Submit busy={add.busy}>Add category</Submit></form><div className="mt-2"><ErrorNote>{add.error}</ErrorNote></div></section></div>}</Load></>;
}
