'use client';
import { useState } from 'react';
import { Table, Title } from '@/components/panel';
import { Empty, Field, Load, Pager, Status, useDebounced } from '@/components/ui';
import { useGet } from '@/lib/api';
import { dateTime, rupees } from '@/lib/format';

export default function Tickets() {
  const [expo, setExpo] = useState(''), [text, setText] = useState(''), [page, setPage] = useState(1), term = useDebounced(text);
  const expos = useGet('/admin/expos'), q = useGet(`/admin/tickets?expo=${expo}&q=${encodeURIComponent(term)}&page=${page}`);
  return <><Title sub="Every booked pass, and whether it has been used at the gate.">Tickets</Title><div className="mb-5 grid max-w-2xl gap-4 sm:grid-cols-2"><Field label="Search by name on ticket" type="search" value={text} onChange={(e) => { setText(e.target.value); setPage(1); }} /><Field label="Expo"><div className="select-wrap"><select className="input" value={expo} onChange={(e) => { setExpo(e.target.value); setPage(1); }}><option value="">All expos</option>{expos.data?.items.map((e) => <option key={e.id ?? e._id} value={e.id ?? e._id}>{e.title}</option>)}</select></div></Field></div>
    <Load q={q} empty={<Empty title="No tickets found">Booked tickets appear here.</Empty>}>{(d) => <><Table head={['Name on ticket', 'Expo', 'Ticket', 'Booked by', 'Status']}>{d.items.map((t) => <tr key={t._id}><td className="font-semibold">{t.attendeeName}</td><td>{t.expo?.title}</td><td>{t.typeName}<br /><span className="num text-slate">{t.price ? rupees(t.price) : 'Free'}</span></td><td>{t.user?.name}<br /><span className="text-slate">{t.user?.email}</span></td><td><Status value={t.status} />{t.checkedInAt && <span className="block text-sm text-slate">{dateTime(t.checkedInAt)}</span>}</td></tr>)}</Table><Pager data={d} onPage={setPage} /></>}</Load></>;
}
