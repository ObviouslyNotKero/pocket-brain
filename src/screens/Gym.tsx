import { useRouter } from 'expo-router';
import { ChevronRight, Dumbbell, Play, Plus, TrendingUp } from 'lucide-react-native';
import { Alert, Text, View } from 'react-native';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { WeekDots } from '../components/WeekDots';
import { fmtClock, trainedDates, weekDays } from '../logic';
import { useApp } from '../state';
import { useNow } from '../useNow';
import { colors, hues, space, type, ui } from '../theme';
import { FinishedWorkout, Routine } from '../types';

export const sendState = (f: FinishedWorkout) => (f.trial ? 'trial, kept on phone' : f.synced ? 'in your sheet' : 'waiting to send');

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

export function Gym() {
  const app = useApp();
  const router = useRouter();
  const begin = useBegin();
  const now = useNow();
  const week = weekDays(trainedDates(app.brain, app.finished));
  const waiting = app.finished.filter((f) => !f.synced && !f.trial).length;
  const recent = [...app.finished].reverse().slice(0, 5);

  return (
    <Screen
      tab
      title="Gym"
      refreshing={!!app.busy}
      onRefresh={app.refresh}
      action={<IconButton icon={TrendingUp} label="Progress and records" filled onPress={() => router.push('/progress')} />}
    >
      {app.active ? (
        <Card title={app.active.title} icon={Dumbbell} hue={hues.gym} onPress={() => router.push('/workout')} action={<ChevronRight size={20} color={colors.dim} />}>
          <Text style={type.dim}>In progress, {fmtClock((now - app.active.startedAt) / 1000)}. Tap to resume.</Text>
        </Card>
      ) : null}

      <Card title={`${week.length} of 3 this week`}>
        <WeekDots hit={week} />
      </Card>

      <Text style={[type.h2, { marginVertical: space.s }]}>Routines</Text>
      {app.routines.map((r) => (
        <Card key={r.id} title={r.title}>
          <Text style={[type.dim, { marginBottom: space.m }]} numberOfLines={2}>
            {r.exercises
              .filter((e) => e.sets.some((s) => s.type !== 'warmup'))
              .map((e) => e.name)
              .join(', ')}
          </Text>
          <Button title="Start" icon={Play} onPress={() => begin(r)} />
        </Card>
      ))}
      <Button title="Empty workout" icon={Plus} kind="ghost" onPress={() => begin(null)} style={{ marginBottom: space.xxl }} />

      <Text style={[type.h2, { marginBottom: space.s }]}>Recent</Text>
      {recent.length === 0 ? <Text style={type.dim}>Workouts you log here show up here.</Text> : null}
      {recent.map((f) => (
        <Card key={f.id} onPress={() => router.push({ pathname: '/summary/[id]', params: { id: f.id } })}>
          <View style={ui.between}>
            <View style={{ flex: 1 }}>
              <Text style={type.strong}>{f.title}</Text>
              <Text style={type.dim}>
                {f.date}, {f.mins} min, {f.volume} kg, {sendState(f)}
              </Text>
            </View>
            <ChevronRight size={20} color={colors.dim} />
          </View>
        </Card>
      ))}
      {waiting > 0 ? <Button title={`Send ${waiting} waiting`} kind="ghost" onPress={app.syncAll} /> : null}
    </Screen>
  );
}
