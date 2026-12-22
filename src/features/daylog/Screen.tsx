import { ChevronLeft, ChevronRight, Undo2 } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { Button, IconButton } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { HeatGrid, ProgressBar } from '../../components/Charts';
import { EmptyState } from '../../components/EmptyState';
import { List, ListRow, Section } from '../../components/List';
import { Metric } from '../../components/Metric';
import { Screen } from '../../components/Screen';
import { addDays, fromYmd, months, ymd } from '../../dates';
import { outbox } from '../../lib/queue';
import { recentDays } from '../../logic';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { LogForm } from './Form';
import { Entry, firstDay, fmtMins, fmtRange, latest, onDay, Shown, timeByCategory, totalMins } from './logic';
import { useDayLog } from './useDayLog';

function Summary({ entries }: { entries: Entry[] }) {
  const total = totalMins(entries);
  if (total === 0) return null;
  return (
    <View style={{ gap: space.m, marginBottom: space.m }}>
      <Metric value={fmtMins(total)} unit="logged" />
      {timeByCategory(entries).map((c) => (
        <View key={c.label} style={{ gap: space.s }}>
          <View style={[ui.between, { gap: space.m }]}>
            <Text style={[type.caption, { flex: 1 }]} numberOfLines={1}>
              {c.label}
            </Text>
            <Text style={[type.caption, { color: colors.text, fontVariant: ['tabular-nums'] }]}>{fmtMins(c.mins)}</Text>
          </View>
          <ProgressBar value={c.mins / total} label={`${c.label}, share of the time logged`} hue={colors.chart} height={space.xs} />
        </View>
      ))}
    </View>
  );
}

function Row({ entry, onUndo }: { entry: Shown; onUndo: (id: string, activity: string) => void }) {
  const { waiting } = entry;
  const detail = [[fmtRange(entry), entry.category].filter(Boolean).join(', '), entry.notes].filter(Boolean).join('\n');
  return (
    <View style={{ paddingBottom: waiting ? space.s : 0 }}>
      <ListRow
        label={entry.activity}
        detail={detail}
        value={entry.mins > 0 ? fmtMins(entry.mins) : undefined}
        accessory={waiting ? <IconButton icon={Undo2} label={`Undo ${entry.activity}`} filled onPress={() => onUndo(waiting.id, entry.activity)} /> : undefined}
      />
      {waiting ? <Waiting count={1} error={waiting.error} /> : null}
    </View>
  );
}

function Month({ entries, now }: { entries: Shown[]; now: Date }) {
  const days = recentDays(entries.map((e) => e.date), 30, now);
  const logged = days.filter((d) => d.hit).length;
  const newest = days.map((d) => d.hit).lastIndexOf(true);
  const words = `Logged on ${logged} of the last 30 days`;
  return (
    <Section title={words}>
      <HeatGrid label={words} cells={days.map((d, i) => ({ key: d.date, level: d.hit ? 1 : 0, current: i === newest, today: i === days.length - 1 }))} />
    </Section>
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
        <Card title="Connect your Day log sheet">
          <ConnectPrompt source={source} link="dayLog" what="log your day" />
          <Waiting count={waiting} />
        </Card>
      </Screen>
    );
  }

  const today = ymd(now);
  const day = picked ?? today;
  const shownDay = fromYmd(day);
  const shown = onDay(entries, day);
  const first = firstDay(entries);
  const covered = loaded && !error && !!first && (uncut || first <= ymd(addDays(now, -29)));
  const elsewhere = waiting - shown.filter((e) => e.waiting).length;

  const move = (by: number) => {
    const next = ymd(addDays(shownDay, by));
    setPicked(next >= today ? null : next);
  };

  const undo = async (id: string, activity: string) => {
    const tried = outbox.items().some((x) => x.id === id && x.attempts > 0);
    try {
      if (!(await outbox.remove(id))) {
        setMessage('Too late to undo. That entry is already being sent.');
        return;
      }
      setMessage(`Removed ${activity}`);
      if (tried) await refresh();
    } catch {
      setMessage("Couldn't undo that on this phone. Try again.");
    }
  };

  const pull = async () => {
    setRefreshing(true);
    await sync();
    setRefreshing(false);
  };

  return (
    <Screen
      title="Day log"
      aside={`${shownDay.getDate()} ${months[shownDay.getMonth()]}`}
      tab
      refreshing={refreshing}
      onRefresh={pull}
      action={
        <View style={[ui.row, { gap: space.s }]}>
          <IconButton icon={ChevronLeft} label="Previous day" filled disabled={!first || first >= day} onPress={() => move(-1)} />
          <IconButton icon={ChevronRight} label="Next day" filled disabled={day === today} onPress={() => move(1)} />
        </View>
      }
    >
      <View style={{ display: day === today ? 'flex' : 'none' }}>
        <LogForm entries={entries} now={now} onSaved={(at) => setCheckedAt(at.getTime())} />
      </View>
      {day === today ? null : <Button title="Back to today" kind="ghost" onPress={() => setPicked(null)} style={{ marginBottom: space.m }} />}

      <Section title={day === today ? "Today's entries" : 'Entries'} style={{ marginTop: day === today ? space.m : 0 }}>
        {error || elsewhere > 0 ? (
          <View style={{ marginBottom: space.m }}>
            <Problem subject="your Day log sheet" text={error} />
            {elsewhere > 0 ? <Text style={[type.caption, { color: colors.warn, marginTop: space.s }]}>{elsewhere} waiting to send on another day</Text> : null}
          </View>
        ) : null}
        {shown.length > 0 ? <Summary entries={shown} /> : null}
        {shown.length > 0 ? (
          <List>
            {shown.map((e) => (
              <Row key={e.key} entry={e} onUndo={undo} />
            ))}
          </List>
        ) : loaded || !error ? (
          <EmptyState text={loading && !loaded ? 'Loading your day log' : day === today ? 'Nothing logged yet today.' : 'Nothing logged on this day.'} />
        ) : null}
      </Section>
      {covered ? <Month entries={entries} now={now} /> : null}
    </Screen>
  );
}
