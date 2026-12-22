import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { describe } from './api';
import { utf8Bytes } from './bytes';

export type Remote<T> = { data: T | null; at: number | null; loading: boolean; error: string | null };

const blank: Remote<any> = { data: null, at: null, loading: false, error: null };
const entries = new Map<string, Remote<any>>();
const versions = new Map<string, number>();
const inflight = new Map<string, Promise<void>>();
const hydrated = new Map<string, Promise<void>>();
const mounted = new Set<{ key: string; run: () => Promise<unknown> }>();
const listeners = new Set<() => void>();

const prefix = 'pb.remote.';
const keptPerFamily: Record<string, number> = { weather: 2, calendar: 2 };
const maxStoredBytes = 512 * 1024;
const storageKey = (key: string) => `${prefix}${key}`;
const familyOf = (key: string) => key.split(/[.:]/)[0];
const trims = new Map<string, (data: any) => unknown>();
let swept: Promise<void> | null = null;
let epoch = 0;
let wiping: Promise<void> = Promise.resolve();
const stamp = (key: string) => `${epoch}.${versions.get(key) ?? 0}`;
export const peek = (key: string): Remote<any> => entries.get(key) ?? blank;

const set = (key: string, change: Partial<Remote<any>>) => {
  entries.set(key, { ...peek(key), ...change });
  listeners.forEach((l) => l());
};

async function savedAt(key: string): Promise<number | null> {
  try {
    return JSON.parse((await AsyncStorage.getItem(key)) ?? 'null')?.at ?? 0;
  } catch {
    return null;
  }
}

export async function sweep() {
  const families = new Map<string, { key: string; at: number }[]>();
  const unreadable: string[] = [];
  for (const key of await AsyncStorage.getAllKeys()) {
    if (!key.startsWith(prefix)) continue;
    const at = await savedAt(key);
    if (at === null) {
      unreadable.push(key);
      continue;
    }
    const family = familyOf(key.slice(prefix.length));
    families.set(family, [...(families.get(family) ?? []), { key, at }]);
  }
  const old = [...families].flatMap(([family, list]) => list.sort((a, b) => b.at - a.at).slice(keptPerFamily[family] ?? 1));
  const gone = [...unreadable, ...old.map((x) => x.key)];
  if (gone.length > 0) await AsyncStorage.multiRemove(gone);
}

export function trimStored<T>(family: string, trim: (data: T) => T) {
  trims.set(family, trim);
}

const keep = (key: string) => {
  const turn = epoch;
  const { data, at } = peek(key);
  const trim = trims.get(familyOf(key));
  const raw = JSON.stringify({ data: trim && data != null ? trim(data) : data, at });
  const tooBig = utf8Bytes(raw) > maxStoredBytes;
  const written = wiping
    .then(() => {
      if (turn !== epoch) return;
      return tooBig ? AsyncStorage.removeItem(storageKey(key)) : AsyncStorage.setItem(storageKey(key), raw);
    })
    .catch(() => {});
  swept ??= written.then(sweep).catch(() => {});
};

const hydrate = (key: string) => {
  let p = hydrated.get(key);
  if (!p) {
    const turn = epoch;
    p = wiping
      .then(() => AsyncStorage.getItem(storageKey(key)))
      .then((raw) => {
        if (raw && turn === epoch && peek(key).at == null) set(key, JSON.parse(raw));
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
        const before = stamp(key);
        const data = await fetcher();
        if (stamp(key) !== before) continue;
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

export function forgetRemote(wipe: () => Promise<void>): Promise<void> {
  epoch += 1;
  entries.clear();
  hydrated.clear();
  listeners.forEach((l) => l());
  const run = wiping.then(wipe);
  wiping = run.catch(() => {});
  return run;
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
