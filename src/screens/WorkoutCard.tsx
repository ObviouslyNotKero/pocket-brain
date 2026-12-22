import { useRouter } from 'expo-router';
import { ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Text } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Sheet } from '../components/Sheet';
import { ymd } from '../dates';
import { compact, fmtClock, nextRoutine, trainedDates } from '../logic';
import { useApp } from '../state';
import { colors, radius, space, touch, type, ui } from '../theme';
import { Routine } from '../types';
import { useNow } from '../useNow';

export function useBegin() {
  const app = useApp();
  const router = useRouter();
  return (r: Routine | null) => {
    if (app.active) {
      Alert.alert('Workout in progress', 'Finish or discard the current workout first.', [
        { text: 'Resume', onPress: () => router.push('/workout') },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    app.start(r);
    router.push('/workout');
  };
}

const workSets = (r: Routine) => r.exercises.reduce((a, e) => a + e.sets.filter((s) => s.type !== 'warmup').length, 0);

export const exerciseNames = (r: Routine) =>
  r.exercises
    .filter((e) => e.sets.some((s) => s.type !== 'warmup'))
    .map((e) => e.name)
    .join(', ');

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export function WorkoutCard({ pick }: { pick?: boolean }) {
  const { active, brain, finished, routines } = useApp();
  const router = useRouter();
  const begin = useBegin();
  const now = useNow();
  const [chosen, setChosen] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const today = ymd(new Date(now));
  const trained = trainedDates(brain, finished).includes(today);
  const done = [...finished].reverse().find((f) => f.date === today);
  const next = routines.find((r) => r.id === chosen) ?? nextRoutine(routines, finished);

  if (active) {
    const all = active.exercises.flatMap((e) => e.sets);
    return (
      <Card title="Workout in progress" meta={fmtClock((now - active.startedAt) / 1000)}>
        <Text style={type.heading}>{active.title}</Text>
        <Text style={[type.caption, { marginTop: space.xs, marginBottom: space.m }]}>{`${all.filter((s) => s.done).length} of ${count(all.length, 'set')} done`}</Text>
        <Button title="Resume workout" onPress={() => router.push('/workout')} />
      </Card>
    );
  }

  if (trained && !pick) {
    return (
      <Card title="Workout done" onOpen={() => router.push('/gym')}>
        <Text style={type.heading}>{done?.title ?? 'Trained today'}</Text>
        {done ? <Text style={[type.caption, { marginTop: space.xs }]}>{`${done.mins} min, ${count(done.workSets, 'set')}, ${compact(done.volume)} kg`}</Text> : null}
      </Card>
    );
  }

  if (!next) return null;
  const canPick = !!pick && routines.length > 1;
  return (
    <Card title="Next workout" meta={`${count(next.exercises.length, 'exercise')}, ${count(workSets(next), 'set')}`}>
      {canPick ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${next.title}, change routine`}
          onPress={() => setMenu(true)}
          style={({ pressed }) => [
            ui.row,
            { alignSelf: 'flex-start', maxWidth: '100%', minHeight: touch, gap: space.s, paddingHorizontal: space.m, borderRadius: radius.field, backgroundColor: colors.raised, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[type.heading, { flexShrink: 1 }]}>{next.title}</Text>
          <ChevronDown size={20} color={colors.dim} />
        </Pressable>
      ) : (
        <Text style={type.heading}>{next.title}</Text>
      )}
      <Text style={[type.caption, { marginTop: space.s, marginBottom: space.m }]} numberOfLines={2}>
        {exerciseNames(next)}
      </Text>
      <Button title="Start workout" onPress={() => begin(next)} />
      <Sheet visible={menu} title="Pick a routine" items={routines.map((r) => ({ label: r.title, onPress: () => setChosen(r.id) }))} onClose={() => setMenu(false)} />
    </Card>
  );
}
