import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, Layers, Timer, Trophy, Weight } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { StatTile } from '../components/Tiles';
import { dayLabel, fromYmd } from '../dates';
import { compact, fmtKg } from '../logic';
import { useApp } from '../state';
import { colors, radius, space, type, ui } from '../theme';
import { DoneSet } from '../types';
import { sendState } from './Gym';

const show = (s: DoneSet) => {
  if (s.seconds != null) return `${s.seconds}s`;
  if (s.meters != null) return `${fmtKg(s.weight)} kg x ${s.meters} m`;
  if (s.weight) return `${fmtKg(s.weight)} kg x ${s.reps ?? ''}`;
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
        <Text style={type.dim}>This workout is no longer on your phone. Your sheet still has it if it was sent.</Text>
      </Screen>
    );
  }
  const groups = new Map<string, DoneSet[]>();
  for (const s of f.sets) groups.set(s.exercise, [...(groups.get(s.exercise) ?? []), s]);
  return (
    <Screen title={f.title} aside={dayLabel(fromYmd(f.date))} subtitle={`${f.start}${f.end ? ` to ${f.end}` : ''}, ${sendState(f)}`}>
      <View style={[ui.row, { gap: space.m, alignItems: 'stretch' }]}>
        <StatTile icon={Timer} value={String(f.mins)} caption="minutes" />
        <StatTile icon={Layers} value={String(f.workSets)} caption="sets" />
        <StatTile icon={Weight} value={compact(f.volume)} caption="kg volume" />
      </View>
      {f.newPrs.length > 0 ? (
        <Card title="New records" icon={Trophy} hue={colors.warn}>
          {f.newPrs.map((p) => (
            <Text key={p} style={type.body}>
              {p}
            </Text>
          ))}
        </Card>
      ) : null}
      {[...groups].map(([name, sets]) => (
        <Card key={name}>
          <Text style={[type.strong, { marginBottom: space.m }]}>{name}</Text>
          <View style={ui.wrap}>
            {sets.map((s) => (
              <View key={`${name}${s.setNo}`} style={[ui.row, { gap: space.s, minHeight: 36, paddingHorizontal: space.m, borderRadius: radius.pill, backgroundColor: colors.raised }]}>
                <Text style={[type.label, s.type === 'warmup' ? { color: colors.warn } : null]}>{s.type === 'warmup' ? 'W' : s.setNo}</Text>
                <Text style={[type.strong, { fontSize: 14, fontVariant: ['tabular-nums'] }]}>{show(s)}</Text>
              </View>
            ))}
          </View>
        </Card>
      ))}
      {f.notes ? (
        <Card title="Notes">
          <Text style={type.body}>{f.notes}</Text>
        </Card>
      ) : null}
      <Button title="Done" icon={Check} onPress={() => router.navigate('/gym')} style={{ marginTop: space.s }} />
    </Screen>
  );
}
