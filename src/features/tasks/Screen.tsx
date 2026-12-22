import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Problem } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { List, Section } from '../../components/List';
import { Screen } from '../../components/Screen';
import { ConnectPrompt } from '../../source';
import { space, touch, type } from '../../theme';
import { useNow } from '../../useNow';
import { groupTasks } from './logic';
import { FailedTicks, TaskRow, UndoBar } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksScreen() {
  const now = new Date(useNow());
  const { source, remote, tasks, pending, tick, undo, remove } = useTasks();
  const [showDone, setShowDone] = useState(false);
  const groups = groupTasks(tasks, now);
  const done = tasks.filter((t) => t.done);
  if (source.status !== 'ready') {
    return (
      <Screen title="Tasks">
        <ConnectPrompt source={source} link="hub" what="see your goals and to-dos" />
      </Screen>
    );
  }
  const empty = groups.length === 0 && done.length === 0;
  return (
    <Screen title="Tasks" refreshing={remote.loading} onRefresh={remote.refresh}>
      <UndoBar undo={undo} />
      <FailedTicks pending={pending} onRemove={remove} />
      <Problem subject="your Tasks doc" text={remote.error} />
      {groups.map((g, i) => (
        <Section key={g.title} title={g.title} style={i === 0 ? { marginTop: space.s } : null}>
          <List>
            {g.tasks.map((t, j) => (
              <TaskRow key={`${t.text}${j}`} task={t} now={now} late={g.late} onTick={() => tick(t)} />
            ))}
          </List>
        </Section>
      ))}
      {groups.length === 0 && remote.data ? <EmptyState text="No open tasks. Add bullets under a To-dos, Tasks, Reminders or Goals heading in your Tasks doc." /> : null}
      {empty && !remote.data && !remote.error ? <EmptyState text={remote.loading ? 'Loading your tasks' : 'Pull down to load your tasks.'} /> : null}
      {done.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: showDone }}
          onPress={() => setShowDone(!showDone)}
          hitSlop={space.s}
          style={({ pressed }) => ({ minHeight: touch, justifyContent: 'center', marginTop: space.l, alignSelf: 'flex-start', opacity: pressed ? 0.7 : 1 })}
        >
          <Text style={type.link}>{showDone ? 'Hide done' : `Show ${done.length} done`}</Text>
        </Pressable>
      ) : null}
      {showDone && done.length > 0 ? (
        <Section title="Done" style={{ marginTop: space.s }}>
          <List>
            {done.map((t, i) => (
              <TaskRow key={`${t.text}${i}`} task={t} now={now} onTick={() => tick(t)} />
            ))}
          </List>
        </Section>
      ) : null}
    </Screen>
  );
}
