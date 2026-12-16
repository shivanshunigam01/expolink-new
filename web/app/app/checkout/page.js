'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Guard } from '@/components/auth';
import { Empty, ErrorNote, Field, Load, Picker, Submit } from '@/components/ui';
import { api, formData, useAction, useGet, useUser } from '@/lib/api';
import { cartTotal, clearCart, refreshCart, useCart } from '@/lib/cart';
import { inputDate, rupees } from '@/lib/format';

function Checkout() {
  const cart = useCart(), router = useRouter(), { user } = useUser();
  const expos = useGet('/expos'), config = useGet('/config');
  const [expo, setExpo] = useState(''), [expoErr, setExpoErr] = useState(''), [leaving, setLeaving] = useState(false);
  useEffect(() => { refreshCart(); }, []);
  const place = useAction(async ({ paymentMethod, expo: id, ...d }) => {
    const chosen = expos.data?.items.find((e) => e._id === id);
    const res = await api('POST', '/orders', { items: cart.map((l) => ({ product: l.id, qty: l.qty })), paymentMethod, delivery: { ...d, ...(chosen && { expo: id, expoName: chosen.title }) } });
    setLeaving(true); clearCart();
    // Pay-on-delivery orders are confirmed now: open them with a success screen. Online ones still need paying.
    router.replace(res.payment ? `/app/orders/${res.orders[0]}` : res.orders.length === 1 ? `/app/orders/${res.orders[0]}?placed=1` : `/app/orders?placed=${res.orders.length}`);
  });
  if (leaving) return <p role="status">Opening your order</p>;
  if (!cart.length) return <Empty title="Your cart is empty" href="/app/market" action="Browse supplies">Add something before checking out.</Empty>;
  const radio = 'flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-3 has-checked:border-blue has-checked:bg-hall';
  return <div className="mx-auto min-w-0 max-w-2xl"><h1 className="mb-6 text-2xl md:text-3xl">Where should this go?</h1>
    <Load q={expos}>{({ items }) => <form className="min-w-0 space-y-5" onSubmit={(e) => { e.preventDefault(); if (!expo) { setExpoErr('Choose an expo'); return; } setExpoErr(''); place.run(formData(e)); }}>
      <div><Picker label="Expo" name="expo" value={expo} placeholder="Choose an expo" onChange={(v) => { setExpo(v); setExpoErr(''); }} options={[...items.map((e) => ({ value: e._id, label: e.title, detail: e.city })), { value: 'other', label: 'Another expo', detail: 'Not listed here' }]} /><ErrorNote>{expoErr}</ErrorNote></div>
      {expo === 'other' && <Field label="Expo name and venue" name="expoName" required maxLength={160} />}
      <div className="grid grid-cols-2 gap-4"><Field label="Hall (optional)" name="hall" maxLength={60} /><Field label="Stall number" name="stall" required maxLength={60} /></div>
      <Field label="Deliver on" name="date" type="date" required min={inputDate()} />
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Person at the stall" name="contactName" required maxLength={80} defaultValue={user.name} /><Field label="Their phone" name="phone" type="tel" required defaultValue={user.phone} /></div>
      <Field label="Notes for the vendor (optional)" name="notes" rows={3} maxLength={500} />
      <fieldset className="space-y-2"><legend className="mb-1 font-medium">Payment</legend>
        <label className={radio}><input type="radio" name="paymentMethod" value="cod" defaultChecked className="size-4 accent-blue" /><span className="font-semibold">Pay the vendor on delivery</span></label>
        {config.data?.onlinePayment && <label className={radio}><input type="radio" name="paymentMethod" value="online" className="size-4 accent-blue" /><span className="font-semibold">Pay online now<span className="block text-sm font-normal text-slate">{config.data.onlinePayment === 'test' ? 'Test mode, no real money' : 'UPI, cards and net banking'}</span></span></label>}</fieldset>
      <ErrorNote>{place.error}</ErrorNote>{cart.some((l) => l.gone) && <ErrorNote>Something in your cart is no longer available. Go back and remove it.</ErrorNote>}
      <Submit busy={place.busy} disabled={cart.some((l) => l.gone)} className="w-full">Place order for {rupees(cartTotal(cart))}</Submit></form>}</Load></div>;
}
export default function Page() { return <Guard roles={['exhibitor', 'visitor']}><Checkout /></Guard>; }
