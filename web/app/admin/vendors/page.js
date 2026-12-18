'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Table, Tabs, Title, useRefreshBadges } from '@/components/panel';
import { toast } from '@/components/toast';
import { useStartParam } from '@/lib/motion';
import { Confirm, Empty, Field, Load, Pager, Status, useDebounced } from '@/components/ui';
import { api, useAction, useGet } from '@/lib/api';
import { kycLabel } from '@/lib/kyc';
import { longDate } from '@/lib/format';

const kycTone = (summary) => {
  if (summary?.missing) return 'bg-[#fdf0dc] text-wait';
  if (summary?.status === 'submitted') return 'bg-[#efe6fd] text-violet';
  if (summary?.status === 'verified') return 'bg-[#e1f5ec] text-go';
  if (summary?.status === 'rejected') return 'bg-[#fbe9ec] text-stop';
  return 'bg-hall text-slate';
};

export default function Vendors() {
  const [status, setStatus] = useState(''), [kyc, setKyc] = useState(''), [text, setText] = useState(''), [page, setPage] = useState(1), term = useDebounced(text);
  const q = useGet(`/admin/vendors?status=${status}&kyc=${kyc}&q=${encodeURIComponent(term)}&page=${page}`);
  const badges = useRefreshBadges(); useStartParam('status', setStatus); useStartParam('kyc', setKyc);
  const suspend = useAction(async (v) => { await api('POST', `/admin/vendors/${v._id}/status`, { status: 'suspended' }); await q.mutate(); badges(); toast(`${v.businessName} suspended`); });
  return <><Title sub="Approve new suppliers and keep an eye on the ones selling.">Vendors</Title><div className="mb-4 max-w-sm"><Field label="Search by business name" type="search" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} /></div>
    <Tabs label="Vendor status" value={status} onChange={(s) => { setStatus(s); setPage(1); }} options={[['', 'All'], ['pending', 'Waiting'], ['approved', 'Approved'], ['suspended', 'Suspended']]} />
    <Tabs label="KYC" value={kyc} onChange={(s) => { setKyc(s); setPage(1); }} options={[['', 'All KYC'], ['submitted', 'Needs review'], ['verified', 'Verified'], ['rejected', 'Rejected'], ['missing', 'KYC missing']]} />
    <Load q={q} empty={<Empty title="No vendors here">Businesses that sign up as vendors appear here for approval.</Empty>}>{(d) => <><Table head={['Business', 'Contact', 'Joined', 'Status', 'KYC', '']}>{d.items.map((v) => <tr key={v._id}><td className="max-w-72"><Link href={`/admin/vendors/${v._id}`} className="font-semibold link">{v.businessName}</Link><br /><span className="text-slate">{[v.city, v.description].filter(Boolean).join(': ')}</span></td><td>{v.user?.name}<br /><span className="text-slate">{v.user?.email}<br />{v.user?.phone}</span></td><td className="whitespace-nowrap">{longDate(v.createdAt)}</td><td><Status value={v.status} /></td><td><span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${kycTone(v.kycSummary)}`}>{kycLabel(v.kycSummary)}</span></td><td>{v.status === 'approved' ? <Confirm label="Suspend" title={`Suspend ${v.businessName}?`} done={`${v.businessName} suspended`} onConfirm={() => suspend.run(v)}>Their products are hidden until KYC is verified again.</Confirm> : <Link className="btn btn-sm" href={`/admin/vendors/${v._id}`}>Review</Link>}</td></tr>)}</Table><Pager data={d} onPage={setPage} /></>}</Load></>;
}