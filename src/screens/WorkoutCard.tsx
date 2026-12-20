import { useRouter } from 'expo-router';
import { ChevronDown, Dumbbell, Layers, Play, Timer, Weight } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Sheet } from '../components/Sheet';
import { Fact, Tag } from '../components/Tiles';
import { ymd } from '../dates';
import { compact, fmtClock, nextRoutine, trainedDates } from '../logic';
import { useApp } from '../state';
import { colors, radius, space, type, ui } from '../theme';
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
      <Card>
        <Tag text="In progress" />
        <Text style={[type.h1, { marginTop: space.s }]}>{active.title}</Text>
        <View style={[ui.wrap, { marginVertical: space.m }]}>
          <Fact icon={Timer} text={fmtClock((now - active.startedAt) / 1000)} />
          <Fact icon={Layers} text={`${all.filter((s) => s.done).length} of ${count(all.length, 'set')}`} />
        </View>
        <Button title="Resume workout" icon={Play} onPress={() => router.push('/workout')} />
      </Card>
    );
  }

  if (trained && !pick) {
    return (
      <Card title={done?.title ?? 'Workout done'} icon={Dumbbell} hue={colors.mono} onOpen={() => router.push('/gym')}>
        {done ? (
          <View style={ui.wrap}>
            <Fact icon={Timer} text={`${done.mins} min`} />
            <Fact icon={Layers} text={count(done.workSets, 'set')} />
            <Fact icon={Weight} text={`${compact(done.volume)} kg`} />
          </View>
        ) : (
          <Text style={type.dim}>Trained today.</Text>
        )}
      </Card>
    );
  }

  if (!next) return null;
  const canPick = !!pick && routines.length > 1;
  return (
    <Card>
      <Text style={type.dim}>Next workout</Text>
      {canPick ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${next.title}, change routine`}
          onPress={() => setMenu(true)}
          style={({ pressed }) => [
            ui.row,
            { alignSelf: 'flex-start', maxWidth: '100%', gap: space.s, marginTop: space.s, paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.tile, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.faint, opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[type.h1, { flexShrink: 1 }]}>{next.title}</Text>
          <ChevronDown size={20} color={colors.dim} />
        </Pressable>
      ) : (
        <Text style={type.h1}>{next.title}</Text>
      )}
      <Text style={[type.dim, { marginTop: space.s }]} numberOfLines={2}>
        {exerciseNames(next)}
      </Text>
      <View style={[ui.wrap, { marginVertical: space.m }]}>
        <Fact icon={Dumbbell} text={count(next.exercises.length, 'exercise')} />
        <Fact icon={Layers} text={count(workSets(next), 'set')} />
      </View>
      <Button title="Start workout" icon={Play} onPress={() => begin(next)} />
      <Sheet visible={menu} title="Pick a routine" items={routines.map((r) => ({ label: r.title, onPress: () => setChosen(r.id) }))} onClose={() => setMenu(false)} />
    </Card>
  );
}
