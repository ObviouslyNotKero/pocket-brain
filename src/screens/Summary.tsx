import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { fmtKg } from '../logic';
import { useApp } from '../state';
import { colors, ui } from '../theme';
import { DoneSet } from '../types';

const show = (s: DoneSet) => {
  if (s.seconds != null) return `${s.seconds}s`;
  if (s.meters != null) return `${fmtKg(s.weight)}kg × ${s.meters}m`;
  if (s.weight) return `${fmtKg(s.weight)}kg × ${s.reps ?? ''}`;
  return `${s.reps ?? ''} reps`;
};

export function Summary({ id, back }: { id: string; back: () => void }) {
  const { finished } = useApp();
  const insets = useSafeAreaInsets();
  const f = finished.find((x) => x.id === id);
  if (!f) {
    return (
      <View style={[ui.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <Button title="Back" kind="ghost" onPress={back} />
      </View>
    );
  }
  const groups: [string, DoneSet[]][] = [];
  for (const s of f.sets) {
    const g = groups.find((x) => x[0] === s.exercise);
    if (g) g[1].push(s);
    else groups.push([s.exercise, [s]]);
  }
  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
      <Text style={ui.h1}>{f.title}</Text>
      <Text style={[ui.dim, { marginBottom: 16 }]}>
        {f.date} · {f.start}
        {f.end ? ` to ${f.end}` : ''} · {f.trial ? 'trial, kept on phone' : f.synced ? 'in your sheet' : 'waiting to send'}
      </Text>
      <View style={[ui.row, { gap: 10, marginBottom: 12 }]}>
        {[
          [`${f.mins}`, 'min'],
          [`${f.volume}`, 'kg volume'],
          [`${f.workSets}`, 'sets'],
        ].map(([v, l]) => (
          <View key={l} style={[ui.card, { flex: 1, alignItems: 'center', marginBottom: 0 }]}>
            <Text style={ui.h1}>{v}</Text>
            <Text style={ui.dim}>{l}</Text>
          </View>
        ))}
      </View>
      {f.newPrs.length > 0 ? (
        <View style={[ui.card, { borderWidth: 1, borderColor: colors.warn }]}>
          <Text style={[ui.h2, { color: colors.warn, marginBottom: 6 }]}>New records</Text>
          {f.newPrs.map((p) => (
            <Text key={p} style={ui.body}>
              {p}
            </Text>
          ))}
        </View>
      ) : null}
      {groups.map(([name, sets]) => (
        <View key={name} style={ui.card}>
          <Text style={[ui.body, { fontWeight: '700', marginBottom: 4 }]}>{name}</Text>
          {sets.map((s) => (
            <Text key={`${name}${s.setNo}`} style={ui.dim}>
              {s.type === 'warmup' ? 'W' : s.setNo} · {show(s)}
            </Text>
          ))}
        </View>
      ))}
      {f.notes ? <Text style={[ui.dim, { marginBottom: 12 }]}>{f.notes}</Text> : null}
      <Button title="Done" onPress={back} />
    </ScrollView>
  );
}
