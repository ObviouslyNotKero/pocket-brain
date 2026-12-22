import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { Fragment, useState } from 'react';
import { Text, View } from 'react-native';
import { Bars } from '../components/Charts';
import { EmptyState } from '../components/EmptyState';
import { Divider, ListRow } from '../components/List';
import { Metric } from '../components/Metric';
import { Screen } from '../components/Screen';
import { dayWords, fmtKg, recordWords, setWords } from '../logic';
import { useApp } from '../state';
import { colors, space, type, ui } from '../theme';
import { Point, Pr } from '../types';
import { change, count } from '../words';

const trend = (points: Point[]) => {
  const diff = points.length > 1 ? change(points[0].value, points[points.length - 1].value) : null;
  return diff ? `${diff} over ${count(points.length, 'workout')}` : null;
};

function Detail({ points, pr }: { points: Point[]; pr?: Pr }) {
  const first = points[0];
  const last = points[points.length - 1];
  const many = points.length > 7;
  return (
    <View style={{ paddingBottom: space.l }}>
      <Metric size="display" value={fmtKg(last.value)} unit="kg" compare={trend(points) ?? dayWords(last.date)} style={{ marginBottom: space.l }} />
      <Bars
        label={`${count(points.length, 'workout')}, from ${fmtKg(first.value)} to ${fmtKg(last.value)} kg`}
        data={points.map((p, i) => ({ key: `${p.date}${i}`, value: p.value, text: !many || i === 0 || i === points.length - 1 ? fmtKg(p.value) : undefined }))}
        highlight={points.length - 1}
        height={104}
      />
      <View style={[ui.between, { marginTop: space.s }]}>
        <Text style={type.small}>{dayWords(first.date)}</Text>
        {points.length > 1 ? <Text style={type.small}>{dayWords(last.date)}</Text> : null}
      </View>
      {pr ? (
        <View style={[ui.wrap, { gap: space.xl, marginTop: space.l }]}>
          <Metric size="inline" label="Heaviest set" value={setWords(pr.weight, pr.reps)} />
          <Metric size="inline" label="Best estimated max" value={`${fmtKg(pr.e1rm)} kg`} compare={`${recordWords(pr.e1rmSet)}, ${dayWords(pr.date)}`} />
        </View>
      ) : null}
    </View>
  );
}

export function Progress() {
  const { account, brain, signIn } = useApp();
  const router = useRouter();
  const names = Object.keys(brain.series)
    .filter((n) => brain.series[n].length > 0)
    .sort((a, b) => (brain.last[b]?.date ?? '').localeCompare(brain.last[a]?.date ?? ''));
  const [open, setOpen] = useState<string | null>(names[0] ?? null);

  return (
    <Screen title="Progress" subtitle="Estimated one-rep max, last 24 workouts">
      {names.length === 0 ? (
        <EmptyState
          text={account ? 'Finish a workout with weight and reps to see progress here.' : 'Sign in with Google to load your history, or finish a workout to start one.'}
          action={{ title: account ? 'Go to Gym' : 'Sign in', onPress: account ? () => router.navigate('/gym') : signIn }}
        />
      ) : null}
      {names.map((n, i) => {
        const points = brain.series[n];
        const shown = n === open;
        const Icon = shown ? ChevronUp : ChevronDown;
        return (
          <Fragment key={n}>
            {i > 0 ? <Divider /> : null}
            <ListRow
              label={n}
              detail={shown ? undefined : [`${fmtKg(points[points.length - 1].value)} kg`, trend(points)].filter(Boolean).join(', ')}
              accessory={<Icon size={20} color={colors.dim} />}
              chevron={false}
              accessibilityHint={shown ? 'Hides the chart' : 'Shows the chart'}
              onPress={() => setOpen(shown ? null : n)}
            />
            {shown ? <Detail points={points} pr={brain.prs[n]} /> : null}
          </Fragment>
        );
      })}
    </Screen>
  );
}
