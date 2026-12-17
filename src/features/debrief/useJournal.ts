import { useMemo } from 'react';
import { getDoc } from '../../lib/docs';
import { usePending } from '../../lib/queue';
import { useRemote } from '../../lib/remote';
import { readyId, useSource } from '../../source';
import { Debrief, Journal, parseJournal, withPending } from './logic';
import { journalKey } from './send';

export function useJournal() {
  const source = useSource('journal');
  const id = readyId(source);
  const remote = useRemote<Journal>(id && journalKey(id), async () => parseJournal(await getDoc(id ?? ''), new Date()));
  const pending = usePending<Debrief>('debrief');
  const journal = useMemo(
    () =>
      withPending(
        remote.data,
        pending.map((p) => p.payload),
      ),
    [remote.data, pending],
  );
  return { source, remote, pending, journal };
}
