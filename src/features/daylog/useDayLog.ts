import { useMemo } from 'react';
import { outbox, usePending } from '../../lib/queue';
import { useRemote } from '../../lib/remote';
import { readyId, useSource } from '../../source';
import { DayLogPayload, Entry, withPending } from './logic';
import { dayLogKey, loadDayLog } from './sheet';

export function useDayLog() {
  const source = useSource('dayLog');
  const id = readyId(source);
  const { data, loading, error, refresh } = useRemote<Entry[]>(id ? dayLogKey(id) : null, () => loadDayLog(id ?? ''));
  const pending = usePending<DayLogPayload>('dayLog');
  const entries = useMemo(() => withPending(data ?? [], pending), [data, pending]);
  const sync = async () => {
    await outbox.flush();
    await refresh();
  };
  return { source, entries, waiting: pending.length, loaded: data != null, loading, error, refresh, sync };
}
