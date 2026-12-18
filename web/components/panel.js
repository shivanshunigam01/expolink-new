'use client';
import { Children, cloneElement, isValidElement, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Boxes, CalendarDays, ImagePlus, IndianRupee, LayoutDashboard, LoaderCircle, LogOut, Mail, MoreHorizontal, Package, ScanLine, Settings, ShieldCheck, Store, Ticket, UserRound, Users, X } from 'lucide-react';
import { api, useAction, useGet, useUser } from '@/lib/api';
import { longDate, photo, rupees } from '@/lib/format';
import { useCountUp } from '@/lib/motion';
import { Guard, useSignOut } from './auth';
import { Splash } from './splash';
import { toast } from './toast';
import { Confirm, ErrorNote, Logo, Sheet, Status, Submit } from './ui';

const adminPrimary = new Set(['/admin', '/admin/orders', '/admin/vendors', '/admin/gate']);

const icons = {
  '/admin': LayoutDashboard, '/admin/vendors': Store, '/admin/users': Users, '/admin/orders': Package, '/admin/expos': CalendarDays, '/admin/tickets': Ticket,
  '/admin/gate': ScanLine, '/admin/money': IndianRupee, '/admin/messages': Mail, '/admin/settings': Settings,
  '/vendor': LayoutDashboard, '/vendor/verify': ShieldCheck, '/vendor/orders': Package, '/vendor/products': Boxes, '/vendor/profile': Store, '/vendor/account': UserRound, '/app/account': UserRound,
};
// Admin counts that need a look, shown as badges in the menu. Refreshed every 30 seconds.
function useBadges(role) {
  const { data } = useGet(role === 'admin' ? '/admin/summary' : '/vendor/summary', { refreshInterval: 30_000 });
  if (!data) return {};
  return role === 'admin' ? { '/admin/vendors': data.pendingVendors, '/admin/money': data.refundsDue, '/admin/messages': data.messages, '/admin/orders': data.newOrders }
    : { '/vendor/orders': data.newOrders, ...(data.verifyBadge ? { '/vendor/verify': 1 } : {}) };
}
const Badge = ({ n, light }) => (n > 0 ? <span key={n} className={`pop num ml-auto min-w-6 rounded-full px-1.5 text-center text-xs font-bold leading-6 ${light ? 'bg-violet text-white' : 'bg-[#ff5f8a] text-white'}`}><span className="sr-only">, </span>{n > 99 ? '99+' : n}<span className="sr-only"> waiting</span></span> : null);

function AdminTabs({ path, links, signOut }) {
  const [more, setMore] = useState(false), badges = useBadges('admin');
  const root = '/admin';
  const on = (href) => (href === root ? path === root : path.startsWith(href));
  const primary = [['/admin', 'Home'], ['/admin/orders', 'Orders'], ['/admin/vendors', 'Vendors'], ['/admin/gate', 'Gate']];
  const moreActive2 = path.startsWith('/admin') && !primary.some(([h]) => on(h));
  let group;
  return (
    <>
      <nav className="glass fixed inset-x-0 bottom-0 z-10 border-t border-line/70 pb-safe lg:hidden" aria-label="Admin">
        <div className="flex">
          {primary.map(([href, label]) => {
            const active = on(href), Icon = icons[href] ?? LayoutDashboard;
            const badge = href === '/admin/orders' ? badges['/admin/orders'] : href === '/admin/vendors' ? badges['/admin/vendors'] : 0;
            return (
              <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`press relative flex min-h-15 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${active ? 'text-blue' : 'text-slate'}`}>
                <span className="relative grid place-items-center">
                  <span aria-hidden className={`absolute -inset-x-3.5 -inset-y-1 rounded-full bg-[#e4ecfe] transition-[opacity,transform] duration-300 [transition-timing-function:var(--ease-spring)] ${active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />
                  <Icon size={23} strokeWidth={active ? 2.4 : 1.9} className="relative" aria-hidden />
                  {badge > 0 && <span className="bump num absolute -right-2.5 -top-1.5 min-w-[1.1rem] rounded-full bg-violet px-1 text-center text-[.7rem] font-bold leading-[1.1rem] text-white shadow-[0_0_0_2px_white]"><span className="sr-only">waiting: </span>{badge > 9 ? '9+' : badge}</span>}
                </span>{label}
              </Link>);
          })}
          <button type="button" aria-current={moreActive2 ? 'page' : undefined} className={`press relative flex min-h-15 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${moreActive2 ? 'text-blue' : 'text-slate'}`} onClick={() => setMore(true)}>
            <span className="relative grid place-items-center">
              <span aria-hidden className={`absolute -inset-x-3.5 -inset-y-1 rounded-full bg-[#e4ecfe] transition-[opacity,transform] duration-300 [transition-timing-function:var(--ease-spring)] ${moreActive2 ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />
              <MoreHorizontal size={23} strokeWidth={moreActive2 ? 2.4 : 1.9} className="relative" aria-hidden />
            </span>More
          </button>
        </div>
      </nav>
      {more && <Sheet title="Admin menu" onClose={() => setMore(false)}>{(close) => <>
        <nav className="space-y-1">{links.filter(([href]) => !adminPrimary.has(href)).map(([href, label, section]) => {
          const heading = section && section !== group ? (group = section) : null;
          const active = href === '/admin' ? path === href : path.startsWith(href);
          return <div key={href}>
            {heading && <p className="mb-1 mt-4 px-1 text-[.7rem] font-bold uppercase tracking-[.14em] text-slate">{heading}</p>}
            <Link href={href} onClick={close} className={`press flex items-center gap-3 rounded-xl px-4 py-3 font-semibold ${active ? 'bg-hall text-blue' : 'hover:bg-hall'}`}>
              {(() => { const Icon = icons[href] ?? LayoutDashboard; return <Icon size={20} aria-hidden />; })()}{label}
              <Badge n={badges[href]} light={active} />
            </Link></div>;
        })}</nav>
        <button type="button" className="press mt-4 flex w-full items-center gap-3 rounded-xl px-4 py-3 font-semibold text-slate hover:bg-hall" onClick={() => { close(); signOut(); }}><LogOut size={20} aria-hidden />Sign out</button>
      </>}</Sheet>}
    </>);
}
function VendorTabs({ links, path }) {
  const root = links[0][0], badges = useBadges('vendor');
  const short = { '/vendor': 'Home', '/vendor/verify': 'Verify', '/vendor/profile': 'Shop' };
  const on = (href) => (href === root ? path === root : path.startsWith(href));
  return (
    <nav className="glass fixed inset-x-0 bottom-0 z-10 border-t border-line/70 pb-safe lg:hidden" aria-label="Vendor">
      <div className="flex">{links.map(([href, label]) => {
        const active = on(href), Icon = icons[href] ?? LayoutDashboard, name = short[href] ?? label;
        return (
          <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`press relative flex min-h-15 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${active ? 'text-blue' : 'text-slate'}`}>
            <span className="relative grid place-items-center">
              <span aria-hidden className={`absolute -inset-x-3.5 -inset-y-1 rounded-full bg-[#e4ecfe] transition-[opacity,transform] duration-300 [transition-timing-function:var(--ease-spring)] ${active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />
              <Icon size={23} strokeWidth={active ? 2.4 : 1.9} className="relative" aria-hidden />
              {(href === '/vendor/orders' || href === '/vendor/verify') && badges[href] > 0 && <span key={badges[href]} className="bump num absolute -right-2.5 -top-1.5 min-w-[1.1rem] rounded-full bg-violet px-1 text-center text-[.7rem] font-bold leading-[1.1rem] text-white shadow-[0_0_0_2px_white]"><span className="sr-only">{href === '/vendor/orders' ? 'new orders: ' : 'verify: '}</span>{badges[href] > 9 ? '9+' : badges[href]}</span>}
            </span>{name}
          </Link>);
      })}</div>
    </nav>);
}
function Menu({ role, links, path, signOut }) {
  const root = links[0][0], badges = useBadges(role), { user } = useUser(), active = useRef(null);
  // On phones the menu scrolls sideways: keep the current page in view.
  useEffect(() => { active.current?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [path]);
  let group;
  const mobile = role === 'vendor' || role === 'admin' ? 'hidden lg:flex' : 'flex';
  return <nav aria-label={role === 'admin' ? 'Admin' : 'Vendor'} className={`no-bar relative ${mobile} gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:px-0`}>
    {links.map(([href, label, section]) => {
      const on = href === root ? path === root : path.startsWith(href), Icon = icons[href] ?? LayoutDashboard;
      const heading = section && section !== group ? (group = section) : null;
      return <div key={href} className="contents">
        {heading && <p className="mb-1 mt-5 hidden px-3 text-[.7rem] font-bold uppercase tracking-[.14em] text-white/45 lg:block">{heading}</p>}
        <Link ref={on ? active : undefined} href={href} aria-current={on ? 'page' : undefined} className={`press flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 font-semibold transition-colors ${on ? 'bg-white text-ink shadow-[0_8px_24px_-10px_rgb(0_0_0/.6)]' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}>
          <Icon size={18} strokeWidth={on ? 2.4 : 2} aria-hidden />{label}<Badge n={badges[href]} light={on} /></Link></div>;
    })}
    <div className="mt-auto hidden border-t border-white/10 pt-4 lg:block">{user && <p className="truncate px-3 text-sm text-white/60">{user.name}</p>}
      <button className="press mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-semibold text-white/80 hover:bg-white/10 hover:text-white" onClick={signOut}><LogOut size={18} aria-hidden />Sign out</button></div>
  </nav>;
}
export function Panel({ role, links, children }) {
  const path = usePathname(), signOut = useSignOut(), vendor = role === 'vendor', admin = role === 'admin', appShell = vendor || admin;
  return <>{vendor && <Splash />}<Guard roles={[role]}><div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_1fr]">
    <header className={`relative z-10 overflow-hidden bg-ink pt-safe text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-4 ${appShell ? 'hidden lg:flex' : ''}`}>
      <span aria-hidden className="pointer-events-none absolute -left-24 -top-32 size-72 rounded-full bg-blue/35 blur-3xl" /><span aria-hidden className="pointer-events-none absolute -bottom-24 -right-28 hidden size-72 rounded-full bg-violet/30 blur-3xl lg:block" />
      <div className="relative flex items-center justify-between px-4 py-3 lg:px-2 lg:pb-4"><Link href={links[0][0]}><Logo light /></Link></div>
      <div className="contents lg:relative lg:flex lg:flex-1 lg:flex-col"><Menu role={role} links={links} path={path} signOut={signOut} /></div></header>
    {appShell && <>
      <header className="glass sticky top-0 z-10 border-b border-line/70 pt-safe lg:hidden"><div className="mx-auto flex h-14 max-w-6xl items-center px-4"><Link href={links[0][0]} aria-label={admin ? 'Admin home' : 'Vendor home'}><Logo /></Link></div></header>
      {vendor && <VendorTabs links={links} path={path} />}
      {admin && <AdminTabs path={path} links={links} signOut={signOut} />}
    </>}
    <main key={path} className={`page min-w-0 overflow-x-clip px-4 lg:max-w-none lg:px-10 lg:pt-10 ${appShell ? 'mx-auto max-w-6xl pb-28 pt-5 lg:mx-0 lg:pb-16 lg:pt-10' : 'max-w-6xl pb-16 pt-6'}`}>{children}</main></div></Guard></>;
}
export const Title = ({ children, action, sub }) => <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between"><div className="min-w-0"><h1 className="text-2xl md:text-3xl">{children}</h1>{sub && <p className="mt-1 text-slate">{sub}</p>}</div>{action && <div className="w-full shrink-0 sm:w-auto [&_.btn]:w-full sm:[&_.btn]:w-auto">{action}</div>}</div>;

// A number card. Numbers count up; pass money to show rupees.
export function Stat({ label, value, href, icon: Icon, money, tone }) {
  const n = useCountUp(value), shown = typeof value === 'number' ? (money ? rupees(n) : n.toLocaleString('en-IN')) : value;
  const strong = tone === 'brand';
  const body = <><span className="flex items-center justify-between gap-2"><span className={`text-sm font-semibold ${strong ? 'text-white/80' : 'text-slate'}`}>{label}</span>{Icon && <span className={`grid size-9 place-items-center rounded-xl ${strong ? 'bg-white/15' : 'bg-hall text-blue'}`}><Icon size={18} aria-hidden /></span>}</span>
    <span className="num mt-2 block text-2xl font-bold tracking-tight md:text-[1.7rem]">{shown}</span></>;
  const cls = `card block p-4 ${strong ? '!border-transparent bg-gradient-to-br from-blue to-violet text-white' : ''}`;
  return href ? <Link href={href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
export const Figures = ({ items }) => <div className="stagger grid grid-cols-2 gap-3 md:grid-cols-4">{items.map(([label, value, href, icon, money, tone]) => <Stat key={label} label={label} value={value} href={href} icon={icon} money={money} tone={tone} />)}</div>;
export const Tabs = ({ value, onChange, options, label }) => <div role="group" aria-label={label} className="h-scroll no-bar mb-5 w-full pb-1">{options.map(([id, name]) => <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`press min-h-10 whitespace-nowrap rounded-full px-4 font-semibold transition-colors ${value === id ? 'bg-ink text-white' : 'bg-hall hover:bg-[#dfe7fb]'}`}>{name}</button>)}</div>;
// On phones each row turns into a card, with the column headings as labels.
export const Table = ({ head, children }) => <div className="table-cards relative overflow-x-auto"><table className="table min-w-[42rem]"><thead><tr>{head.map((h) => <th key={h} scope="col">{h || <span className="sr-only">Actions</span>}</th>)}</tr></thead>
  <tbody className="stagger">{Children.map(children, (row) => (isValidElement(row) ? cloneElement(row, {}, Children.map(row.props.children, (cell, i) => (isValidElement(cell) ? cloneElement(cell, { 'data-label': head[i] ?? '' }) : cell))) : row))}</tbody></table></div>;
// Badge counts change after admin actions: refresh them straight away.
export const useRefreshBadges = (role = 'admin') => { const q = useGet(role === 'admin' ? '/admin/summary' : '/vendor/summary'); return () => q.mutate(); };

export function ImageInput({ label, scope, value, onChange, max = 1 }) {
  const config = useGet('/config');
  const add = useAction(async (file) => { const body = new FormData(); body.append('image', file); onChange([...value, (await api('POST', `/${scope}/uploads`, body)).url]); });
  return <div><p className="mb-1 font-medium">{label}</p><div className="flex flex-wrap gap-3">
    {value.map((src, i) => <div key={src} className="relative"><img src={photo(src, 200)} alt={`Photo ${i + 1}`} className="size-24 rounded-lg object-cover" /><button type="button" aria-label={`Remove photo ${i + 1}`} className="absolute -right-2 -top-2 rounded-full bg-ink p-1.5 text-white" onClick={() => onChange(value.filter((s) => s !== src))}><X size={14} /></button></div>)}
    {config.data?.uploads && value.length < max && <label className="grid size-24 cursor-pointer place-items-center rounded-lg border-2 border-dashed border-[#a9b1cf] text-sm font-semibold text-slate focus-within:border-blue">{add.busy ? <LoaderCircle className="animate-spin" aria-label="Uploading" /> : <span className="grid place-items-center gap-1"><ImagePlus aria-hidden />Add photo</span>}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={add.busy} onChange={(e) => { if (e.target.files[0]) add.run(e.target.files[0]); e.target.value = ''; }} /></label>}
  </div>{config.data && !config.data.uploads && <p className="text-sm text-slate">Photo upload is off until Cloudinary is connected.</p>}<div className="mt-2"><ErrorNote>{add.error}</ErrorNote></div></div>;
}

const next = { placed: ['accepted', 'Accept'], accepted: ['dispatched', 'Mark on the way'], dispatched: ['delivered', 'Mark delivered'] };
const moved = { accepted: 'accepted', dispatched: 'on the way', delivered: 'delivered' };
export function OrderCard({ order: o, scope, onChange }) {
  const id = o.id ?? o._id, badges = useRefreshBadges(scope);
  const move = useAction(async (status) => { await api('POST', `/${scope}/orders/${id}/status`, { status }); await onChange(); badges(); toast(`${o.number}: ${moved[status]}`); });
  const step = next[o.status], stoppable = ['placed', 'accepted', ...(scope === 'admin' ? ['dispatched'] : [])].includes(o.status);
  return <li className="py-5" style={{ animation: 'rise .45s var(--ease-out) both' }}><div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1"><h2 className="flex items-center gap-3 text-lg">{o.number} <Status value={o.status} /></h2><strong className="num text-lg">{rupees(o.total)}</strong></div>
    <div className="mt-3 grid gap-4 md:grid-cols-3"><div><ul>{o.items.map((i) => <li key={i.product}><span className="num font-semibold">{i.qty}</span> {i.unit}, {i.name}</li>)}</ul><p className="mt-1 text-sm text-slate">Commission {rupees(o.commission)} at {o.commissionPercent}%</p></div>
      <p>{o.delivery.expoName}<br />{o.delivery.hall && `Hall ${o.delivery.hall}, `}Stall {o.delivery.stall}<br /><strong className="font-semibold">{longDate(o.delivery.date)}</strong></p>
      <p>{o.delivery.contactName}<br /><a className="link" href={`tel:${o.delivery.phone.replace(/ /g, '')}`}>{o.delivery.phone}</a><br /><span className="text-slate">{scope === 'admin' ? `Vendor: ${o.vendor?.businessName}` : o.buyer?.company}</span><br /><Status value={o.paymentStatus} /> <span className="text-sm text-slate">{o.paymentMethod === 'cod' ? 'on delivery' : 'online'}</span></p></div>
    {o.delivery.notes && <p className="mt-2 max-w-prose rounded-lg bg-hall px-3 py-2">{o.delivery.notes}</p>}<div className="mt-2"><ErrorNote>{move.error}</ErrorNote></div>
    {(step || stoppable) && <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">{step && o.status !== 'awaiting_payment' && <Submit type="button" className="btn-sm w-full sm:w-auto" busy={move.busy} onClick={() => move.run(step[0])}>{step[1]}</Submit>}
      {stoppable && <Confirm label="Cancel order" title={`Cancel ${o.number}?`} done={`${o.number} cancelled`} onConfirm={async () => { await api('POST', `/${scope}/orders/${id}/status`, { status: 'cancelled' }); await onChange(); badges(); }}>The buyer will see it as cancelled and the stock goes back on sale.{o.paymentStatus === 'paid' && ' A refund will be due.'}</Confirm>}</div>}
  </li>;
}
