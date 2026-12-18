import { useRouter } from 'expo-router';
import { Dumbbell } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Bars } from '../components/Charts';
import { Screen } from '../components/Screen';
import { Delta, Fact, MetricTile } from '../components/Tiles';
import { dayWords, fmtKg } from '../logic';
import { useApp } from '../state';
import { hues, space, type, ui } from '../theme';
import { Point, Pr } from '../types';

function Detail({ name, points, pr }: { name: string; points: Point[]; pr?: Pr }) {
  const values = points.map((p) => p.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const first = points[0];
  const last = points[points.length - 1];
  return (
    <Card>
      <Text style={type.strong}>{name}</Text>
      <View style={[ui.row, { alignItems: 'flex-end', gap: space.m, marginBottom: space.l }]}>
        <Text style={type.display}>
          {`${fmtKg(last.value)} `}
          <Text style={type.dim}>kg</Text>
        </Text>
        {points.length > 1 ? (
          <View style={{ paddingBottom: space.m }}>
            <Delta from={first.value} to={last.value} />
          </View>
        ) : null}
      </View>
      <Bars
        label={`${points.length} sessions, from ${fmtKg(first.value)} to ${fmtKg(last.value)} kg`}
        data={points.map((p, i) => ({ key: `${p.date}${i}`, value: p.value, text: points.length <= 7 ? fmtKg(p.value) : undefined }))}
        highlight={values.lastIndexOf(max)}
        from={max === min ? 0 : min - (max - min) * 0.25}
        height={104}
      />
      <View style={[ui.between, { marginTop: space.s }]}>
        <Text style={type.label}>{dayWords(first.date)}</Text>
        {points.length > 1 ? <Text style={type.label}>{dayWords(last.date)}</Text> : null}
      </View>
      {pr ? (
        <>
          <View style={[ui.wrap, { marginTop: space.l }]}>
            <Fact text={`Heaviest ${fmtKg(pr.weight)} kg x ${pr.reps}`} />
            <Fact text={`Best estimate ${fmtKg(pr.e1rm)} kg`} />
          </View>
          <Text style={[type.dim, { marginTop: space.s }]}>
            From {pr.e1rmSet} on {dayWords(pr.date)}.
          </Text>
        </>
      ) : null}
    </Card>
  );
}

export function Progress() {
  const { account, brain, signIn } = useApp();
  const router = useRouter();
  const names = Object.keys(brain.series)
    .filter((n) => brain.series[n].length > 0)
    .sort((a, b) => (brain.last[b]?.date ?? '').localeCompare(brain.last[a]?.date ?? ''));
  const [open, setOpen] = useState<string | null>(names[0] ?? null);
  const rows = Array.from({ length: Math.ceil(names.length / 2) }, (_, i) => names.slice(i * 2, i * 2 + 2));

  return (
    <Screen title="Progress" subtitle="Best estimated one-rep max per session, last 24 sessions">
      {names.length === 0 ? (
        <Card>
          <Text style={[type.dim, { marginBottom: space.m }]}>{account ? 'Finish a workout with weight and reps to see your progress here.' : 'Sign in with Google to load your history, or finish a workout to start one.'}</Text>
          <Button title={account ? 'Go to Gym' : 'Sign in'} kind="ghost" onPress={account ? () => router.navigate('/gym') : signIn} />
        </Card>
      ) : null}
      {rows.map((row) => {
        const shown = row.find((n) => n === open);
        return (
          <Fragment key={row[0]}>
            <View style={[ui.row, { gap: space.m, alignItems: 'stretch' }]}>
              {row.map((n) => {
                const points = brain.series[n];
                return (
                  <MetricTile
                    key={n}
                    title={n}
                    value={fmtKg(points[points.length - 1].value)}
                    unit="kg"
                    icon={Dumbbell}
                    hue={hues.gym}
                    points={points.slice(-5).map((p) => p.value)}
                    selected={n === open}
                    onPress={() => setOpen(n === open ? null : n)}
                  />
                );
              })}
              {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
            </View>
            {shown ? <Detail name={shown} points={brain.series[shown]} pr={brain.prs[shown]} /> : null}
          </Fragment>
        );
      })}
    </Screen>
  );
}
