'use client';
import { useState } from 'react';
import { Table, Tabs, Title } from '@/components/panel';
import { toast } from '@/components/toast';
import { useStartParam } from '@/lib/motion';
import { Confirm, Empty, ErrorNote, Field, Load, Pager, Status, useDebounced } from '@/components/ui';
import { api, useAction, useGet } from '@/lib/api';
import { longDate } from '@/lib/format';

export default function Users() {
  const [role, setRole] = useState(''), [text, setText] = useState(''), [page, setPage] = useState(1), term = useDebounced(text);
  const q = useGet(`/admin/users?role=${role}&q=${encodeURIComponent(term)}&page=${page}`);
  const set = async (id, status) => { await api('POST', `/admin/users/${id}/status`, { status }); await q.mutate(); }, unblock = useAction(async (u) => { await set(u._id, 'active'); toast(`${u.name} can sign in again`); });
  useStartParam('role', setRole);
  return <><Title sub="Everyone with an ExpoLink account.">Users</Title><div className="mb-4 max-w-sm"><Field label="Search name, email, phone or company" type="search" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} /></div>
    <Tabs label="Account type" value={role} onChange={(r) => { setRole(r); setPage(1); }} options={[['', 'All'], ['exhibitor', 'Exhibitors'], ['vendor', 'Vendors'], ['visitor', 'Visitors'], ['admin', 'Admins']]} /><ErrorNote>{unblock.error}</ErrorNote>
    <Load q={q} empty={<Empty title="No users found">Try another name or account type.</Empty>}>{(d) => <><Table head={['Name', 'Contact', 'Type', 'Joined', 'Status', '']}>{d.items.map((u) => <tr key={u._id}><td><strong className="font-semibold">{u.name}</strong><br /><span className="text-slate">{u.company}</span></td><td>{u.email}<br /><span className="text-slate">{u.phone}</span></td><td className="capitalize">{u.role}</td><td className="whitespace-nowrap">{longDate(u.createdAt)}</td><td><Status value={u.status} /></td><td>{u.role === 'admin' ? null : u.status === 'active' ? <Confirm label="Block" title={`Block ${u.name}?`} done={`${u.name} blocked`} onConfirm={() => set(u._id, 'blocked')}>They are signed out at once and cannot sign in until you unblock them.{u.role === 'vendor' && ' To hide their products too, suspend them under Vendors.'}</Confirm> : <button className="btn btn-quiet btn-sm" disabled={unblock.busy} onClick={() => unblock.run(u)}>Unblock</button>}</td></tr>)}</Table><Pager data={d} onPage={setPage} /></>}</Load></>;
}
