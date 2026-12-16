'use client';
import { useSyncExternalStore } from 'react';
import { api } from './api';

const KEY = 'expolink-cart', EMPTY = [];
const listeners = new Set();
let lines;
const read = () => {
  if (!lines) { try { lines = JSON.parse(localStorage.getItem(KEY)) ?? []; } catch { lines = []; } }
  return lines;
};
const write = (next) => {
  lines = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: the cart lasts until the tab closes */ }
  listeners.forEach((l) => l());
};
const subscribe = (l) => {
  const sync = (e) => { if (e.key === KEY) { lines = undefined; l(); } };
  listeners.add(l); window.addEventListener('storage', sync);
  return () => { listeners.delete(l); window.removeEventListener('storage', sync); };
};
const snapshot = (p) => ({ id: p._id, name: p.name, price: p.price, unit: p.unit, minQty: p.minQty, stock: p.stock, category: p.category, image: p.images?.[0], vendor: p.vendor.businessName });

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const cartTotal = (cart) => cart.reduce((n, l) => n + (l.gone ? 0 : l.price * l.qty), 0);
export function setQty(product, qty) {
  const line = product._id ? snapshot(product) : product;
  if (qty < line.minQty) return write(read().filter((l) => l.id !== line.id));
  const next = { ...line, qty: Math.min(qty, line.stock) };
  write(read().some((l) => l.id === line.id) ? read().map((l) => (l.id === line.id ? next : l)) : [...read(), next]);
}
export const clearCart = () => write([]);
// Prices and stock can change while a cart sits, so check before showing a total.
export async function refreshCart() {
  const fresh = await Promise.all(read().map(async (l) => {
    try { return snapshot((await api('GET', `/products/${l.id}`)).item); }
    catch (e) { return { id: l.id, gone: e.status === 404 }; }
  }));
  write(read().map((l) => {
    const next = { ...l, gone: false, ...fresh.find((x) => x.id === l.id) };
    if (next.stock < next.minQty) next.gone = true;
    else next.qty = Math.min(next.qty, next.stock);
    return next;
  }));
}
