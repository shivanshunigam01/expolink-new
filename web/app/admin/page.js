'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, CalendarPlus, CircleCheckBig, IndianRupee, Mail, Package, ReceiptIndianRupee, ScanLine, Sparkles, Store, Ticket, Undo2, Users } from 'lucide-react';
import { Figures, Title } from '@/components/panel';
import { Load, Status } from '@/components/ui';
import { useGet, useUser } from '@/lib/api';
import { dateRange, inputDate, longDate, rupees, shortDate } from '@/lib/format';

const hour = () => Number(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', hourCycle: 'h23' }));
const greeting = () => { const h = hour(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

function Sales({ days }) {
  const top = Math.max(...days.map((d) => d.total)), total = days.reduce((n, d) => n + d.total, 0), [picked, pick] = useState(null);
  if (!top) return <p className="py-10 text-center text-slate">No orders in the last 14 days.</p>;
  const shown = picked ?? days.length - 1;
  return <figure>
    <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="num text-2xl font-bold">{rupees(total)} <span className="text-base font-medium text-slate">in 14 days</span></p>
      <p className="num text-sm text-slate" aria-live="polite">{shortDate(days[shown].date)}: <strong className="text-ink">{rupees(days[shown].total)}</strong></p></div>
    <div className="mt-4 flex h-44 items-end gap-1 sm:gap-1.5" role="img" aria-label={days.filter((d) => d.total).map((d) => `${shortDate(d.date)} ${rupees(d.total)}`).join(', ')}>
      {days.map((d, i) => <button key={d.date} type="button" tabIndex={-1} aria-hidden onPointerEnter={() => pick(i)} onFocus={() => pick(i)} onClick={() => pick(i)} className="group flex h-full flex-1 items-end">
        <span className={`bar-grow w-full rounded-t-md bg-gradient-to-t transition-[filter,opacity] ${i === shown ? 'from-violet to-[#a77bff]' : 'from-blue to-[#6f97ff] opacity-80 group-hover:opacity-100'}`} style={{ height: `${(d.total / top) * 100}%`, minHeight: d.total ? 4 : 2, animationDelay: `${i * 35}ms`, ...(d.total ? {} : { background: 'var(--color-line)' }) }} /></button>)}</div>
    <figcaption className="num mt-2 flex justify-between text-xs text-slate"><span>{shortDate(days[0].date)}</span><span>Best day {rupees(top)}</span><span>Today</span></figcaption></figure>;
}
function Attention({ d }) {
  const items = [
    [d.pendingVendors, 'vendor waiting for approval', 'vendors waiting for approval', '/admin/vendors?status=pending', Store, 'bg-[#fdf0dc] text-wait'],
    [d.refundsDue, 'refund to make', 'refunds to make', '/admin/money#refunds', Undo2, 'bg-[#fbe9ec] text-stop'],
    [d.messages, 'unread message', 'unread messages', '/admin/messages', Mail, 'bg-[#e4ecfe] text-blue'],
    [d.newOrders, 'order not accepted yet', 'orders not accepted yet', '/admin/orders?status=placed', Package, 'bg-[#efe6fd] text-violet'],
  ].filter(([n]) => n);
  if (!items.length) return <div className="card flex items-center gap-3 p-4"><span className="grid size-10 place-items-center rounded-full bg-[#e1f5ec] text-go"><CircleCheckBig size={22} aria-hidden /></span><p><strong className="font-semibold">All caught up.</strong> <span className="text-slate">Nothing needs you right now.</span></p></div>;
  return <ul className="stagger grid gap-3 sm:grid-cols-2">{items.map(([n, one, many, href, Icon, tone]) => <li key={href}><Link href={href} className="card group flex items-center gap-3 p-4">
    <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={21} aria-hidden /></span>
    <span className="flex-1"><strong className="num block text-xl leading-tight">{n}</strong><span className="text-slate">{n === 1 ? one : many}</span></span>
    <ArrowRight size={20} className="text-slate transition-transform group-hover:translate-x-1" aria-hidden /></Link></li>)}</ul>;
}
function Upcoming() {
  const q = useGet('/admin/expos');
  return <Load q={q}>{({ items }) => { const next = items.filter((e) => e.status === 'published' && inputDate(e.endDate) >= inputDate()).sort((a, b) => new Date(a.startDate) - new Date(b.startDate)).slice(0, 3);
    if (!next.length) return <p className="text-slate">No published expos coming up. <Link className="link" href="/admin/expos?new=1">Add one</Link></p>;
    return <ul className="stagger space-y-4">{next.map((e) => { const sold = e.ticketTypes.reduce((n, t) => n + t.sold, 0), quota = e.ticketTypes.reduce((n, t) => n + t.quota, 0) || 1;
      return <li key={e._id}><p className="font-semibold leading-snug">{e.title}</p><p className="text-sm text-slate">{dateRange(e.startDate, e.endDate)}, {e.city}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-hall"><div className="fill-grow h-full rounded-full bg-gradient-to-r from-blue to-violet" style={{ width: `${Math.max(2, (sold / quota) * 100)}%` }} /></div>
        <p className="num mt-1 text-xs text-slate">{sold.toLocaleString('en-IN')} of {quota.toLocaleString('en-IN')} tickets booked</p></li>; })}</ul>; }}</Load>;
}
function Recent() {
  const q = useGet('/admin/orders?page=1');
  return <Load q={q}>{({ items }) => items.length ? <ul className="stagger divide-y divide-line">{items.slice(0, 5).map((o) => <li key={o._id} className="flex items-center gap-3 py-3">
    <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><strong className="font-semibold">{o.number}</strong><Status value={o.status} /></span>
      <span className="block truncate text-sm text-slate">{o.items.map((i) => i.name).join(', ')} · {o.vendor?.businessName}</span></span>
    <span className="text-right"><strong className="num block">{rupees(o.total)}</strong><span className="text-xs text-slate">{longDate(o.createdAt)}</span></span></li>)}</ul> : <p className="text-slate">No orders yet.</p>}</Load>;
}
const quick = [['/admin/expos?new=1', 'Add expo', CalendarPlus], ['/admin/gate', 'Open gate scanner', ScanLine], ['/admin/money#costs', 'Record a cost', ReceiptIndianRupee]];
export default function Overview() {
  const q = useGet('/admin/summary'), { user } = useUser();
  return <><Title sub={`${new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long' })}. Here is ExpoLink today.`}>{greeting()}{user ? `, ${user.name.split(' ')[0]}` : ''}</Title>
    <div className="h-scroll no-bar -mx-4 mb-8 px-4 pb-1">{quick.map(([href, label, Icon]) => <Link key={href} href={href} className="btn btn-quiet shrink-0 whitespace-nowrap"><Icon size={18} aria-hidden />{label}</Link>)}</div>
    <Load q={q}>{(d) => <div className="space-y-10">
      <section><h2 className="mb-3 flex items-center gap-2 text-lg"><Sparkles size={18} className="text-violet" aria-hidden />Needs your attention</h2><Attention d={d} /></section>
      <Figures items={[['Order sales', d.sales, '/admin/orders', IndianRupee, true, 'brand'], ['ExpoLink net', d.net, '/admin/money', ReceiptIndianRupee, true, 'brand'], ['Open orders', d.openOrders, '/admin/orders', Package], ['Tickets booked', d.ticketsSold, '/admin/tickets', Ticket],
        ['Users', d.users, '/admin/users', Users], ['Vendors', d.vendors, '/admin/vendors', Store], ['Orders', d.orders, '/admin/orders', Package], ['Upcoming expos', d.upcomingExpos, '/admin/expos', CalendarDays]]} />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card p-5"><h2 className="mb-3 text-lg">Order sales</h2><Sales days={d.days} /></section>
        <section className="card p-5"><div className="mb-4 flex items-baseline justify-between"><h2 className="text-lg">Upcoming expos</h2><Link className="link text-sm" href="/admin/expos">All expos</Link></div><Upcoming /></section></div>
      <section className="card p-5"><div className="mb-1 flex items-baseline justify-between"><h2 className="text-lg">Latest orders</h2><Link className="link text-sm" href="/admin/orders">All orders</Link></div><Recent /></section>
    </div>}</Load></>;
}
