import { getDoc } from '../../lib/docs';
import { useRemote } from '../../lib/remote';
import { readyId, useSource } from '../../source';
import { parseBriefs } from './briefs';
import { Entry } from './logic';

export const briefsKey = (id: string) => `briefs:${id}`;

export function useBriefs() {
  const source = useSource('briefs');
  const id = readyId(source);
  const remote = useRemote<Entry[]>(id && briefsKey(id), async () => parseBriefs(await getDoc(id ?? ''), new Date()));
  return { list: source.status === 'link' ? null : (remote.data ?? []), remote };
}
