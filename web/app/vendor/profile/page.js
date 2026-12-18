'use client';
import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ImageInput, Title } from '@/components/panel';
import { ErrorNote, Field, Load, Submit } from '@/components/ui';
import { api, formData, useAction, useGet } from '@/lib/api';

function Form({ vendor: v, onSaved }) {
  const [logo, setLogo] = useState(v.logo ? [v.logo] : []), [saved, setSaved] = useState(false);
  const save = useAction(async (d) => { setSaved(false); await api('PUT', '/vendor/profile', { ...d, logo: logo[0] ?? '' }); await onSaved(); setSaved(true); });
  return <form className="mx-auto max-w-lg space-y-4" onSubmit={(e) => save.run(formData(e))}><Field label="Business name" name="businessName" required maxLength={120} defaultValue={v.businessName} /><Field label="City" name="city" required maxLength={80} defaultValue={v.city} /><Field label="About your business" name="description" rows={4} maxLength={1000} defaultValue={v.description} hint="Buyers see this on your shop page" /><ImageInput label="Logo" scope="vendor" value={logo} onChange={setLogo} /><ErrorNote>{save.error}</ErrorNote><div className="flex flex-col gap-3 sm:flex-row sm:items-center"><Submit busy={save.busy} className="w-full sm:w-auto">Save changes</Submit>{saved && <p role="status" className="font-semibold text-go">Changes saved</p>}</div></form>;
}
export default function Profile() {
  const q = useGet('/vendor/summary');
  return <><Title>Shop details</Title><Load q={q}>{(d) => <>
    {d.kycStatus === 'verified' && <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#e1f5ec] px-4 py-2 font-semibold text-go"><ShieldCheck size={18} aria-hidden />Verified business</p>}
    <Form vendor={d.vendor} onSaved={() => q.mutate()} />
  </>}</Load></>;
}
