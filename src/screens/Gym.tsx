import { useRouter } from 'expo-router';
import { Clock, Play } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button, IconButton } from '../components/Button';
import { Bars, HeatGrid } from '../components/Charts';
import { EmptyState } from '../components/EmptyState';
import { List, ListRow, Section } from '../components/List';
import { Metric } from '../components/Metric';
import { Screen } from '../components/Screen';
import { dayLabel, fromYmd, weekdays, ymd } from '../dates';
import { compact, recentDays, trainedDates, weekDays, weekGoal, weekSets } from '../logic';
import { useApp } from '../state';
import { colors, space, type, ui } from '../theme';
import { FinishedWorkout } from '../types';
import { change, count, duration } from '../words';
import { exerciseNames, useBegin, WorkoutCard } from './WorkoutCard';

export const sendState = (f: FinishedWorkout) => (f.trial ? 'kept on this phone only' : f.synced ? 'sent' : 'waiting to send');

function Status({ f }: { f: FinishedWorkout }) {
  if (f.synced) return null;
  if (f.trial) return <Text style={type.caption}>This phone only</Text>;
  return (
    <View style={[ui.row, { gap: space.xs }]}>
      <Clock size={16} color={colors.warn} />
      <Text style={[type.caption, { color: colors.warn }]}>Waiting to send</Text>
    </View>
  );
}

function Trends({ finished }: { finished: FinishedWorkout[] }) {
  const recent = finished.slice(-8);
  const week = weekSets(finished);
  const sets = week.reduce((a, d) => a + d.sets, 0);
  const today = ymd(new Date());
  if (recent.length === 0) return null;
  const last = recent[recent.length - 1].volume;
  const diff = recent.length > 1 ? change(recent[recent.length - 2].volume, last) : null;
  return (
    <>
      <Section title="Volume">
        <Metric value={compact(last)} unit="kg" compare={diff ? `Last workout, ${diff} on the one before` : 'Last workout'} style={{ marginBottom: space.m }} />
        <Bars
          label={`Volume over the last ${count(recent.length, 'workout')}, now ${last} kg`}
          height={72}
          highlight={recent.length - 1}
          data={recent.map((f) => ({ key: f.id, value: f.volume, text: compact(f.volume) }))}
        />
      </Section>
      <Section title="This week">
        <Metric value={String(sets)} unit={sets === 1 ? 'set' : 'sets'} style={{ marginBottom: space.m }} />
        <Bars
          label={`${count(sets, 'set')} this week`}
          height={40}
          highlight={week.findIndex((d) => d.date === today)}
          data={week.map((d) => ({ key: d.date, value: d.sets, label: weekdays[fromYmd(d.date).getDay()][0], text: d.sets ? String(d.sets) : undefined }))}
        />
      </Section>
    </>
  );
}

export function Gym() {
  const app = useApp();
  const router = useRouter();
  const begin = useBegin();
  const dates = trainedDates(app.brain, app.finished);
  const month = recentDays(dates, 30);
  const trained = month.filter((d) => d.hit).length;
  const waiting = app.finished.filter((f) => !f.synced && !f.trial).length;
  const recent = [...app.finished].reverse().slice(0, 5);

  return (
    <Screen tab title="Gym" refreshing={!!app.busy} onRefresh={app.refresh} action={<Button title="Progress" kind="ghost" onPress={() => router.push('/progress')} />}>
      <WorkoutCard pick />

      {app.routines.length > 1 ? (
        <Section title="Routines" style={{ marginTop: space.m }}>
          <List>
            {app.routines.map((r) => (
              <ListRow key={r.id} label={r.title} detail={exerciseNames(r)} accessory={<IconButton icon={Play} label={`Start ${r.title}`} filled onPress={() => begin(r)} />} />
            ))}
          </List>
        </Section>
      ) : null}
      {app.routines.length === 0 ? <Text style={[type.caption, { marginBottom: space.m }]}>Start an empty workout, then save it as a routine from its menu.</Text> : null}
      <Button title="Start empty workout" kind={app.routines.length || app.active ? 'ghost' : 'primary'} onPress={() => begin(null)} style={{ marginTop: app.routines.length > 1 ? space.m : 0 }} />

      <Section title="Last 30 days">
        <HeatGrid label={`Trained on ${trained} of the last 30 days`} cells={month.map((d, i) => ({ key: d.date, level: d.hit ? 1 : 0, today: i === month.length - 1 }))} />
        <Text style={[type.caption, { marginTop: space.s }]}>{`Trained on ${count(trained, 'day')}, ${weekDays(dates).length} of ${weekGoal} this week`}</Text>
      </Section>

      <Trends finished={app.finished} />

      <Section title="Recent">
        {recent.length === 0 ? <EmptyState text="Finished workouts show up here." /> : null}
        <List>
          {recent.map((f) => (
            <ListRow
              key={f.id}
              label={f.title}
              detail={`${dayLabel(fromYmd(f.date))}, ${duration(f.mins)}, ${compact(f.volume)} kg`}
              accessory={<Status f={f} />}
              accessibilityLabel={`${f.title}, ${dayLabel(fromYmd(f.date))}, ${duration(f.mins)}, ${compact(f.volume)} kg, ${sendState(f)}`}
              onPress={() => router.push({ pathname: '/summary/[id]', params: { id: f.id } })}
            />
          ))}
        </List>
        {waiting > 0 ? <Button title={`Send ${count(waiting, 'workout')}`} kind="ghost" onPress={app.syncAll} style={{ marginTop: space.m }} /> : null}
      </Section>
    </Screen>
  );
}
