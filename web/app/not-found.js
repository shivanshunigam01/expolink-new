import Link from 'next/link';
export default function NotFound() {
  return <main className="mx-auto max-w-md px-5 py-24"><h1 className="text-3xl">This page does not exist</h1><p className="my-4 text-slate">The link may be old or mistyped.</p><Link className="btn" href="/app">Open ExpoLink</Link></main>;
}
