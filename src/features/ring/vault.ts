import * as SecureStore from 'expo-secure-store';

const key = 'pb.ring.token';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };

export const vault = {
  read: (): Promise<string | null> => SecureStore.getItemAsync(key, options),
  write: (token: string): Promise<void> => SecureStore.setItemAsync(key, token, options),
  remove: (): Promise<void> => SecureStore.deleteItemAsync(key, options),
};
