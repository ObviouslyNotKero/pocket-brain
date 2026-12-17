import { useRouter } from 'expo-router';
import { ListTodo } from 'lucide-react-native';
import { Text } from 'react-native';
import { Card, Problem, Waiting } from '../../components/Card';
import { ymd } from '../../dates';
import { ConnectPrompt } from '../../source';
import { hues, type } from '../../theme';
import { useNow } from '../../useNow';
import { forToday } from './logic';
import { TaskRow, UndoBar } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksCard() {
  const router = useRouter();
  const now = new Date(useNow());
  const { source, remote, tasks, pending, tick, undo } = useTasks();
  const shown = forToday(tasks, now);
  const failed = pending.filter((p) => p.error);
  return (
    <Card title="Tasks" icon={ListTodo} hue={hues.tasks} onOpen={() => router.push('/tasks')}>
      {source.status !== 'ready' ? (
        <ConnectPrompt source={source} link="hub" what="see your tasks" />
      ) : (
        <>
          {shown.map((t, i) => (
            <TaskRow key={`${t.text}${i}`} task={t} now={now} late={!!t.due && t.due.date < ymd(now)} onTick={() => tick(t)} />
          ))}
          {shown.length === 0 ? (
            <Text style={type.dim}>{remote.data ? 'Nothing to do. Enjoy it.' : remote.loading ? 'Loading your tasks' : 'No tasks loaded yet.'}</Text>
          ) : null}
          <UndoBar undo={undo} />
          <Waiting count={failed.length} error={failed[0]?.error} />
          <Problem text={remote.error} />
        </>
      )}
    </Card>
  );
}
