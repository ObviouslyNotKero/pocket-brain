import { useRouter } from 'expo-router';
import { CalendarCheck, ChevronRight, Clock, Dumbbell, Play, Plus, Target, TrendingUp, Trophy } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button, IconButton } from '../components/Button';
import { Card } from '../components/Card';
import { Area, Bars, HeatGrid } from '../components/Charts';
import { Screen } from '../components/Screen';
import { Delta, IconTile, Section, StatTile } from '../components/Tiles';
import { DayDisc } from '../components/WeekDots';
import { dayLabel, fromYmd, weekdays, ymd } from '../dates';
import { compact, recentDays, trainedDates, weekDays, weekGoal, weekSets } from '../logic';
import { useApp } from '../state';
import { colors, hues, space, type, ui } from '../theme';
import { FinishedWorkout } from '../types';
import { exerciseNames, useBegin, WorkoutCard } from './WorkoutCard';

export const sendState = (f: FinishedWorkout) => (f.trial ? 'trial, kept on phone' : f.synced ? 'in your sheet' : 'waiting to send');

function Trends({ finished }: { finished: FinishedWorkout[] }) {
  const volumes = finished.slice(-8).map((f) => f.volume);
  const week = weekSets(finished);
  const sets = week.reduce((a, d) => a + d.sets, 0);
  const today = ymd(new Date());
  if (volumes.length === 0) return null;
  const last = volumes[volumes.length - 1];
  return (
    <View style={[ui.row, { gap: space.m, alignItems: 'stretch' }]}>
      <Card style={{ flex: 1, overflow: 'hidden', justifyContent: 'space-between' }}>
        <View>
          <Text style={type.strong}>Volume</Text>
          <Text style={type.label}>Last workout</Text>
          <View style={[ui.wrap, { alignItems: 'center', justifyContent: 'space-between', marginTop: space.s }]}>
            <Text style={type.num}>
              {`${compact(last)} `}
              <Text style={type.dim}>kg</Text>
            </Text>
            {volumes.length > 1 ? <Delta from={volumes[volumes.length - 2]} to={last} /> : null}
          </View>
        </View>
        {volumes.length > 1 ? (
          <View style={{ marginHorizontal: -space.l, marginBottom: -space.l, marginTop: space.m }}>
            <Area values={volumes} label={`Volume over the last ${volumes.length} workouts, now ${last} kg`} height={72} />
          </View>
        ) : null}
      </Card>
      <Card style={{ flex: 1, justifyContent: 'space-between' }}>
        <View style={{ marginBottom: space.m }}>
          <Text style={type.strong}>This week</Text>
          <Text style={type.label}>Sets per day</Text>
          <Text style={[type.num, { marginTop: space.s }]}>
            {`${sets} `}
            <Text style={type.dim}>{sets === 1 ? 'set' : 'sets'}</Text>
          </Text>
        </View>
        <Bars
          label={`${sets} sets this week`}
          height={40}
          highlight={week.findIndex((d) => d.date === today)}
          data={week.map((d) => ({ key: d.date, value: d.sets, label: weekdays[fromYmd(d.date).getDay()][0], text: d.sets ? String(d.sets) : undefined }))}
        />
      </Card>
    </View>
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
    <Screen
      tab
      title="Gym"
      refreshing={!!app.busy}
      onRefresh={app.refresh}
      action={<IconButton icon={TrendingUp} label="Progress and records" filled onPress={() => router.push('/progress')} />}
    >
      <WorkoutCard pick />

      <View style={[ui.row, { gap: space.m, alignItems: 'stretch' }]}>
        <StatTile icon={Target} value={`${weekDays(dates).length}/${weekGoal}`} caption="this week" />
        <StatTile icon={CalendarCheck} value={String(trained)} caption="in 30 days" />
        <StatTile icon={Trophy} value={String(Object.keys(app.brain.prs).length)} caption="records" />
      </View>

      <Card>
        <View style={[ui.wrap, { alignItems: 'center', justifyContent: 'space-between', marginBottom: space.m }]}>
          <Text style={type.strong}>Last 30 days</Text>
          <Text style={type.dim}>goal {weekGoal} a week</Text>
        </View>
        <HeatGrid label={`Trained on ${trained} of the last 30 days`} cells={month.map((d, i) => ({ key: d.date, level: d.hit ? 1 : 0, today: i === month.length - 1 }))} />
      </Card>

      <Trends finished={app.finished} />

      <Section title={`Routines (${app.routines.length})`} />
      {app.routines.length === 0 ? (
        <Text style={[type.dim, { marginBottom: space.m }]}>Start an empty workout, then save it as a routine from its menu.</Text>
      ) : (
        <Card style={{ paddingVertical: space.s }}>
          {app.routines.map((r, i) => (
            <View key={r.id} style={[ui.row, { gap: space.m, paddingVertical: space.m, borderTopWidth: i ? 1 : 0, borderColor: colors.line }]}>
              <IconTile icon={Dumbbell} hue={hues.gym} />
              <View style={{ flex: 1 }}>
                <Text style={type.strong}>{r.title}</Text>
                <Text style={type.dim} numberOfLines={1}>
                  {exerciseNames(r)}
                </Text>
              </View>
              <IconButton icon={Play} label={`Start ${r.title}`} filled onPress={() => begin(r)} />
            </View>
          ))}
        </Card>
      )}
      <Button title="Empty workout" icon={Plus} kind={app.routines.length || app.active ? 'ghost' : 'primary'} onPress={() => begin(null)} style={{ marginBottom: space.m }} />

      <Section title="Recent" />
      {recent.length === 0 ? <Text style={type.dim}>Workouts you log here show up here.</Text> : null}
      {recent.map((f) => (
        <Card key={f.id} onPress={() => router.push({ pathname: '/summary/[id]', params: { id: f.id } })}>
          <View style={[ui.row, { gap: space.m }]}>
            <DayDisc day={fromYmd(f.date).getDate()} done={f.synced} />
            <View style={{ flex: 1 }}>
              <Text style={type.strong}>{f.title}</Text>
              <Text style={type.dim}>
                {dayLabel(fromYmd(f.date))}, {f.mins} min, {compact(f.volume)} kg
              </Text>
              <View style={[ui.row, { gap: 6 }]}>
                {!f.synced && !f.trial ? <Clock size={14} color={colors.warn} /> : null}
                <Text style={[type.dim, { flexShrink: 1 }, !f.synced && !f.trial ? { color: colors.warn } : null]}>{sendState(f)[0].toUpperCase() + sendState(f).slice(1)}</Text>
              </View>
            </View>
            <ChevronRight size={20} color={colors.dim} />
          </View>
        </Card>
      ))}
      {waiting > 0 ? <Button title={`Send ${waiting} waiting`} kind="ghost" onPress={app.syncAll} /> : null}
    </Screen>
  );
}
