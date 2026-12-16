'use client';
import { useState } from 'react';
import { Table, Tabs, Title, useRefreshBadges } from '@/components/panel';
import { toast } from '@/components/toast';
import { useStartParam } from '@/lib/motion';
import { Confirm, Empty, ErrorNote, Field, Load, Pager, Status, useDebounced } from '@/components/ui';
import { api, useAction, useGet } from '@/lib/api';
import { longDate } from '@/lib/format';

export default function Vendors() {
  const [status, setStatus] = useState(''), [text, setText] = useState(''), [page, setPage] = useState(1), term = useDebounced(text);
  const q = useGet(`/admin/vendors?status=${status}&q=${encodeURIComponent(term)}&page=${page}`);
  const badges = useRefreshBadges(); useStartParam('status', setStatus);
  const set = async (id, s) => { await api('POST', `/admin/vendors/${id}/status`, { status: s }); await q.mutate(); badges(); };
  const approve = useAction(async (v) => { await set(v._id, 'approved'); toast(`${v.businessName} approved. Their products are on sale.`); });
  return <><Title sub="Approve new suppliers and keep an eye on the ones selling.">Vendors</Title><div className="mb-4 max-w-sm"><Field label="Search by business name" type="search" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} /></div>
    <Tabs label="Vendor status" value={status} onChange={(s) => { setStatus(s); setPage(1); }} options={[['', 'All'], ['pending', 'Waiting'], ['approved', 'Approved'], ['suspended', 'Suspended']]} /><ErrorNote>{approve.error}</ErrorNote>
    <Load q={q} empty={<Empty title="No vendors here">Businesses that sign up as vendors appear here for approval.</Empty>}>{(d) => <><Table head={['Business', 'Contact', 'Joined', 'Status', '']}>{d.items.map((v) => <tr key={v._id}><td className="max-w-72"><strong className="font-semibold">{v.businessName}</strong><br /><span className="text-slate">{[v.city, v.description].filter(Boolean).join(': ')}</span></td><td>{v.user?.name}<br /><span className="text-slate">{v.user?.email}<br />{v.user?.phone}</span></td><td className="whitespace-nowrap">{longDate(v.createdAt)}</td><td><Status value={v.status} /></td><td>{v.status === 'approved' ? <Confirm label="Suspend" title={`Suspend ${v.businessName}?`} done={`${v.businessName} suspended`} onConfirm={() => set(v._id, 'suspended')}>Their products are hidden until you approve them again. Open orders stay open.</Confirm> : <button className="btn btn-sm" disabled={approve.busy} onClick={() => approve.run(v)}>Approve</button>}</td></tr>)}</Table><Pager data={d} onPage={setPage} /></>}</Load></>;
}
