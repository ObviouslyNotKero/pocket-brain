import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { ConnectPrompt } from '../../source';
import { colors, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { groupTasks } from './logic';
import { TaskRow, UndoBar } from './TaskRow';
import { useTasks } from './useTasks';

export function TasksScreen() {
  const now = new Date(useNow());
  const { source, remote, tasks, pending, tick, undo } = useTasks();
  const [showDone, setShowDone] = useState(false);
  const groups = groupTasks(tasks, now);
  const done = tasks.filter((t) => t.done);
  const failed = pending.filter((p) => p.error);
  if (source.status !== 'ready') {
    return (
      <Screen title="Tasks">
        <Card>
          <ConnectPrompt source={source} link="hub" what="see your goals and to-dos" />
        </Card>
      </Screen>
    );
  }
  return (
    <Screen title="Tasks" refreshing={remote.loading} onRefresh={remote.refresh}>
      <UndoBar undo={undo} />
      <Waiting count={failed.length} error={failed[0]?.error} />
      <Problem text={remote.error} />
      {groups.map((g) => (
        <Card key={g.title}>
          <View style={[ui.between, { marginBottom: space.s }]}>
            <Text style={[type.h2, g.late ? { color: colors.danger } : null]}>{g.title}</Text>
            <Text style={type.dim}>{g.tasks.length}</Text>
          </View>
          {g.tasks.map((t, i) => (
            <TaskRow key={`${t.text}${i}`} task={t} now={now} late={g.late} onTick={() => tick(t)} />
          ))}
        </Card>
      ))}
      {groups.length === 0 && remote.data ? (
        <Card>
          <Text style={type.dim}>No open tasks. The app reads bullets under a heading with To-dos, Tasks, Reminders or Goals in it.</Text>
        </Card>
      ) : null}
      {done.length > 0 ? (
        <Button title={showDone ? 'Hide done' : `Show ${done.length} done`} kind="ghost" onPress={() => setShowDone(!showDone)} style={{ marginBottom: space.m }} />
      ) : null}
      {showDone && done.length > 0 ? (
        <Card>
          {done.map((t, i) => (
            <TaskRow key={`${t.text}${i}`} task={t} now={now} onTick={() => tick(t)} />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
