import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { tally } from '../../lib/tally';
import { applyTick, openCopies, planTick, Task, Tick } from './logic';
import { fetchTasks, tasksKey } from './remote';

export const sendTask: Send = async (item: OutboxItem<Tick>, settings) => {
  const { payload } = item;
  const id = settings.links.hub;
  if (!id) throw new Error('add your Tasks doc link in Settings');
  const seen = await tally(item, id);
  let changed = false;
  await editDoc(id, async (doc) => {
    const requests = planTick(doc, payload, seen.before() ?? 0);
    changed = requests.length > 0;
    if (changed) await seen.keep(openCopies(doc, payload).length);
    return requests;
  });
  await mutateRemote<Task[]>(tasksKey(id), (tasks) => applyTick(tasks, payload));
  if (!changed) refreshRemote(tasksKey(id), () => fetchTasks(id));
};
