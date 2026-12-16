'use client';
import { useSyncExternalStore } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { haptic } from '@/lib/motion';

// A small message at the top of the screen that confirms an action, then slides away.
let items = [];
const subs = new Set(), EMPTY = [];
const emit = () => subs.forEach((f) => f());
export function toast(text, tone = 'go') {
  const id = `${Date.now()}${Math.random()}`;
  items = [...items.slice(-2), { id, text, tone }]; emit();
  haptic(tone === 'stop' ? [30, 50, 30] : 12);
  setTimeout(() => { items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t)); emit(); }, 2800);
  setTimeout(() => { items = items.filter((t) => t.id !== id); emit(); }, 3100);
}
const look = { go: [CircleCheck, 'text-[#3ddc97]'], stop: [CircleAlert, 'text-[#ff7a8c]'], info: [Info, 'text-[#8fb0ff]'] };
export function Toaster() {
  const list = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => items, () => EMPTY);
  return <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-0 z-[90] flex flex-col items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+.75rem)]">
    {list.map((t) => { const [Icon, color] = look[t.tone] ?? look.info; return <p key={t.id} className={`toast ${t.leaving ? 'toast-out' : ''} flex max-w-md items-center gap-2.5 rounded-2xl bg-ink/95 px-4 py-3 font-semibold text-white shadow-[0_16px_40px_-12px_rgb(18_20_58/.6)] backdrop-blur`}><Icon size={20} className={`shrink-0 ${color}`} aria-hidden />{t.text}</p>; })}
  </div>;
}
