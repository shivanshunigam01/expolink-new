'use client';
import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { rupees } from '@/lib/format';

// Isometric 3 × 3 m stall: x runs right, y runs left, z is height, all in metres.
const at = (x, y, z = 0) => [250 + (x - y) * 72, 205 + (x + y) * 37 - z * 72].map((n) => +n.toFixed(2));
const poly = (...pts) => pts.map((p) => at(...p).join()).join(' ');
function Box({ x, y, z = 0, w, d, h, c }) {
  const X = x + w, Y = y + d, Z = z + h;
  return <><polygon points={poly([x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z])} fill={c[1]} /><polygon points={poly([X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z])} fill={c[2]} /><polygon points={poly([x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z])} fill={c[0]} /></>;
}
const dark = ['#3b3f78', '#23265a', '#181a45'], white = ['#fff', '#e6ebfb', '#cfd8f4'];
function Plant({ x, y }) {
  const [a, b] = at(x, y, .35);
  return <><Box x={x - .14} y={y - .14} w={.28} d={.28} h={.35} c={white} />{[-46, -22, 0, 22, 46].map((r) => <ellipse key={r} cx={a} cy={b - 26} rx="7" ry="27" fill={r % 44 ? '#14915f' : '#1fb277'} transform={`rotate(${r} ${a} ${b})`} />)}{[[-15, -38], [13, -44], [1, -56]].map(([p, q]) => <circle key={p} cx={a + p} cy={b + q} r="6" fill="#ff6b94" />)}</>;
}
const Speaker = ({ x, y }) => { const [a, b] = at(x + .15, y + .3, 1.12); return <><Box x={x + .12} y={y + .12} w={.06} d={.06} h={.8} c={dark} /><Box x={x} y={y} z={.8} w={.3} d={.3} h={.62} c={dark} /><circle cx={a} cy={b} r="6" fill="#8b91d6" /></>; };

const items = [
  { id: 'carpet', name: 'Carpet, 100 sq ft', price: 1400, art: <polygon points={poly([0, 0], [3, 0], [3, 3], [0, 3])} fill="#7431e0" /> },
  { id: 'display', name: '55-inch display', price: 3200, art: <><polygon points={poly([.8, 0, .95], [2.2, 0, .95], [2.2, 0, 1.75], [.8, 0, 1.75])} fill="#12143a" /><polygon points={poly([.86, 0, 1], [2.14, 0, 1], [2.14, 0, 1.7], [.86, 0, 1.7])} fill="#5fd0ff" /></> },
  { id: 'lights', name: 'Spotlights, 4', price: 1400, art: [.4, 1.1, 1.8, 2.5].map((x) => { const [a, b] = at(x, .05, 2.25), l = at(x - .28, 0, .9), r = at(x + .28, 0, .9); return <g key={x}><polygon points={`${a},${b} ${l} ${r}`} fill="#ffe48a" opacity=".5" /><circle cx={a} cy={b} r="6" fill="#ffd23f" stroke="#12143a" strokeWidth="2" /></g>; }) },
  { id: 'sound', name: 'Speaker pair', price: 2800, art: <><Speaker x={2.55} y={.15} /><Speaker x={.15} y={2.4} /></> },
  { id: 'flowers', name: 'Potted flowers, 2', price: 560, art: <><Plant x={.45} y={.5} /><Plant x={2.7} y={1.25} /></> },
  { id: 'counter', name: 'Reception counter', price: 2400, art: <><Box x={1} y={1.75} w={1.4} d={.5} h={.85} c={white} /><polygon points={poly([1.15, 2.25, .2], [2.25, 2.25, .2], [2.25, 2.25, .68], [1.15, 2.25, .68])} fill="#2162ee" /></> },
];

export default function Stall() {
  const [on, setOn] = useState(['carpet', 'lights', 'counter']);
  const toggle = (id) => setOn((s) => (s.includes(id) ? s.filter((i) => i !== id) : [...s, id]));
  const chosen = items.filter((i) => on.includes(i.id));
  const [tx, ty] = at(0, 2.78, 1.72);
  return (
    <div>
      <svg viewBox="20 28 460 412" className="mx-auto w-full max-w-[25rem]" role="img" aria-label={`An expo stall with ${chosen.map((i) => i.name).join(', ') || 'nothing in it yet'}`}>
        <polygon points={poly([-.12, -.12, -.12], [3.12, -.12, -.12], [3.12, 3.12, -.12], [-.12, 3.12, -.12])} fill="#12143a" opacity=".22" transform="translate(0 12)" />
        <Box x={0} y={0} z={-.1} w={3} d={3} h={.1} c={['#f4f7ff', '#cdd7f6', '#b4c2ee']} />
        {on.includes('carpet') && <g className="drop">{items[0].art}</g>}
        <polygon points={poly([0, 0], [0, 3], [0, 3, 2.3], [0, 0, 2.3])} fill="#e3eafc" /><polygon points={poly([0, 0], [3, 0], [3, 0, 2.3], [0, 0, 2.3])} fill="#fff" />
        {[1, 2].map((n) => <g key={n} stroke="#c4cfef" strokeWidth="2"><polyline points={poly([0, n], [0, n, 2.3])} /><polyline points={poly([n, 0], [n, 0, 2.3])} /></g>)}
        <text transform={`matrix(1 -.514 0 1 ${tx} ${ty})`} fontSize="27" fontWeight="800" fill="#12143a" style={{ fontStretch: '115%' }}>Your stall</text>
        {chosen.filter((i) => i.id !== 'carpet').map((i) => <g key={i.id} className="drop">{i.art}</g>)}
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {items.map((i) => { const active = on.includes(i.id); return (
          <button key={i.id} type="button" aria-pressed={active} onClick={() => toggle(i.id)} className={`flex min-h-12 items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[.95rem] font-semibold leading-tight ${active ? 'bg-white text-ink' : 'bg-white/15 text-white hover:bg-white/25'}`}>
            {i.name}{active ? <Check size={18} className="shrink-0 text-blue" aria-hidden /> : <Plus size={18} className="shrink-0" aria-hidden />}
          </button>); })}
      </div>
      <p className="mt-3 flex items-baseline justify-between text-white" aria-live="polite"><span>Estimate at sample prices</span><strong className="num text-2xl">{rupees(chosen.reduce((n, i) => n + i.price, 0))}</strong></p>
    </div>
  );
}
