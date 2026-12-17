import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { applyTick, planTick, Task, Tick } from './logic';
import { fetchTasks, tasksKey } from './remote';

export const sendTask: Send = async ({ payload }: OutboxItem<Tick>, settings) => {
  const id = settings.links.hub;
  if (!id) throw new Error('link a doc in Settings');
  let changed = false;
  await editDoc(id, (doc) => {
    const requests = planTick(doc, payload);
    changed = requests.length > 0;
    return requests;
  });
  await mutateRemote<Task[]>(tasksKey(id), (tasks) => applyTick(tasks, payload));
  if (!changed) refreshRemote(tasksKey(id), () => fetchTasks(id));
};
