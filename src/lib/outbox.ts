import { Settings } from '../types';
import { describe, isRefused } from './api';

export type OutboxItem<T = unknown> = {
  id: string;
  kind: string;
  payload: T;
  createdAt: number;
  attempts: number;
  error: string | null;
  holdUntil?: number;
};

export type Send = (item: OutboxItem<any>, settings: Settings) => Promise<void>;

type Deps = {
  load: () => Promise<OutboxItem[]>;
  save: (items: OutboxItem[]) => Promise<void>;
  newId: () => string;
  now: () => number;
};

export function createOutbox({ load, save, newId, now }: Deps) {
  let items: OutboxItem[] = [];
  let handlers: Record<string, Send> = {};
  let gate: (item: OutboxItem) => Settings | null = () => null;
  let sending: string | null = null;
  let running: Promise<void> | null = null;
  let again = false;
  let saving: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();

  const loaded = load().then((saved) => {
    items = [...saved, ...items];
    listeners.forEach((l) => l());
  });

  const commit = (next: OutboxItem[]) => {
    items = next;
    listeners.forEach((l) => l());
    const snapshot = items;
    const write = saving.catch(() => {}).then(() => save(snapshot));
    saving = write;
    return write;
  };

  const patch = (id: string, change: Partial<OutboxItem>) => commit(items.map((x) => (x.id === id ? { ...x, ...change } : x)));

  const held = ({ holdUntil = 0, createdAt }: OutboxItem) => createdAt <= now() && now() < holdUntil;

  const pass = async () => {
    const blocked = new Set<string>();
    for (const { id } of items) {
      const item = items.find((x) => x.id === id);
      const settings = item && gate(item);
      if (!settings || held(item) || blocked.has(item.kind) || !handlers[item.kind]) continue;
      sending = id;
      try {
        await patch(id, { attempts: item.attempts + 1 });
        await handlers[item.kind](item, settings);
        await commit(items.filter((x) => x.id !== id));
      } catch (e) {
        if (!isRefused(e)) blocked.add(item.kind);
        await patch(id, { error: describe(e) }).catch(() => {});
      } finally {
        sending = null;
      }
    }
  };

  const flush = (): Promise<void> => {
    if (running) {
      again = true;
      return running;
    }
    running = (async () => {
      await loaded;
      do {
        again = false;
        await pass();
      } while (again);
    })().finally(() => {
      running = null;
    });
    return running;
  };

  return {
    start(h: Record<string, Send>, settings: (item: OutboxItem) => Settings | null) {
      handlers = h;
      gate = settings;
    },
    async add<T>(kind: string, payload: T, holdMs = 0): Promise<OutboxItem<T>> {
      await loaded;
      const item: OutboxItem<T> = { id: newId(), kind, payload, createdAt: now(), attempts: 0, error: null, ...(holdMs ? { holdUntil: now() + holdMs } : {}) };
      try {
        await commit([...items, item]);
      } catch (e) {
        await commit(items.filter((x) => x.id !== item.id)).catch(() => {});
        throw e;
      }
      if (holdMs) setTimeout(flush, holdMs + 50);
      else flush();
      return item;
    },
    async remove(id: string): Promise<boolean> {
      await loaded;
      if (sending === id || !items.some((x) => x.id === id)) return false;
      await commit(items.filter((x) => x.id !== id));
      return true;
    },
    flush,
    ready: () => loaded,
    items: () => items,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}
