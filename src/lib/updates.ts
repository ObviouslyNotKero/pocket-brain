import * as Updates from 'expo-updates';
import { useEffect } from 'react';
import { AppState } from 'react-native';

export type UpdateCheck = 'skipped' | 'none' | 'downloaded' | 'failed';

const gap = 15 * 60 * 1000;

export function createUpdateCheck({ now }: { now: () => number }) {
  let last = now();
  return async ({ workoutActive }: { workoutActive: boolean }): Promise<UpdateCheck> => {
    if (!Updates.isEnabled || workoutActive || now() - last < gap) return 'skipped';
    last = now();
    try {
      const found = await Updates.checkForUpdateAsync();
      if (!found.isAvailable) return 'none';
      const got = await Updates.fetchUpdateAsync();
      return got.isNew ? 'downloaded' : 'none';
    } catch {
      return 'failed';
    }
  };
}

const checkForUpdate = createUpdateCheck({ now: Date.now });

export function useUpdateCheck(workoutActive: boolean) {
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') checkForUpdate({ workoutActive });
    });
    return () => sub.remove();
  }, [workoutActive]);
}

export function updateLabel() {
  const code = Updates.updateId ? `update ${Updates.updateId.slice(0, 8)}` : 'built-in';
  const channel = Updates.channel ? `${Updates.channel} channel` : 'no channel';
  return `App code: ${code} · ${channel}`;
}
