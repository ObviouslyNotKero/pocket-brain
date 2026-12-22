import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Problem } from '../../components/Card';
import { Section } from '../../components/List';
import { ymd } from '../../dates';
import { SetupRow } from '../../screens/SetupRow';
import { space, touch, type } from '../../theme';
import { useNow } from '../../useNow';
import { forToday } from './logic';
import { FailedTicks, TaskRow, UndoBar } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksCard() {
  const router = useRouter();
  const now = new Date(useNow());
  const { source, remote, tasks, pending, tick, undo, remove } = useTasks();
  const shown = forToday(tasks, now);
  if (source.status !== 'ready') {
    return (
      <View style={{ marginTop: space.l }}>
        <SetupRow source={source} link="hub" label="Tasks" file="Tasks doc" />
      </View>
    );
  }
  const all = (
    <Pressable accessibilityRole="button" accessibilityLabel="Open Tasks" onPress={() => router.push('/tasks')} hitSlop={space.s} style={({ pressed }) => ({ minHeight: touch, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Text style={type.link}>All tasks</Text>
    </Pressable>
  );
  return (
    <Section title="Tasks" action={all}>
      {shown.map((t, i) => (
        <TaskRow key={`${t.text}${i}`} task={t} now={now} late={!!t.due && t.due.date < ymd(now)} onTick={() => tick(t)} />
      ))}
      {shown.length === 0 ? <Text style={type.caption}>{remote.data ? 'No open tasks.' : remote.loading ? 'Loading your tasks' : 'Pull down to load your tasks.'}</Text> : null}
      <UndoBar undo={undo} />
      <FailedTicks pending={pending} onRemove={remove} />
      <Problem subject="your Tasks doc" text={remote.error} />
    </Section>
  );
}
