import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';
import { OutboxItem } from './outbox';

const key = 'pb.tally';
const kept = 20;

type Saved = Record<string, Record<string, number>>;

let known: Saved | null = null;
const listeners = new Set<() => void>();

const publish = (next: Saved) => {
  known = next;
  listeners.forEach((l) => l());
};

async function read(): Promise<Saved> {
  try {
    return JSON.parse((await AsyncStorage.getItem(key)) ?? '{}');
  } catch {
    return {};
  }
}

export async function tally(item: OutboxItem, target: string) {
  let before: number | null = item.attempts > 0 ? ((await read())[item.id]?.[target] ?? null) : null;
  return {
    before: () => before,
    landed: (count: number) => before != null && count > before,
    async keep(count: number) {
      const { [item.id]: own, ...others } = await read();
      const next = [...Object.entries(others), [item.id, { ...own, [target]: count }]].slice(-kept);
      await AsyncStorage.setItem(key, JSON.stringify(Object.fromEntries(next)));
      before = count;
      publish(Object.fromEntries(next));
    },
  };
}

const none: Saved = {};
const current = () => known ?? none;
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useTally(): Saved {
  useEffect(() => {
    read().then((saved) => {
      if (known == null) publish(saved);
    });
  }, []);
  return useSyncExternalStore(subscribe, current, current);
}
