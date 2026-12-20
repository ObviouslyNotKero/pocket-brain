import AsyncStorage from '@react-native-async-storage/async-storage';
import { utf8Bytes } from './bytes';
import { forgetRemote, refreshAll } from './remote';

export type Usage = { kept: number; cache: number };

const cachePrefixes = ['pb.remote.'];

const isCache = (key: string) => cachePrefixes.some((prefix) => key.startsWith(prefix));

export async function storageUsed(): Promise<Usage> {
  const used: Usage = { kept: 0, cache: 0 };
  for (const key of await AsyncStorage.getAllKeys()) {
    const value = await AsyncStorage.getItem(key).catch(() => null);
    if (value == null) continue;
    used[isCache(key) ? 'cache' : 'kept'] += utf8Bytes(key) + utf8Bytes(value);
  }
  return used;
}

export async function clearCache() {
  await forgetRemote(async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter(isCache);
    if (keys.length > 0) await AsyncStorage.multiRemove(keys);
  });
  await refreshAll();
}
