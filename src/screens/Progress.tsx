import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fmtKg } from '../logic';
import { useApp } from '../state';
import { colors, ui } from '../theme';

export function Progress({ back }: { back: () => void }) {
  const { brain } = useApp();
  const insets = useSafeAreaInsets();
  const names = Object.keys(brain.series)
    .filter((n) => brain.series[n].length > 0)
    .sort((a, b) => (brain.last[b]?.date ?? '').localeCompare(brain.last[a]?.date ?? ''));
  const [open, setOpen] = useState<string | null>(names[0] ?? null);

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 16, paddingBottom: insets.bottom + 40 }}>
      <Pressable onPress={back} hitSlop={10} style={{ marginBottom: 10 }}>
        <Text style={{ color: colors.accent, fontWeight: '600' }}>Back</Text>
      </Pressable>
      <Text style={[ui.h1, { marginBottom: 4 }]}>Progress</Text>
      <Text style={[ui.dim, { marginBottom: 16 }]}>Best estimated one-rep max per session, last 24 sessions</Text>
      {names.length === 0 ? <Text style={ui.dim}>Sign in and load your history to see progress.</Text> : null}
      {names.map((n) => {
        const pts = brain.series[n];
        const pr = brain.prs[n];
        const max = Math.max(...pts.map((p) => p.value));
        const min = Math.min(...pts.map((p) => p.value));
        const isOpen = open === n;
        return (
          <Pressable key={n} onPress={() => setOpen(isOpen ? null : n)} style={ui.card}>
            <View style={[ui.row, { justifyContent: 'space-between' }]}>
              <Text style={[ui.body, { flex: 1, fontWeight: '600' }]}>{n}</Text>
              <Text style={ui.dim}>{pr ? `PR ${pr.e1rmSet}` : ''}</Text>
            </View>
            {isOpen ? (
              <>
                <View style={[ui.row, { alignItems: 'flex-end', height: 120, marginTop: 12, gap: 3 }]}>
                  {pts.map((p, i) => {
                    const h = max === min ? 60 : 20 + ((p.value - min) / (max - min)) * 100;
                    return <View key={`${p.date}${i}`} style={{ flex: 1, height: h, borderRadius: 3, backgroundColor: p.value === max ? colors.warn : colors.accent }} />;
                  })}
                </View>
                <View style={[ui.row, { justifyContent: 'space-between', marginTop: 6 }]}>
                  <Text style={ui.dim}>{pts[0].date}</Text>
                  <Text style={ui.dim}>
                    {fmtKg(min)} to {fmtKg(max)} kg
                  </Text>
                  <Text style={ui.dim}>{pts[pts.length - 1].date}</Text>
                </View>
                {pr ? (
                  <Text style={[ui.dim, { marginTop: 8 }]}>
                    Heaviest {fmtKg(pr.weight)} kg × {pr.reps} · best e1RM {fmtKg(pr.e1rm)} kg ({pr.e1rmSet}) on {pr.date}
                  </Text>
                ) : null}
              </>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
