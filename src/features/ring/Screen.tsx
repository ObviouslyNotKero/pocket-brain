import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { Problem } from '../../components/Card';
import { EmptyState } from '../../components/EmptyState';
import { List } from '../../components/List';
import { Metric } from '../../components/Metric';
import { Screen } from '../../components/Screen';
import { plot } from '../../components/shapes';
import { dayLabel, fromYmd, hm } from '../../dates';
import { colors, space, stroke, touch, type, ui } from '../../theme';
import { emptyWords, noNightWords } from './Card';
import { daysShown, hasNight, latestDay, recoveryWords, signed, sleepWords, summary, trend } from './logic';
import { source, useRing } from './store';
import { Metric as Measure, RingDay } from './types';

type Line = { metric: Measure; title: string; show: (n: number) => [string, string?] };

const linesFor = (day: RingDay): Line[] => [
  { metric: 'sleepMinutes', title: 'Sleep', show: (n) => [sleepWords(n)] },
  { metric: 'sleepScore', title: 'Sleep score', show: (n) => [String(n), 'of 100'] },
  { metric: 'hrvMs', title: 'HRV', show: (n) => [String(n), 'ms'] },
  { metric: 'restingHeartRateBpm', title: 'Resting heart rate', show: (n) => [String(n), 'bpm'] },
  day.skinTempC == null && day.skinTempDeviationC != null
    ? { metric: 'skinTempDeviationC', title: 'Skin temperature change', show: (n) => [signed(n), '°C'] }
    : { metric: 'skinTempC', title: 'Skin temperature', show: (n) => [n.toFixed(1), '°C'] },
  { metric: 'steps', title: 'Steps', show: (n) => [n.toLocaleString('en-US')] },
];

function Recovery({ days, day }: { days: RingDay[]; day: RingDay }) {
  const score = day.recoveryScore;
  const line = summary(days, day);
  if (!hasNight(day)) return <Text style={type.body}>{noNightWords}</Text>;
  return (
    <View>
      <Metric size="display" value={score == null ? '–' : String(score)} unit={score == null ? undefined : 'of 100'} compare={recoveryWords(days, day)} />
      {line ? <Text style={[type.body, { marginTop: space.m }]}>{line}</Text> : null}
    </View>
  );
}

function Trend({ values }: { values: number[] }) {
  const height = space.xl + space.s;
  const points = plot(values, touch, height, 5);
  const last = points[points.length - 1];
  return (
    <Svg width={touch} height={height}>
      <Polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} stroke={colors.dim} strokeWidth={stroke.focus} strokeLinejoin="round" fill="none" />
      {points.slice(0, -1).map((p) => (
        <Circle key={p.x} cx={p.x} cy={p.y} r={3} fill={colors.bg} stroke={colors.dim} strokeWidth={stroke.focus} />
      ))}
      <Circle cx={last.x} cy={last.y} r={4.5} fill={colors.accent} />
    </Svg>
  );
}

function Details({ days, day }: { days: RingDay[]; day: RingDay }) {
  return (
    <View style={{ marginTop: space.xl, gap: space.s }}>
      <Text style={type.caption}>Lines show the last {daysShown} days</Text>
      <List>
        {linesFor(day).map(({ metric, title, show }) => {
          const n = day[metric];
          const [value, unit] = n == null ? ['–'] : show(n);
          const points = trend(days, day, metric);
          return (
            <View key={metric} accessible accessibilityLabel={`${title}, ${unit ? `${value} ${unit}` : value}`} style={[ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.s }]}>
              <Text style={[type.body, { flex: 1, color: colors.dim }]}>{title}</Text>
              {points.length > 1 ? <Trend values={points} /> : null}
              <Text style={[type.strong, { minWidth: touch * 2, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>
                {unit ? `${value} ` : value}
                {unit ? <Text style={type.caption}>{unit}</Text> : null}
              </Text>
            </View>
          );
        })}
      </List>
    </View>
  );
}

export function RingScreen() {
  const router = useRouter();
  const { link, days, at, loading, error, refresh } = useRing();
  const [refreshing, setRefreshing] = useState(false);
  const day = latestDay(days);

  const pull = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  if (link !== 'on') {
    return (
      <Screen title="Ring">
        {link === 'off' ? <EmptyState text="Connect your ring in Settings to see sleep and recovery." action={{ title: 'Open Settings', onPress: () => router.push('/settings') }} /> : null}
      </Screen>
    );
  }

  return (
    <Screen title="Ring" aside={day ? dayLabel(fromYmd(day.date)) : undefined} refreshing={refreshing} onRefresh={pull}>
      {day ? (
        <>
          <Recovery days={days} day={day} />
          <Details days={days} day={day} />
        </>
      ) : error ? null : (
        <EmptyState text={emptyWords(loading)} />
      )}
      <Problem subject="your ring data" text={error} />
      <Text style={[type.caption, { marginTop: space.xl }]}>
        Data from {source.credit}
        {day && at ? `, updated ${dayLabel(new Date(at))} ${hm(new Date(at))}` : ''}
      </Text>
    </Screen>
  );
}
