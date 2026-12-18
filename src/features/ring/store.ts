import { useEffect, useSyncExternalStore } from 'react';
import { mutateRemote, refreshRemote, useRemote } from '../../lib/remote';
import { cleanToken, RingError } from './logic';
import { RingDay } from './types';
import { ultrahuman } from './ultrahuman';
import { vault } from './vault';

export const ringKey = 'ring:days';
export const source = ultrahuman;

type Link = 'checking' | 'off' | 'on';

let link: Link = 'checking';
let turn = 0;
let started: Promise<void> | null = null;
const listeners = new Set<() => void>();

const setLink = (next: Link) => {
  link = next;
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

const readToken = () =>
  vault.read().catch(() => {
    throw new RingError('storage');
  });

export function start(): Promise<void> {
  started ??= (async () => {
    const mine = turn;
    const token = await readToken().catch(() => null);
    if (mine === turn) setLink(token ? 'on' : 'off');
  })();
  return started;
}

export async function fetchRing(): Promise<RingDay[]> {
  const mine = turn;
  try {
    const token = await readToken();
    if (!token) throw new RingError('none');
    return await source.fetchDays(token, new Date());
  } catch (e) {
    if (mine !== turn) return fetchRing();
    throw e;
  }
}

const forgetDays = () => mutateRemote<RingDay[]>(ringKey, () => []);

export type Saved = 'saved' | 'invalid' | 'failed';

export async function saveToken(text: string): Promise<Saved> {
  const token = cleanToken(text);
  if (!token) return 'invalid';
  try {
    await vault.write(token);
  } catch {
    return 'failed';
  }
  turn += 1;
  await forgetDays();
  setLink('on');
  refreshRemote(ringKey, fetchRing);
  return 'saved';
}

export async function removeToken(): Promise<boolean> {
  try {
    await vault.remove();
  } catch {
    return false;
  }
  turn += 1;
  setLink('off');
  await forgetDays();
  return true;
}

export const ringLink = () => link;

export function useRing() {
  useEffect(() => {
    start();
  }, []);
  const now = useSyncExternalStore(subscribe, ringLink, ringLink);
  const remote = useRemote(now === 'on' ? ringKey : null, fetchRing, 15 * 60 * 1000);
  return { link: now, days: remote.data ?? [], at: remote.at, loading: remote.loading, error: remote.loading ? null : remote.error, refresh: remote.refresh };
}
