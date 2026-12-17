import { getDoc } from '../../lib/docs';
import { parseTasks, Task } from './logic';

export const tasksKey = (id: string) => `tasks.${id}`;

export const fetchTasks = async (id: string): Promise<Task[]> => parseTasks(await getDoc(id), new Date());
