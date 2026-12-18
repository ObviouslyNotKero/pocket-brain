import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { describe } from './api';

export type Remote<T> = { data: T | null; at: number | null; loading: boolean; error: string | null };

const blank: Remote<any> = { data: null, at: null, loading: false, error: null };
const entries = new Map<string, Remote<any>>();
const versions = new Map<string, number>();
const inflight = new Map<string, Promise<void>>();
const hydrated = new Map<string, Promise<void>>();
const mounted = new Set<{ key: string; run: () => Promise<unknown> }>();
const listeners = new Set<() => void>();

const prefix = 'pb.remote.';
const keptPerFamily = 5;
const storageKey = (key: string) => `${prefix}${key}`;
let swept: Promise<void> | null = null;
export const peek = (key: string): Remote<any> => entries.get(key) ?? blank;

const set = (key: string, change: Partial<Remote<any>>) => {
  entries.set(key, { ...peek(key), ...change });
  listeners.forEach((l) => l());
};

export async function sweep() {
  const families = new Map<string, { key: string; at: number }[]>();
  for (const key of await AsyncStorage.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    const family = key.slice(prefix.length).split(/[.:]/)[0];
    const at = JSON.parse((await AsyncStorage.getItem(key)) ?? 'null')?.at ?? 0;
    families.set(family, [...(families.get(family) ?? []), { key, at }]);
  }
  const old = [...families.values()].flatMap((list) => list.sort((a, b) => b.at - a.at).slice(keptPerFamily));
  if (old.length > 0) await AsyncStorage.multiRemove(old.map((x) => x.key));
}

const keep = (key: string) => {
  const { data, at } = peek(key);
  AsyncStorage.setItem(storageKey(key), JSON.stringify({ data, at })).catch(() => {});
  swept ??= sweep().catch(() => {});
};

const hydrate = (key: string) => {
  let p = hydrated.get(key);
  if (!p) {
    p = AsyncStorage.getItem(storageKey(key))
      .then((raw) => {
        if (raw && peek(key).at == null) set(key, JSON.parse(raw));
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
  const { data, error } = peek(key);
  if (data != null) {
    set(key, { data: fn(data) });
    keep(key);
  }
  const open = [...mounted].find((m) => m.key === key);
  if (error && open) refreshRemote(key, open.run);
}

export const refreshAll = () => Promise.all([...mounted].map(({ key, run }) => refreshRemote(key, run)));

export function mount(key: string, run: () => Promise<unknown>, maxAge: number): () => void {
  const entry = { key, run };
  const check = async () => {
    await hydrate(key);
    const { at, error } = peek(key);
    if (mounted.has(entry) && (at == null || error || Date.now() - at > maxAge)) await refreshRemote(key, run);
  };
  mounted.add(entry);
  check();
  const sub = AppState.addEventListener('change', (s) => {
    if (s === 'active') check();
  });
  return () => {
    mounted.delete(entry);
    sub.remove();
  };
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useRemote<T>(key: string | null, fetcher: () => Promise<T>, maxAge = 5 * 60 * 1000): Remote<T> & { refresh: () => Promise<void> } {
  const snapshot = () => (key ? peek(key) : blank);
  const value = useSyncExternalStore(subscribe, snapshot, snapshot);
  const latest = useRef(fetcher);
  useEffect(() => {
    latest.current = fetcher;
  });

  useEffect(() => (key ? mount(key, () => latest.current(), maxAge) : undefined), [key, maxAge]);

  const refresh = useCallback(async () => {
    if (key) await refreshRemote(key, () => latest.current());
  }, [key]);

  return { ...value, refresh };
}
