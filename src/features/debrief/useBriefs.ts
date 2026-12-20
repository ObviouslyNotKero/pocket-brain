import { getDoc } from '../../lib/docs';
import { trimStored, useRemote } from '../../lib/remote';
import { readyId, useSource } from '../../source';
import { parseBriefs } from './briefs';
import { Entry } from './logic';

export const briefsKey = (id: string) => `briefs:${id}`;

trimStored<Entry[]>('briefs', (list) => [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60));

export function useBriefs() {
  const source = useSource('briefs');
  const id = readyId(source);
  const remote = useRemote<Entry[]>(id && briefsKey(id), async () => parseBriefs(await getDoc(id ?? '')));
  return { list: source.status === 'link' ? null : (remote.data ?? []), remote };
}
