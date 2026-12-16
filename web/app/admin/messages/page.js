'use client';
import { useState } from 'react';
import { Title, useRefreshBadges } from '@/components/panel';
import { toast } from '@/components/toast';
import { Empty, ErrorNote, Load, Pager } from '@/components/ui';
import { api, useAction, useGet } from '@/lib/api';
import { dateTime } from '@/lib/format';

export default function Messages() {
  const [page, setPage] = useState(1), q = useGet(`/admin/messages?page=${page}`), badges = useRefreshBadges(), done = useAction(async (m) => { await api('POST', `/admin/messages/${m._id}/handled`, {}); await q.mutate(); badges(); toast(`Message from ${m.name} handled`); });
  return <><Title sub="Sent from the contact form on the website.">Messages</Title><ErrorNote>{done.error}</ErrorNote><Load q={q} empty={<Empty title="No messages yet">Messages from the website contact form arrive here.</Empty>}>{(d) => <><ul className="stagger max-w-3xl space-y-3">{d.items.map((m) => <li key={m._id} className={`card p-4 ${m.handled ? 'text-slate' : 'border-l-4 !border-l-blue'}`}><p className="flex items-center gap-2">{!m.handled && <span className="size-2 rounded-full bg-blue" aria-label="Unread" />}<strong className="font-semibold">{m.name}</strong><span className="text-sm text-slate">{dateTime(m.createdAt)}</span></p><p><a className="link" href={`mailto:${m.email}`}>{m.email}</a> {m.phone}</p><p className="my-2 whitespace-pre-line break-words">{m.message}</p>{m.handled ? <span>Handled</span> : <button className="btn btn-quiet btn-sm" disabled={done.busy} onClick={() => done.run(m)}>Mark as handled</button>}</li>)}</ul><Pager data={d} onPage={setPage} /></>}</Load></>;
}
