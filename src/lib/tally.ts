import AsyncStorage from '@react-native-async-storage/async-storage';
import { OutboxItem } from './outbox';

const key = 'pb.tally';
const kept = 20;

type Saved = Record<string, Record<string, number>>;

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
    async keep(count: number) {
      const { [item.id]: own, ...others } = await read();
      const next = [...Object.entries(others), [item.id, { ...own, [target]: count }]].slice(-kept);
      await AsyncStorage.setItem(key, JSON.stringify(Object.fromEntries(next)));
      before = count;
    },
  };
}
