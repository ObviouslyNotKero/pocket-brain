import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Waiting } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { List, ListRow, Section } from '../components/List';
import { Metric } from '../components/Metric';
import { Screen } from '../components/Screen';
import { dayLabel, fromYmd } from '../dates';
import { compact, fmtKg, setWords } from '../logic';
import { useApp } from '../state';
import { colors, space, type, ui } from '../theme';
import { DoneSet } from '../types';
import { count, duration } from '../words';

const show = (s: DoneSet) => {
  if (s.seconds != null) return `${s.seconds}s`;
  if (s.meters != null) return `${fmtKg(s.weight)} kg × ${s.meters} m`;
  if (s.weight) return setWords(s.weight, s.reps);
  return `${s.reps ?? ''} reps`;
};

export function Summary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { finished } = useApp();
  const router = useRouter();
  const f = finished.find((x) => x.id === id);
  if (!f) {
    return (
      <Screen title="Workout">
        <EmptyState text="This workout is no longer on this phone. If it was sent, your Gym log still has it." />
      </Screen>
    );
  }
  const groups = new Map<string, DoneSet[]>();
  for (const s of f.sets) groups.set(s.exercise, [...(groups.get(s.exercise) ?? []), s]);
  const facts = [f.mins ? duration(f.mins) : null, count(f.workSets, 'set'), count(f.exercises, 'exercise')].filter(Boolean).join(', ');
  return (
    <Screen title={f.title} aside={dayLabel(fromYmd(f.date))} subtitle={`${f.start}${f.end ? ` to ${f.end}` : ''}`}>
      {f.volume > 0 ? <Metric size="display" value={compact(f.volume)} unit="kg" label="Volume" compare={facts} /> : <Metric size="display" value={String(f.workSets)} unit={f.workSets === 1 ? 'set' : 'sets'} compare={f.mins ? duration(f.mins) : undefined} />}
      {f.trial ? <Text style={[type.caption, { marginTop: space.s }]}>Kept on this phone only.</Text> : f.synced ? <Text style={[type.caption, { marginTop: space.s }]}>Sent to your Gym log.</Text> : <Waiting count={1} />}
      {f.newPrs.length > 0 ? (
        <Section title={f.newPrs.length === 1 ? 'New record' : `${f.newPrs.length} new records`}>
          <List>
            {f.newPrs.map((p) => (
              <ListRow key={p} label={p} />
            ))}
          </List>
        </Section>
      ) : null}
      <Section title="Sets">
        <List>
          {[...groups].map(([name, sets]) => (
            <View key={name} style={{ paddingVertical: space.s }}>
              <Text style={[type.strong, { marginBottom: space.xs }]}>{name}</Text>
              {sets.map((s) => (
                <View key={`${name}${s.setNo}`} style={[ui.row, { gap: space.m }]}>
                  <Text style={[type.label, { width: space.l, color: s.type === 'warmup' ? colors.dim : colors.text }]}>{s.type === 'warmup' ? 'W' : s.setNo}</Text>
                  <Text style={[type.body, { fontVariant: ['tabular-nums'] }]}>{show(s)}</Text>
                </View>
              ))}
            </View>
          ))}
        </List>
      </Section>
      {f.notes ? (
        <Section title="Notes">
          <Text style={type.body}>{f.notes}</Text>
        </Section>
      ) : null}
      <Button title="Done" kind="ghost" onPress={() => router.navigate('/gym')} style={{ marginTop: space.xl }} />
    </Screen>
  );
}
