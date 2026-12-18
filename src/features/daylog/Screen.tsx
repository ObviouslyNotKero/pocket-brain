import { Bed, Briefcase, Car, ChevronLeft, ChevronRight, Clock3, Dumbbell, House, LucideIcon, Sofa, Undo2, Users, Utensils } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { HeatGrid, ProgressBar } from '../../components/Charts';
import { Screen } from '../../components/Screen';
import { IconTile } from '../../components/Tiles';
import { addDays, dayLabel, fromYmd, ymd } from '../../dates';
import { outbox } from '../../lib/queue';
import { recentDays } from '../../logic';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, hues, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { LogForm } from './Form';
import { Entry, firstDay, fmtMins, fmtRange, latest, onDay, Shown, timeByCategory, totalMins } from './logic';
import { useDayLog } from './useDayLog';

const icons: Record<string, LucideIcon> = {
  sleep: Bed,
  meals: Utensils,
  work: Briefcase,
  exercise: Dumbbell,
  chores: House,
  social: Users,
  rest: Sofa,
  travel: Car,
};

function Summary({ entries }: { entries: Entry[] }) {
  const total = totalMins(entries);
  if (total === 0) return null;
  return (
    <Card>
      <View style={[ui.wrap, { alignItems: 'baseline' }]}>
        <Text style={type.display}>{fmtMins(total)}</Text>
        <Text style={type.dim}>logged</Text>
      </View>
      {timeByCategory(entries).map((c, i) => (
        <View key={c.label} style={{ marginTop: space.m, gap: 6 }}>
          <View style={[ui.between, { gap: space.m }]}>
            <Text style={[type.dim, { flex: 1 }]} numberOfLines={1}>
              {c.label}
            </Text>
            <Text style={[type.dim, { color: colors.text, fontVariant: ['tabular-nums'] }]}>{fmtMins(c.mins)}</Text>
          </View>
          <ProgressBar value={c.mins / total} label={`${c.label}, share of the time logged`} hue={i === 0 ? hues.dayLog : colors.mono} />
        </View>
      ))}
    </Card>
  );
}

function Row({ entry, first, onUndo }: { entry: Shown; first: boolean; onUndo: (id: string, activity: string) => void }) {
  const { waiting } = entry;
  const details = [fmtRange(entry), entry.category].filter(Boolean);
  return (
    <View style={{ paddingVertical: space.m, borderTopWidth: first ? 0 : 1, borderColor: colors.line }}>
      <View style={[ui.row, { gap: space.m, alignItems: 'flex-start' }]}>
        <IconTile icon={icons[entry.category.toLowerCase()] ?? Clock3} hue={hues.dayLog} />
        <View style={{ flex: 1 }}>
          <Text style={type.strong}>{entry.activity}</Text>
          <Text style={[type.dim, { fontVariant: ['tabular-nums'] }]}>{details.join(', ')}</Text>
          {entry.notes ? <Text style={type.dim}>{entry.notes}</Text> : null}
          {waiting ? <Waiting count={1} error={waiting.error} /> : null}
        </View>
        {entry.mins > 0 ? <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>{fmtMins(entry.mins)}</Text> : null}
        {waiting ? <IconButton icon={Undo2} label={`Undo ${entry.activity}`} filled onPress={() => onUndo(waiting.id, entry.activity)} /> : null}
      </View>
    </View>
  );
}

function Month({ entries, now }: { entries: Shown[]; now: Date }) {
  const days = recentDays(entries.map((e) => e.date), 30, now);
  const logged = days.filter((d) => d.hit).length;
  return (
    <Card>
      <View style={[ui.between, { gap: space.m, marginBottom: space.m }]}>
        <Text style={[type.strong, { flexShrink: 1 }]}>Last 30 days</Text>
        <Text style={type.dim}>{logged === 1 ? '1 day logged' : `${logged} days logged`}</Text>
      </View>
      <HeatGrid label={`Logged on ${logged} of the last 30 days`} cells={days.map((d, i) => ({ key: d.date, level: d.hit ? 1 : 0, today: i === days.length - 1 }))} />
    </Card>
  );
}

export function DayLogScreen() {
  const { setMessage } = useApp();
  const tick = useNow();
  const [checkedAt, setCheckedAt] = useState(0);
  const now = new Date(Math.max(tick, checkedAt));
  const { source, entries, waiting, loaded, loading, error, refresh, sync } = useDayLog();
  const [picked, setPicked] = useState<string | null>(null);
  const uncut = useMemo(() => {
    const sent = entries.filter((e) => !e.waiting);
    return latest([...sent, ...sent.slice(0, 1)]).length > sent.length;
  }, [entries]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') setCheckedAt(Date.now());
    });
    return () => sub.remove();
  }, []);

  if (source.status !== 'ready') {
    return (
      <Screen title="Day log" tab>
        <Card title="Connect your sheet" icon={Clock3} hue={hues.dayLog}>
          <ConnectPrompt source={source} link="dayLog" what="log your day" />
          <Waiting count={waiting} />
        </Card>
      </Screen>
    );
  }

  const today = ymd(now);
  const day = picked ?? today;
  const shown = onDay(entries, day);
  const first = firstDay(entries);
  const covered = loaded && !error && !!first && (uncut || first <= ymd(addDays(now, -29)));
  const elsewhere = waiting - shown.filter((e) => e.waiting).length;

  const move = (by: number) => {
    const next = ymd(addDays(fromYmd(day), by));
    setPicked(next >= today ? null : next);
  };

  const undo = async (id: string, activity: string) => {
    const tried = outbox.items().some((x) => x.id === id && x.attempts > 0);
    try {
      if (!(await outbox.remove(id))) {
        setMessage('That entry is already on its way');
        return;
      }
      setMessage(`Removed ${activity}`);
      if (tried) await refresh();
    } catch {
      setMessage("Couldn't undo that on your phone. Try again.");
    }
  };

  const pull = async () => {
    setRefreshing(true);
    await sync();
    setRefreshing(false);
  };

  return (
    <Screen title="Day log" tab refreshing={refreshing} onRefresh={pull}>
      <View style={{ display: day === today ? 'flex' : 'none' }}>
        <LogForm entries={entries} now={now} onSaved={(at) => setCheckedAt(at.getTime())} />
      </View>

      <View style={[ui.between, { marginBottom: space.m }]}>
        <IconButton icon={ChevronLeft} label="Previous day" filled disabled={!first || first >= day} onPress={() => move(-1)} />
        <Text accessibilityRole="header" style={[type.h2, { flex: 1, textAlign: 'center' }]}>
          {day === today ? 'Today' : dayLabel(fromYmd(day))}
        </Text>
        <IconButton icon={ChevronRight} label="Next day" filled disabled={day === today} onPress={() => move(1)} />
      </View>

      {error || elsewhere > 0 ? (
        <View style={{ marginBottom: space.m }}>
          <Problem text={error} />
          {elsewhere > 0 ? <Text style={[type.dim, { color: colors.warn, marginTop: space.s }]}>{elsewhere} waiting to send on another day</Text> : null}
        </View>
      ) : null}
      {shown.length > 0 ? <Summary entries={shown} /> : null}
      {shown.length > 0 ? (
        <Card style={{ paddingVertical: space.xs }}>
          {shown.map((e, i) => (
            <Row key={e.key} entry={e} first={i === 0} onUndo={undo} />
          ))}
        </Card>
      ) : loaded || !error ? (
        <Card>
          <Text style={type.dim}>{loading && !loaded ? 'Loading' : day === today ? 'Nothing logged yet today. Add the first entry above.' : 'Nothing logged on this day.'}</Text>
        </Card>
      ) : null}
      {covered ? <Month entries={entries} now={now} /> : null}
    </Screen>
  );
}
