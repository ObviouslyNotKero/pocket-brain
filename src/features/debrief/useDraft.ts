import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { Draft, emptyDraft, isTouched } from './logic';

const key = 'pb.debrief.draft';
let saving: Promise<void> = Promise.resolve();

const keep = (draft: Draft) => {
  saving = saving.then(() => (isTouched(draft) ? AsyncStorage.setItem(key, JSON.stringify(draft)) : AsyncStorage.removeItem(key))).catch(() => {});
};

async function load(): Promise<Draft> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? { ...emptyDraft, ...JSON.parse(raw) } : emptyDraft;
  } catch {
    return emptyDraft;
  }
}

export function useDraft() {
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    load().then(setDraft);
  }, []);

  useEffect(() => {
    if (draft) keep(draft);
  }, [draft]);

  const change = useCallback((patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d)), []);
  const clear = useCallback(() => setDraft(emptyDraft), []);
  return { draft, change, clear };
}
