import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card } from '../components/Card';
import { Screen } from '../components/Screen';
import { fmtKg } from '../logic';
import { useApp } from '../state';
import { colors, hues, space, type, ui } from '../theme';

export function Progress() {
  const { brain } = useApp();
  const names = Object.keys(brain.series)
    .filter((n) => brain.series[n].length > 0)
    .sort((a, b) => (brain.last[b]?.date ?? '').localeCompare(brain.last[a]?.date ?? ''));
  const [open, setOpen] = useState<string | null>(names[0] ?? null);

  return (
    <Screen title="Progress" subtitle="Best estimated one-rep max per session, last 24 sessions">
      {names.length === 0 ? <Text style={type.dim}>Sign in and load your history to see progress.</Text> : null}
      {names.map((n) => {
        const pts = brain.series[n];
        const pr = brain.prs[n];
        const max = Math.max(...pts.map((p) => p.value));
        const min = Math.min(...pts.map((p) => p.value));
        const isOpen = open === n;
        return (
          <Card key={n} onPress={() => setOpen(isOpen ? null : n)}>
            <View style={[ui.between, { gap: space.m }]}>
              <Text style={[type.strong, { flex: 1 }]}>{n}</Text>
              {pr ? <Text style={type.dim}>Best {pr.e1rmSet}</Text> : null}
            </View>
            {isOpen ? (
              <>
                <View
                  accessible
                  accessibilityLabel={`${pts.length} sessions, from ${fmtKg(pts[0].value)} to ${fmtKg(pts[pts.length - 1].value)} kg`}
                  style={[ui.row, { alignItems: 'flex-end', height: 120, marginTop: space.m, gap: 3 }]}
                >
                  {pts.map((p, i) => (
                    <View
                      key={`${p.date}${i}`}
                      style={{ flex: 1, maxWidth: 36, height: max === min ? 60 : 20 + ((p.value - min) / (max - min)) * 100, borderRadius: 6, backgroundColor: p.value === max ? colors.text : hues.gym }}
                    />
                  ))}
                </View>
                <View style={[ui.between, { marginTop: 6 }]}>
                  <Text style={type.label}>{pts[0].date}</Text>
                  <Text style={type.label}>
                    {fmtKg(min)} to {fmtKg(max)} kg
                  </Text>
                  <Text style={type.label}>{pts[pts.length - 1].date}</Text>
                </View>
                {pr ? (
                  <Text style={[type.dim, { marginTop: space.s }]}>
                    Heaviest {fmtKg(pr.weight)} kg x {pr.reps}. Best estimate {fmtKg(pr.e1rm)} kg from {pr.e1rmSet} on {pr.date}.
                  </Text>
                ) : null}
              </>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}
