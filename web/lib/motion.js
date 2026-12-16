'use client';
import { useEffect, useRef, useState } from 'react';

export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A short buzz for taps that matter. Android only: iPhones ignore web vibration.
export function haptic(pattern = 12) {
  try { if (!reducedMotion()) navigator.vibrate?.(pattern); } catch { /* not supported */ }
}

// Counts a number up to its value, and from the old value to the new one when it changes.
export function useCountUp(value, ms = 800) {
  const [shown, setShown] = useState(0), last = useRef(0);
  useEffect(() => {
    if (typeof value !== 'number' || reducedMotion()) { setShown(value); last.current = value; return; }
    const from = last.current, start = performance.now();
    let frame;
    const step = (now) => {
      const p = Math.min(1, (now - start) / ms), n = Math.round(from + (value - from) * (1 - (1 - p) ** 3));
      last.current = n; setShown(n);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, ms]);
  return shown;
}

// Reads a one-time flag such as ?placed=1, then drops it from the address so a refresh does not repeat it.
export function useFlag(name) {
  const [value, set] = useState(null);
  useEffect(() => {
    const url = new URL(window.location.href), v = url.searchParams.get(name);
    if (v === null) return;
    set(v); url.searchParams.delete(name);
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [name]);
  return [value, () => set(null)];
}

// The value of ?name= when the page first opens, for links that land on a filtered list.
export function useStartParam(name, apply) {
  const once = useRef(apply); once.current = apply;
  useEffect(() => { const v = new URLSearchParams(window.location.search).get(name); if (v !== null) once.current(v); }, [name]);
}
