import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { State } from '../../server/store.ts';

export type Data = State & { writer: 'claude' | 'rules' };
export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }
export async function call<T = { ok: true }>(path: string, body?: object): Promise<T> {
  let r: Response;
  try { r = await fetch('/api' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : undefined); } catch { throw new ApiError('No connection. Check your internet and try again.', 0); }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new ApiError(data?.error ?? 'Something went wrong. Try again.', r.status);
  return data as T;
}
export interface Desk { data: Data; reload: () => Promise<void>; act: <T>(work: () => Promise<T>, done?: string | ((r: T) => string)) => Promise<T | undefined>; busy: boolean }
export const DeskContext = createContext<Desk>(null!);
export const useDesk = () => useContext(DeskContext);

export function usePath() {
  const [path, set] = useState(location.pathname);
  useEffect(() => { const f = () => set(location.pathname); addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  return path;
}
export function go(to: string) { if (to !== location.pathname) history.pushState(null, '', to); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); }
export function useWidth() {
  const [w, set] = useState(0);
  const ref = useCallback((el: HTMLElement | null) => { if (!el) return; const ro = new ResizeObserver(() => set(el.clientWidth)); ro.observe(el); set(el.clientWidth); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}
