'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useSWRConfig } from 'swr';
import { api, formData, homeFor, safeNext, useAction, useUser } from '@/lib/api';
import { ErrorNote, Field, Logo, Skeleton, Submit } from './ui';

const roles = [['exhibitor', 'Exhibitor', 'I need supplies for a stall'], ['vendor', 'Vendor', 'I supply stalls and expos'], ['visitor', 'Visitor', 'I want expo tickets']];
function Form({ mode }) {
  const router = useRouter(), params = useSearchParams(), { mutate } = useSWRConfig();
  const next = params.get('next'), join = mode === 'register';
  const [role, setRole] = useState(() => params.get('role') ?? 'exhibitor');
  const submit = useAction(async ({ company, ...data }) => {
    const { user } = await api('POST', `/auth/${mode}`, { ...data, ...(company && { company }) });
    await mutate(() => true, undefined, { revalidate: false }); // nothing cached for a previous user survives
    await mutate('/auth/me', { user }, { revalidate: false });
    router.replace(safeNext(next, join && user.role === 'vendor' ? '/vendor/verify' : homeFor(user.role)));
  });
  return (
    <main className="mx-auto max-w-md px-5 py-8 pb-safe pt-safe">
      <Link href="/app" className="inline-block py-4"><Logo /></Link>
      <h1 className="mb-6 mt-6 text-3xl">{join ? 'Create your account' : 'Sign in'}</h1>
      <form className="space-y-4" onSubmit={(e) => submit.run(formData(e))}>
        {join && <fieldset className="space-y-2"><legend className="mb-1 font-medium">I am joining as</legend>
          {roles.map(([id, name, why]) => <label key={id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 has-checked:border-blue has-checked:bg-hall">
            <input type="radio" name="role" value={id} required checked={role === id} onChange={() => setRole(id)} className="size-4 accent-blue" /><span><strong className="font-semibold">{name}</strong><span className="block text-sm text-slate">{why}</span></span></label>)}</fieldset>}
        {join && <><Field label="Full name" name="name" required maxLength={80} autoComplete="name" />{role === 'vendor' && <Field label="Business name" name="company" required maxLength={120} autoComplete="organization" hint="Shown on your vendor profile" />}<Field label="Phone" name="phone" type="tel" required autoComplete="tel" /></>}
        <Field label="Email" name="email" type="email" required autoComplete="email" />
        <Field label="Password" name="password" type="password" required minLength={join ? 8 : undefined} autoComplete={join ? 'new-password' : 'current-password'} hint={join ? 'At least 8 characters' : undefined} />
        <ErrorNote>{submit.error}</ErrorNote>
        <Submit busy={submit.busy} className="w-full">{join ? 'Create account' : 'Sign in'}</Submit>
      </form>
      <p className="mt-6">{join ? 'Already have an account? ' : 'New to ExpoLink? '}<Link className="link" href={`${join ? '/login' : '/register'}${next ? `?next=${encodeURIComponent(next)}` : ''}`}>{join ? 'Sign in' : 'Create an account'}</Link></p>
      <p className="mt-4 text-sm text-slate">By continuing you agree to our <Link className="link" href="/privacy">Privacy Policy</Link>.</p>
    </main>
  );
}
export const AuthPage = ({ mode }) => <Suspense><Form mode={mode} /></Suspense>;

// The API enforces access; this only sends people to the right screen.
export function Guard({ roles: allowed, children }) {
  const { user, loading, error } = useUser(), router = useRouter(), path = usePathname();
  const ok = user && (!allowed || allowed.includes(user.role));
  useEffect(() => {
    if (loading || error || ok) return;
    router.replace(user ? homeFor(user.role) : `/login?next=${encodeURIComponent(path)}`);
  }, [loading, error, ok, user, router, path]);
  if (error) return <div className="p-5"><ErrorNote>{error.message}</ErrorNote></div>;
  return ok ? children : <div className="p-5"><Skeleton /></div>;
}
export function useSignOut() {
  const { mutate } = useSWRConfig();
  return async () => { await api('POST', '/auth/logout'); await mutate('/auth/me', { user: null }, { revalidate: false }); window.location.assign('/app'); };
}
