'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Armchair, Calendar, Check, ChevronDown, CircleHelp, Eye, EyeOff, Flag, Flower2, Grid3x3, Lightbulb, LoaderCircle, Mic, Monitor, Package, TriangleAlert, Users, X } from 'lucide-react';
import { photo, statusText } from '@/lib/format';
import { haptic, reducedMotion } from '@/lib/motion';
import { toast } from './toast';

export const Logo = ({ light }) => (
  <span className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight" style={{ fontStretch: '112%' }}>
    <span className={light ? 'rounded-md bg-white p-1' : ''}><img src="/logo-mark.png" alt="" width="30" height="27" /></span>ExpoLink
  </span>
);
function DateInput(props) {
  const ref = useRef(null);
  const open = () => { ref.current?.showPicker?.() ?? ref.current?.focus(); };
  return (
    <div className="control date-wrap">
      <input ref={ref} type="date" className="input date-input" {...props} onClick={open} />
      <Calendar size={20} className="control-icon" aria-hidden />
    </div>);
}
function PasswordInput({ type: _type, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="control password-wrap">
      <input type={show ? 'text' : 'password'} className="input password-input" {...props} />
      <button type="button" className="password-toggle press" aria-pressed={show} aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow((s) => !s)}>
        {show ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
      </button>
    </div>);
}
export const Field = ({ label, hint, children, ...props }) => (
  <label className="block min-w-0"><span className="mb-1 block font-medium">{label}</span>
    {children ?? (props.rows ? <textarea className="input" {...props} /> : props.type === 'date' ? <DateInput {...props} /> : props.type === 'password' ? <PasswordInput {...props} /> : <input className="input" {...props} />)}
    {hint && <span className="mt-1 block text-sm text-slate">{hint}</span>}</label>
);
// Themed choice list in a bottom sheet — stays inside the screen on phones (unlike native <select> menus).
export function Picker({ label, name, value, onChange, placeholder = 'Choose…', options, hint }) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);
  return (
    <div className="min-w-0">
      <span className="mb-1 block font-medium">{label}</span>
      {name && <input type="hidden" name={name} value={value} />}
      <button type="button" aria-haspopup="listbox" aria-expanded={open} className={`control input press flex w-full max-w-full min-w-0 items-center justify-between gap-3 text-left font-normal ${current ? '' : 'text-slate'}`} onClick={() => { setOpen(true); haptic(6); }}>
        <span className="min-w-0 truncate">{current?.label ?? placeholder}</span>
        <ChevronDown size={20} className="control-icon shrink-0" aria-hidden />
      </button>
      {hint && <span className="mt-1 block text-sm text-slate">{hint}</span>}
      {open && <Sheet title={label} bare onClose={() => setOpen(false)}>{(close) => (
        <ul className="no-bar -mx-1 max-h-[min(28rem,58dvh)] space-y-1 overflow-y-auto overscroll-y-contain" role="listbox" aria-label={label}>
          {options.map((o) => {
            const picked = value === o.value;
            return (
              <li key={o.value}>
                <button type="button" role="option" aria-selected={picked} className={`press flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${picked ? 'border-blue bg-hall' : 'border-transparent hover:bg-hall'}`} onClick={() => { onChange(o.value); close(); }}>
                  <span className="min-w-0 flex-1">{o.detail ? <><span className="block font-semibold leading-snug">{o.label}</span><span className="block text-sm text-slate">{o.detail}</span></> : <span className="block font-semibold leading-snug">{o.label}</span>}</span>
                  {picked && <Check size={20} className="mt-0.5 shrink-0 text-blue" aria-hidden />}
                </button>
              </li>);
          })}
        </ul>
      )}</Sheet>}
    </div>
  );
}
export const Submit = ({ busy, children, className = '', disabled, ...props }) => (
  <button className={`btn ${className}`} disabled={busy || disabled} {...props}>{busy && <LoaderCircle size={18} className="animate-spin" aria-hidden />}{children}</button>
);
export const ErrorNote = ({ children }) => (children ? <p role="alert" className="rounded-lg bg-[#fbe9ec] px-3 py-2 font-medium text-stop">{children}</p> : null);
export const Note = ({ children }) => <p className="rounded-lg bg-hall px-3 py-2">{children}</p>;

const tones = { go: 'bg-[#e1f5ec] text-go', wait: 'bg-[#fdf0dc] text-wait', stop: 'bg-[#fbe9ec] text-stop', info: 'bg-[#e4ecfe] text-[#174fcb]' };
const toneOf = { delivered: 'go', valid: 'go', approved: 'go', active: 'go', published: 'go', paid: 'go', awaiting_payment: 'wait', pending: 'wait', refund_due: 'wait', cancelled: 'stop', suspended: 'stop', blocked: 'stop' };
export const Status = ({ value }) => <span className={`inline-block whitespace-nowrap rounded px-2 py-0.5 text-sm font-semibold ${tones[toneOf[value] ?? 'info']}`}>{statusText[value] ?? value}</span>;

// One place decides what loading, failure and "nothing here" look like.
export function Load({ q, empty, children }) {
  if (q.error && !q.data) return <div className="space-y-3 py-6"><ErrorNote>{q.error.message}</ErrorNote><button className="btn btn-quiet" onClick={() => q.mutate()}>Try again</button></div>;
  if (!q.data) return <Skeleton />;
  if (empty && q.data.items?.length === 0) return empty;
  return children(q.data);
}
export const Skeleton = ({ rows = 3 }) => (
  <div role="status" className="space-y-3 py-4"><span className="sr-only">Loading</span>
    <div className="skeleton h-7 w-2/5" />{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-16" style={{ opacity: 1 - i * 0.22 }} />)}</div>
);
export const Empty = ({ title, children, href, action }) => (
  <div className="max-w-md py-10"><h2 className="text-xl">{title}</h2><p className="mt-2 text-slate">{children}</p>{href && <Link href={href} className="btn mt-5">{action}</Link>}</div>
);
export const Pager = ({ data, onPage }) => data.pages > 1 && (
  <nav className="mt-6 flex items-center gap-3" aria-label="Pages">
    <button className="btn btn-quiet btn-sm" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}>Previous</button>
    <span className="num text-slate">Page {data.page} of {data.pages}</span>
    <button className="btn btn-quiet btn-sm" disabled={data.page >= data.pages} onClick={() => onPage(data.page + 1)}>Next</button>
  </nav>
);
// A pop-up panel. On phones it rises from the bottom and can be swiped down to close.
// Children may be a function: it receives close(), which plays the closing animation first.
export function Sheet({ title, onClose, children, icon, bare, className = '' }) {
  const ref = useRef(null), drag = useRef(null);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); }, []);
  const close = useCallback(() => {
    const d = ref.current;
    if (!d?.open || d.dataset.leaving) return;
    d.dataset.leaving = '';
    setTimeout(() => d.close(), reducedMotion() ? 0 : 220);
  }, []);
  const down = (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('button, a, input, select, textarea')) return;
    drag.current = { y: e.clientY, dy: 0 }; e.currentTarget.setPointerCapture(e.pointerId); ref.current.style.transition = 'none';
  };
  const move = (e) => { const g = drag.current; if (!g) return; g.dy = Math.max(0, e.clientY - g.y); ref.current.style.transform = `translateY(${g.dy}px)`; };
  const up = () => { const g = drag.current, d = ref.current; drag.current = null; if (!g) return; d.style.transition = ''; d.style.transform = ''; if (g.dy > 90) close(); };
  return (
    <dialog ref={ref} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} aria-label={title} className={`sheet max-h-[90dvh] w-[min(36rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl bg-white p-5 text-left shadow-[0_30px_80px_-20px_rgb(18_20_58/.45)] sm:p-6 ${className}`}>
      <div className="touch-none select-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <span className="mx-auto -mt-1 mb-4 block h-1.5 w-11 rounded-full bg-line sm:hidden" aria-hidden />
        {bare ? <button type="button" aria-label="Close" className="absolute right-3 top-3 rounded-full p-2 text-slate hover:bg-hall" onClick={close}><X size={22} /></button>
          : <div className="mb-5 flex items-start justify-between gap-4"><div>{icon}<h2 className="text-xl">{title}</h2></div>
            <button type="button" aria-label="Close" className="-m-2 rounded-full p-2 text-slate hover:bg-hall" onClick={close}><X size={22} /></button></div>}
      </div>
      {typeof children === 'function' ? children(close) : children}
    </dialog>
  );
}
// Asks before anything risky. tone "stop" is for things that remove or cancel; "go" for things that only record.
export function Confirm({ label, title, children, className = 'btn btn-stop btn-sm', onConfirm, tone = 'stop', done }) {
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const Icon = tone === 'stop' ? TriangleAlert : CircleHelp;
  const icon = <span className={`pop mb-3 grid size-12 place-items-center rounded-full ${tone === 'stop' ? 'bg-[#fbe9ec] text-stop' : 'bg-[#e4ecfe] text-blue'}`}><Icon size={24} aria-hidden /></span>;
  return <>
    <button type="button" className={className} onClick={() => { setError(''); setOpen(true); haptic(8); }}>{label}</button>
    {open && <Sheet title={title} icon={icon} onClose={() => setOpen(false)}>{(close) => <>
      <p className="text-slate">{children}</p><div className="mt-4"><ErrorNote>{error}</ErrorNote></div>
      <div className="mt-6 grid gap-3 sm:flex sm:flex-row-reverse sm:justify-start">
        <Submit type="button" busy={busy} className={tone === 'stop' ? 'btn-danger' : ''} onClick={async () => {
          setBusy(true); setError('');
          try { await onConfirm(); if (done) toast(done, tone === 'stop' ? 'info' : 'go'); close(); } catch (e) { setError(e.message); }
          setBusy(false);
        }}>{label}</Submit>
        <button type="button" className="btn btn-quiet" onClick={close}>Go back</button></div></>}</Sheet>}
  </>;
}
const confetti = ['#2162ee', '#7431e0', '#3ddc97', '#ffb020', '#ff5f8a', '#4fc3ff'];
// The moment after something good happens: a tick draws itself and a burst of colour.
export function Success({ title, children, actions, onClose }) {
  useEffect(() => { haptic([18, 70, 28]); }, []);
  return <Sheet title={title} bare onClose={onClose}>{(close) => <div className="pb-1 pt-4 text-center">
    <div className="relative mx-auto size-24">
      {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, r = 70 + (i % 3) * 22; return <span key={i} className="confetti" style={{ background: confetti[i % confetti.length], '--x': `${Math.cos(a) * r}px`, '--y': `${Math.sin(a) * r}px`, '--r': `${i * 47}deg`, animationDelay: `${550 + (i % 4) * 30}ms` }} />; })}
      <svg viewBox="0 0 52 52" className="relative size-24" aria-hidden><circle cx="26" cy="26" r="24" fill="#e1f5ec" /><circle className="tick-ring" cx="26" cy="26" r="24" fill="none" stroke="#0b7a53" strokeWidth="3" strokeLinecap="round" transform="rotate(-90 26 26)" /><path className="tick-mark" d="M15 27l7 7 15-15" fill="none" stroke="#0b7a53" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </div>
    <h2 className="mt-5 text-2xl md:text-3xl" style={{ animation: 'rise .5s var(--ease-out) .35s both' }}>{title}</h2>
    <div className="mx-auto mt-2 max-w-sm text-slate" style={{ animation: 'rise .5s var(--ease-out) .45s both' }}>{children}</div>
    <div className="mt-7 grid gap-3" style={{ animation: 'rise .5s var(--ease-out) .55s both' }}>{actions(close)}</div>
  </div>}</Sheet>;
}
export function useDebounced(value, ms = 300) {
  const [v, set] = useState(value);
  useEffect(() => { const t = setTimeout(() => set(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

const icons = { carpets: Grid3x3, lighting: Lightbulb, sound: Mic, flowers: Flower2, furniture: Armchair, displays: Monitor, branding: Flag, staffing: Users };
const tints = { carpets: ['#dfe9ff', '#1d55d6'], lighting: ['#fff0cc', '#8a5a00'], sound: ['#ebe0ff', '#6426cb'], flowers: ['#ffe1ea', '#b02355'], furniture: ['#dcf3ea', '#0b6d4b'], displays: ['#dcf0fb', '#0c5f8a'], branding: ['#ffe5d9', '#a8400f'], staffing: ['#e6e8f7', '#383d78'] };
export const tint = (slug) => tints[slug] ?? tints.staffing;
export const CategoryIcon = ({ slug, ...p }) => { const I = icons[slug] ?? Package; return <I aria-hidden {...p} />; };
export function Picture({ image, category, alt = '', size = 44, className = '' }) {
  const [bg, fg] = tint(category);
  if (image) return <img src={photo(image)} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  return <div className={`grid place-items-center ${className}`} style={{ background: bg, color: fg }}><CategoryIcon slug={category} size={size} strokeWidth={1.5} /></div>;
}
