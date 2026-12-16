import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import Contact from '@/components/contact';
import Stall from '@/components/stall';
import { CategoryIcon, Logo } from '@/components/ui';

const supplies = [['carpets', 'Carpets', 'and platforms'], ['lighting', 'Lighting', 'spots, tracks and floods'], ['sound', 'Sound', 'mics and speakers'], ['flowers', 'Flowers', 'and potted plants'], ['furniture', 'Furniture', 'counters, stools and tables'], ['displays', 'Displays', 'screens and lightboxes']];
const people = [
  ['exhibitor', 'Exhibitors', 'Compare vendors by price, put your whole stall in one cart, and have it delivered to your hall and stall number.', 'Furnish a stall'],
  ['vendor', 'Vendors', 'List what you rent or sell. Orders arrive with the hall, stall and date, and you move each one along as you go.', 'List your business'],
  ['visitor', 'Visitors', 'Find an upcoming expo, book tickets for your group, and walk in with a QR pass on your phone.', 'Create a visitor account'],
];
export default function Landing() {
  return <>
    <div className="bg-blue pt-safe text-white">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
        <Link href="/" aria-label="ExpoLink home"><Logo light /></Link>
        <nav className="flex items-center gap-1 font-semibold"><Link className="hidden px-3 py-2 sm:block" href="/app/expos">Expos</Link><Link className="px-3 py-2" href="/login">Sign in</Link></nav>
      </header>
      <main className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-4 lg:grid-cols-[1.05fr_1fr] lg:pb-20">
        <div>
          <h1 className="text-[clamp(2.6rem,5.2vw,4rem)] font-extrabold leading-[.98]">Bare stall to show ready, in a few taps.</h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed">ExpoLink connects exhibitors with suppliers for carpets, sound, lighting and flowers. Compare prices, order, and get it all delivered to your stall.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link href="/app/market" className="btn min-h-13 bg-white px-6 text-lg text-ink hover:!bg-hall">Browse supplies</Link><Link href="/register?role=vendor" className="btn min-h-13 bg-ink px-6 text-lg hover:!bg-[#23265a]">Sell on ExpoLink</Link></div>
        </div>
        <Stall />
      </main>
    </div>
    <section className="mx-auto max-w-6xl px-5 py-16 lg:py-24">
      <h2 className="mb-8 text-3xl sm:text-4xl">What you can order</h2>
      <ul className="grid sm:grid-cols-2 sm:gap-x-12">
        {supplies.map(([slug, name, more]) => <li key={slug} className="border-t-2 border-ink"><Link href={`/app/market?category=${slug}`} className="group flex items-center gap-4 py-4">
          <CategoryIcon slug={slug} size={28} strokeWidth={1.75} className="text-violet" /><span className="flex-1"><strong className="text-2xl" style={{ fontStretch: '115%' }}>{name}</strong> <span className="text-slate">{more}</span></span><ChevronRight aria-hidden className="group-hover:text-blue" /></Link></li>)}
      </ul>
    </section>
    <section className="bg-hall"><div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3 lg:py-24">
      {people.map(([role, title, body, action]) => <div key={role} className="flex flex-col items-start"><h2 className="text-2xl">{title}</h2><p className="mb-5 mt-3 max-w-sm leading-relaxed">{body}</p><Link className="link mt-auto py-2" href={`/register?role=${role}`}>{action}</Link></div>)}
    </div></section>
    <section id="contact" className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.4fr] lg:py-24">
      <div><h2 className="text-3xl sm:text-4xl">Talk to us</h2><p className="mt-4 max-w-sm leading-relaxed text-slate">Running an expo, supplying one, or need something you cannot find? Send a message.</p></div><Contact />
    </section>
    <footer className="bg-ink text-white"><div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10"><div><Logo light /><p className="mt-3">Find Exhibitors. Find Suppliers. Win Business.</p></div><nav className="flex flex-wrap gap-5 font-semibold"><Link href="/app/market">Supplies</Link><Link href="/app/expos">Expos</Link><Link href="/privacy">Privacy</Link><Link href="/login">Sign in</Link></nav></div></footer>
  </>;
}
