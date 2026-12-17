import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { describe } from './api';

export type Remote<T> = { data: T | null; at: number | null; loading: boolean; error: string | null };

const blank: Remote<any> = { data: null, at: null, loading: false, error: null };
const entries = new Map<string, Remote<any>>();
const versions = new Map<string, number>();
const inflight = new Map<string, Promise<void>>();
const hydrated = new Map<string, Promise<void>>();
const mounted = new Map<string, () => Promise<unknown>>();
const listeners = new Set<() => void>();

const storageKey = (key: string) => `pb.remote.${key}`;
const get = (key: string) => entries.get(key) ?? blank;

const set = (key: string, change: Partial<Remote<any>>) => {
  entries.set(key, { ...get(key), ...change });
  listeners.forEach((l) => l());
};

const keep = (key: string) => {
  const { data, at } = get(key);
  AsyncStorage.setItem(storageKey(key), JSON.stringify({ data, at })).catch(() => {});
};

const hydrate = (key: string) => {
  let p = hydrated.get(key);
  if (!p) {
    p = AsyncStorage.getItem(storageKey(key))
      .then((raw) => {
        if (raw && get(key).at == null) set(key, JSON.parse(raw));
      })
      .catch(() => {});
    hydrated.set(key, p);
  }
  return p;
};

export function refreshRemote(key: string, fetcher: () => Promise<unknown>): Promise<void> {
  const current = inflight.get(key);
  if (current) return current;
  const run = (async () => {
    await hydrate(key);
    set(key, { loading: true });
    try {
      for (let tries = 0; tries < 3; tries += 1) {
        const before = versions.get(key) ?? 0;
        const data = await fetcher();
        if ((versions.get(key) ?? 0) !== before) continue;
        set(key, { data, at: Date.now(), loading: false, error: null });
        keep(key);
        return;
      }
      set(key, { loading: false });
    } catch (e) {
      set(key, { loading: false, error: describe(e) });
    }
  })().finally(() => inflight.delete(key));
  inflight.set(key, run);
  return run;
}

export async function mutateRemote<T>(key: string, fn: (data: T) => T) {
  await hydrate(key);
  versions.set(key, (versions.get(key) ?? 0) + 1);
  const { data } = get(key);
  if (data == null) return;
  set(key, { data: fn(data) });
  keep(key);
}

export const refreshAll = () => Promise.all([...mounted].map(([key, fetcher]) => refreshRemote(key, fetcher)));

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useRemote<T>(key: string | null, fetcher: () => Promise<T>, maxAge = 5 * 60 * 1000): Remote<T> & { refresh: () => Promise<void> } {
  const snapshot = () => (key ? get(key) : blank);
  const value = useSyncExternalStore(subscribe, snapshot, snapshot);
  const latest = useRef(fetcher);
  useEffect(() => {
    latest.current = fetcher;
  });

  useEffect(() => {
    if (!key) return;
    const run = () => latest.current();
    mounted.set(key, run);
    hydrate(key).then(() => {
      const { at } = get(key);
      if (at == null || Date.now() - at > maxAge) refreshRemote(key, run);
    });
    return () => {
      if (mounted.get(key) === run) mounted.delete(key);
    };
  }, [key, maxAge]);

  const refresh = useCallback(async () => {
    if (key) await refreshRemote(key, () => latest.current());
  }, [key]);

  return { ...value, refresh };
}
