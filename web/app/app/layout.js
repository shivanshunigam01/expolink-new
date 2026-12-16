'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { House, ShoppingCart, Store, Ticket, UserRound } from 'lucide-react';
import { Splash } from '@/components/splash';
import { Logo } from '@/components/ui';
import { useCart } from '@/lib/cart';

const tabs = [['/app', 'Home', House], ['/app/market', 'Supplies', Store], ['/app/cart', 'Cart', ShoppingCart], ['/app/tickets', 'Tickets', Ticket], ['/app/account', 'Account', UserRound]];
const owns = { '/app': ['/app/expos'], '/app/market': ['/app/product', '/app/vendors'], '/app/cart': ['/app/checkout'], '/app/account': ['/app/orders'] };

export default function AppLayout({ children }) {
  const path = usePathname(), cart = useCart();
  const link = ([href, label, Icon], mobile) => {
    const active = path === href || (href !== '/app' && path.startsWith(href)) || owns[href]?.some((p) => path.startsWith(p));
    return (
      <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`press relative flex items-center justify-center gap-2 font-semibold transition-colors ${active ? 'text-blue' : 'text-slate'} ${mobile ? 'min-h-15 flex-1 flex-col !gap-0.5 text-xs' : `rounded-lg px-3 py-2 ${active ? 'bg-hall' : 'hover:bg-hall'}`}`}>
        <span className="relative grid place-items-center">{mobile && <span aria-hidden className={`absolute -inset-x-3.5 -inset-y-1 rounded-full bg-[#e4ecfe] transition-[opacity,transform] duration-300 [transition-timing-function:var(--ease-spring)] ${active ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`} />}<Icon size={mobile ? 23 : 19} strokeWidth={active ? 2.4 : 1.9} className="relative" aria-hidden />
          {href === '/app/cart' && cart.length > 0 && <span key={cart.length} className="bump num absolute -right-2.5 -top-1.5 min-w-[1.1rem] rounded-full bg-violet px-1 text-center text-[.7rem] font-bold leading-[1.1rem] text-white shadow-[0_0_0_2px_white]"><span className="sr-only">items: </span>{cart.length}</span>}</span>{label}
      </Link>);
  };
  return <><Splash />
    <header className="glass sticky top-0 z-10 border-b border-line/70 pt-safe"><div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 md:h-16"><Link href="/app" aria-label="ExpoLink home"><Logo /></Link><nav className="hidden gap-1 md:flex" aria-label="Main">{tabs.map((t) => link(t))}</nav></div></header>
    <main key={path} className="page mx-auto min-w-0 max-w-6xl overflow-x-clip px-4 pb-28 pt-5 md:pb-16 md:pt-8">{children}</main>
    <nav className="glass fixed inset-x-0 bottom-0 z-10 border-t border-line/70 pb-safe md:hidden" aria-label="Main"><div className="flex">{tabs.map((t) => link(t, true))}</div></nav>
  </>;
}
