import { ChevronLeft, ChevronRight, Clock3, Undo2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Card, Problem, Stat, Waiting } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { addDays, dayLabel, fromYmd, ymd } from '../../dates';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { LogForm } from './Form';
import { Entry, firstDay, fmtMins, fmtRange, onDay, Shown, timeByCategory, totalMins } from './logic';
import { useDayLog } from './useDayLog';

function Summary({ entries }: { entries: Entry[] }) {
  const total = totalMins(entries);
  return (
    <Card>
      <Stat value={fmtMins(total)} unit="logged" />
      {timeByCategory(entries).map((c) => (
        <View key={c.label} style={{ marginTop: space.m, gap: space.xs }}>
          <View style={[ui.between, { gap: space.m }]}>
            <Text style={[type.dim, { flex: 1 }]} numberOfLines={1}>
              {c.label}
            </Text>
            <Text style={type.dim}>{fmtMins(c.mins)}</Text>
          </View>
          <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: colors.raised }}>
            <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: hues.dayLog, width: `${(c.mins / total) * 100}%` }} />
          </View>
        </View>
      ))}
    </Card>
  );
}

function Row({ entry, onUndo }: { entry: Shown; onUndo: (id: string) => void }) {
  const { waiting } = entry;
  const details = [fmtRange(entry), entry.mins > 0 ? fmtMins(entry.mins) : '', entry.category].filter(Boolean);
  return (
    <Card>
      <View style={[ui.row, { gap: space.s }]}>
        <View style={{ flex: 1 }}>
          <Text style={type.strong}>{entry.activity}</Text>
          <Text style={type.dim}>{details.join(', ')}</Text>
          {entry.notes ? <Text style={type.dim}>{entry.notes}</Text> : null}
        </View>
        {waiting ? <IconButton icon={Undo2} label={`Undo ${entry.activity}`} filled onPress={() => onUndo(waiting.id)} /> : null}
      </View>
      {waiting ? <Waiting count={1} error={waiting.error} /> : null}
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
  const elsewhere = waiting - shown.filter((e) => e.waiting).length;

  const move = (by: number) => {
    const next = ymd(addDays(fromYmd(day), by));
    setPicked(next >= today ? null : next);
  };

  const undo = async (id: string) => {
    const tried = outbox.items().some((x) => x.id === id && x.attempts > 0);
    if (!(await outbox.remove(id))) setMessage('That entry is already on its way');
    else if (tried) await refresh();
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
        <Text accessibilityRole="header" style={type.h2}>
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
      {shown.map((e) => (
        <Row key={e.key} entry={e} onUndo={undo} />
      ))}
      {shown.length === 0 && (loaded || !error) ? <Text style={type.dim}>{loading && !loaded ? 'Loading' : 'Nothing logged on this day.'}</Text> : null}
    </Screen>
  );
}
