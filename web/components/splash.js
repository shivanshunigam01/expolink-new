'use client';
import { useEffect } from 'react';

// The brand screen shown once per visit on phones while the app starts. It is in the first
// HTML the server sends, so it covers loading. The root layout hides it at once on later pages.
export const SPLASH_KEY = 'expolink-splash';
export function Splash() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.splash === 'done') return;
    const t = setTimeout(() => { root.dataset.splash = 'done'; try { sessionStorage.setItem(SPLASH_KEY, '1'); } catch { /* storage blocked */ } }, 1300);
    return () => clearTimeout(t);
  }, []);
  return <div className="splash" aria-hidden="true">
    <span className="splash-mark"><img src="/logo-mark.png" alt="" width="66" height="60" /></span>
    <span className="splash-word">ExpoLink</span>
    <span className="splash-tag">Connect · Source · Grow</span>
    <span className="splash-bar" />
  </div>;
}
