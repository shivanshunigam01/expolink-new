'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useSignOut } from '@/components/auth';
import { ErrorNote, Field, Sheet, Submit } from '@/components/ui';
import { api, formData, homeFor, useAction, useUser } from '@/lib/api';

function Profile({ user, setUser, done }) {
  const save = useAction(async (d) => { setUser((await api('PATCH', '/auth/me', d)).user); done(); });
  return <form className="space-y-4" onSubmit={(e) => save.run(formData(e))}><Field label="Full name" name="name" required maxLength={80} defaultValue={user.name} /><Field label="Phone" name="phone" type="tel" required defaultValue={user.phone} /><Field label="Business name" name="company" maxLength={120} defaultValue={user.company} /><ErrorNote>{save.error}</ErrorNote><Submit busy={save.busy}>Save changes</Submit></form>;
}
function Password({ done }) {
  const save = useAction(async (d) => { await api('POST', '/auth/password', d); done(); });
  return <form className="space-y-4" onSubmit={(e) => save.run(formData(e))}><Field label="Current password" name="current" type="password" required autoComplete="current-password" /><Field label="New password" name="next" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters. Other devices will be signed out." /><ErrorNote>{save.error}</ErrorNote><Submit busy={save.busy}>Change password</Submit></form>;
}
function Remove() {
  const go = useAction(async (d) => { await api('POST', '/auth/delete-account', d); window.location.assign('/app'); });
  return <form className="space-y-4" onSubmit={(e) => go.run(formData(e))}><p>Your name, email and phone will be erased and you will lose access to your tickets. This cannot be undone.</p><Field label="Your password" name="password" type="password" required autoComplete="current-password" /><ErrorNote>{go.error}</ErrorNote><Submit busy={go.busy} className="btn-stop">Delete account</Submit></form>;
}
export default function Account() {
  const { user, loading, setUser } = useUser(), signOut = useSignOut(), [sheet, setSheet] = useState('');
  if (loading) return <p role="status">Loading</p>;
  if (!user) return <div className="max-w-md"><h1 className="text-2xl md:text-3xl">Your account</h1><p className="my-4 text-slate">Sign in to place orders, book tickets and track deliveries.</p><div className="flex gap-3"><Link className="btn" href="/login">Sign in</Link><Link className="btn btn-quiet" href="/register">Create account</Link></div><p className="mt-6 text-sm text-slate"><Link className="link" href="/privacy">Privacy Policy</Link></p></div>;
  const row = 'flex w-full items-center justify-between py-4 text-left font-semibold', close = () => setSheet('');
  return <div className="max-w-xl"><h1 className="text-2xl md:text-3xl">{user.name}</h1><p className="mt-1 text-slate">{user.email}</p>
    <ul className="mt-6 divide-y divide-line border-y border-line">
      {homeFor(user.role) !== '/app' && <li><Link className={row} href={homeFor(user.role)}>{user.role === 'admin' ? 'Admin panel' : 'Vendor dashboard'}<ChevronRight aria-hidden /></Link></li>}
      <li><Link className={row} href="/app/orders">Your orders<ChevronRight aria-hidden /></Link></li>
      <li><button className={row} onClick={() => setSheet('profile')}>Edit details<ChevronRight aria-hidden /></button></li><li><button className={row} onClick={() => setSheet('password')}>Change password<ChevronRight aria-hidden /></button></li></ul>
    <div className="mt-6 flex flex-wrap gap-3"><button className="btn btn-quiet" onClick={signOut}>Sign out</button>{user.role !== 'admin' && <button className="btn bg-white !text-stop" onClick={() => setSheet('delete')}>Delete account</button>}</div>
    <p className="mt-6 text-sm text-slate"><Link className="link" href="/privacy">Privacy Policy</Link></p>
    {sheet === 'profile' && <Sheet title="Edit details" onClose={close}><Profile user={user} setUser={setUser} done={close} /></Sheet>}
    {sheet === 'password' && <Sheet title="Change password" onClose={close}><Password done={close} /></Sheet>}
    {sheet === 'delete' && <Sheet title="Delete your account?" onClose={close}><Remove /></Sheet>}
  </div>;
}
