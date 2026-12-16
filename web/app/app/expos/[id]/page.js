'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ErrorNote, Field, Load, Note, Picture, Submit } from '@/components/ui';
import { api, useAction, useGet, useUser } from '@/lib/api';
import { dateRange, inputDate, rupees } from '@/lib/format';

function Book({ expo }) {
  const router = useRouter(), { user } = useUser();
  const open = expo.ticketTypes.filter((t) => t.sold < t.quota);
  const [type, setType] = useState(open[0]?._id), [names, setNames] = useState(null);
  const people = names ?? [user?.name ?? ''];
  const chosen = expo.ticketTypes.find((t) => t._id === type), most = Math.min(10, chosen ? chosen.quota - chosen.sold : 1);
  const book = useAction(async (e) => {
    e.preventDefault();
    const { tickets } = await api('POST', '/tickets', { expo: expo._id, ticketType: type, attendees: people });
    // Free passes are ready at once, so they open with a success screen. Paid ones open on the payment step.
    router.push(chosen.price > 0 ? `/app/tickets/${tickets[0]}` : tickets.length === 1 ? `/app/tickets/${tickets[0]}?booked=1` : `/app/tickets?booked=${tickets.length}`);
  });
  if (expo.status === 'cancelled') return <ErrorNote>This expo was cancelled.</ErrorNote>;
  if (inputDate(expo.endDate) < inputDate()) return <Note>This expo has ended.</Note>;
  if (!expo.ticketTypes.length) return <Note>Tickets are not on sale yet.</Note>;
  if (!open.length) return <Note>All tickets are sold out.</Note>;
  return <form className="space-y-5" onSubmit={book.run}>
    <fieldset className="space-y-2"><legend className="mb-2 text-lg font-bold">Choose a ticket</legend>
      {expo.ticketTypes.map((t) => { const left = t.quota - t.sold; return <label key={t._id} className={`flex items-center gap-3 rounded-lg border border-line px-3 py-3 has-checked:border-blue has-checked:bg-hall ${left ? 'cursor-pointer' : 'opacity-60'}`}>
        <input type="radio" name="type" checked={type === t._id} disabled={!left} onChange={() => { setType(t._id); setNames(people.slice(0, left)); }} className="size-4 accent-blue" /><span className="flex-1 font-semibold">{t.name}{left < 50 && <span className="block text-sm font-normal text-slate">{left ? `${left} left` : 'Sold out'}</span>}</span><strong className="num">{t.price ? rupees(t.price) : 'Free'}</strong></label>; })}</fieldset>
    <div className="space-y-3">{people.map((n, i) => <div key={i} className="flex items-end gap-2"><div className="flex-1"><Field label={people.length > 1 ? `Name of person ${i + 1}` : 'Name on ticket'} required maxLength={80} value={n} onChange={(e) => setNames(people.map((v, j) => (j === i ? e.target.value : v)))} /></div>{people.length > 1 && <button type="button" className="btn btn-quiet" aria-label={`Remove person ${i + 1}`} onClick={() => setNames(people.filter((_, j) => j !== i))}>Remove</button>}</div>)}
      {people.length < most && <button type="button" className="link py-2" onClick={() => setNames([...people, ''])}>Add another person</button>}</div>
    <ErrorNote>{book.error}</ErrorNote>
    {user ? <Submit busy={book.busy} className="w-full">{chosen?.price ? `Book for ${rupees(chosen.price * people.length)}` : people.length > 1 ? `Book ${people.length} free tickets` : 'Book free ticket'}</Submit>
      : <Link className="btn w-full" href={`/login?next=/app/expos/${expo._id}`}>Sign in to book</Link>}
  </form>;
}
export default function Expo() {
  const q = useGet(`/expos/${useParams().id}`);
  return <Load q={q}>{({ item: e }) => <div className="grid gap-8 md:grid-cols-[1.3fr_1fr] md:gap-12">
    <div>{e.image && <Picture image={e.image} alt="" className="mb-5 aspect-video w-full rounded-xl" />}<h1 className="text-3xl md:text-4xl">{e.title}</h1><p className="mt-4 text-lg font-semibold">{dateRange(e.startDate, e.endDate)}</p><p className="text-lg text-slate">{e.venue}, {e.city}</p><p className="mt-5 max-w-prose whitespace-pre-line leading-relaxed">{e.description}</p></div>
    <Book expo={e} /></div>}</Load>;
}
