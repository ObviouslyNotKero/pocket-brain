import * as Haptics from 'expo-haptics';
import { useMemo } from 'react';
import { outbox, usePending } from '../../lib/queue';
import { useRemote } from '../../lib/remote';
import { readyId, useSource } from '../../source';
import { useApp } from '../../state';
import { applyTick, Task, Tick, toggle } from './logic';
import { fetchTasks, tasksKey } from './remote';

const undoMs = 6000;

export function useTasks() {
  const { settings, setMessage } = useApp();
  const source = useSource('hub');
  const id = readyId(source);
  const remote = useRemote<Task[]>(id ? tasksKey(id) : null, () => fetchTasks(id!));
  const pending = usePending<Tick>('task');
  const tasks = useMemo(() => pending.reduce((list, p) => applyTick(list, p.payload), remote.data ?? []), [pending, remote.data]);

  const tick = (t: Task) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    outbox.add('task', toggle(tasks, t, settings.taskDone), undoMs).catch(() => setMessage('Could not save that on your phone. Try again.'));
  };
  const last = pending[pending.length - 1];
  const undo = last && last.attempts === 0 ? { title: last.payload.text, run: () => outbox.remove(last.id) } : null;
  const remove = async (itemId: string) => {
    if (await outbox.remove(itemId)) await remote.refresh();
    else setMessage('That change is already on its way');
  };

  return { source, remote, tasks, pending, tick, undo, remove };
}
