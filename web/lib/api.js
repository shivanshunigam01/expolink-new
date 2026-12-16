'use client';
import { useState } from 'react';
import useSWR from 'swr';

export async function api(method, path, body) {
  const form = body instanceof FormData;
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, headers: { 'x-expolink': '1', ...(body && !form && { 'content-type': 'application/json' }) },
      body: form ? body : body && JSON.stringify(body),
    });
  } catch { throw new Error('You appear to be offline. Check your connection and try again.'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'ExpoLink is not responding. Try again in a minute.'), { status: res.status });
  return data;
}

export const useGet = (path, options) => useSWR(path, (p) => api('GET', p), {
  keepPreviousData: true, shouldRetryOnError: (e) => !e.status || e.status >= 500, ...options,
});
export function useUser() {
  const { data, error, mutate } = useGet('/auth/me');
  return { user: data?.user ?? null, loading: !data && !error, error, setUser: (user) => mutate({ user }, { revalidate: false }) };
}

// Runs a save, tracking its busy state and the message to show when it fails.
export function useAction(fn) {
  const [state, set] = useState({ busy: false, error: '' });
  const run = async (...args) => {
    set({ busy: true, error: '' });
    try { const out = await fn(...args); set({ busy: false, error: '' }); return out; }
    catch (e) { set({ busy: false, error: e.message }); }
  };
  return { ...state, run };
}
export const formData = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };
// Only ever return to a page on this site.
export const safeNext = (next, fallback) => (next && /^\/(?![/\\])/.test(next) ? next : fallback);
export const homeFor = (role) => ({ vendor: '/vendor', admin: '/admin' }[role] ?? '/app');
