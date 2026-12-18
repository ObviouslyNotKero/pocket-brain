import { useMemo } from 'react';
import { outbox, usePending } from '../../lib/queue';
import { useRemote } from '../../lib/remote';
import { useTally } from '../../lib/tally';
import { readyId, useSource } from '../../source';
import { DayLogPayload, Entry, withPending } from './logic';
import { dayLogKey, loadDayLog } from './sheet';

export function useDayLog() {
  const source = useSource('dayLog');
  const id = readyId(source);
  const { data, loading, error, refresh } = useRemote<Entry[]>(id ? dayLogKey(id) : null, () => loadDayLog(id ?? ''));
  const pending = usePending<DayLogPayload>('dayLog');
  const counts = useTally();
  const entries = useMemo(() => {
    const before = pending.flatMap((p) => (id && counts[p.id]?.[id] != null ? [[p.id, counts[p.id][id]]] : []));
    return withPending(data ?? [], pending, Object.fromEntries(before));
  }, [data, pending, counts, id]);
  const sync = async () => {
    await outbox.flush();
    await refresh();
  };
  return { source, entries, waiting: pending.length, loaded: data != null, loading, error, refresh, sync };
}
