import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

type Span = { email: string; from: number };

const spansKey = 'pb.accounts';
const editedKey = 'pb.routinesEditedAt';
let spans: Span[] = [];

const read = async <T>(key: string, fallback: T): Promise<T> => {
  try {
    return (JSON.parse((await AsyncStorage.getItem(key)) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
};

const write = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});

const keep = (next: Span[]) => {
  spans = next;
  return write(spansKey, next);
};

export async function claim(email: string) {
  spans = await read<Span[]>(spansKey, spans);
  const last = spans[spans.length - 1];
  if (last?.email !== email) await keep([...spans, { email, from: last ? Date.now() : 0 }]);
}

export const ownerOf = (at: number): string | null => spans.filter((s) => s.from <= at).pop()?.email ?? null;

export const isMine = (at: number, email: string) => (ownerOf(at) ?? email) === email;

export const adopt = (email: string) => keep([{ email, from: 0 }]);

export const routinesEdited = () => write(editedKey, Date.now());

export const routinesMine = async (email: string) => isMine(await read(editedKey, 0), email);

export const offer = (count: number, email: string) =>
  new Promise<boolean>((resolve) => {
    Alert.alert(
      count === 1 ? 'Send 1 waiting entry?' : `Send ${count} waiting entries?`,
      `They were saved while another Google account was signed in. You are now signed in as ${email}. Until you send them they stay on this phone.`,
      [
        { text: 'Keep waiting', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Send', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
