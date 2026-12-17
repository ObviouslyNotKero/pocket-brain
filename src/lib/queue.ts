import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { useMemo, useSyncExternalStore } from 'react';
import { createOutbox, OutboxItem } from './outbox';

const key = 'pb.outbox';

export const outbox = createOutbox({
  load: async () => {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      await AsyncStorage.setItem(`${key}.unreadable.${Date.now()}`, raw);
      return [];
    }
  },
  save: (items) => AsyncStorage.setItem(key, JSON.stringify(items)),
  newId: randomUUID,
  now: Date.now,
});

export function usePending<T>(kind: string): OutboxItem<T>[] {
  const all = useSyncExternalStore(outbox.subscribe, outbox.items, outbox.items);
  return useMemo(() => all.filter((x) => x.kind === kind) as OutboxItem<T>[], [all, kind]);
}
