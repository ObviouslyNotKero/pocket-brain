import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Problem } from '../../components/Card';
import { Spark } from '../../components/Charts';
import { EmptyState } from '../../components/EmptyState';
import { List } from '../../components/List';
import { Metric } from '../../components/Metric';
import { Screen } from '../../components/Screen';
import { dayLabel, fromYmd, hm } from '../../dates';
import { colors, space, touch, type, ui } from '../../theme';
import { emptyWords } from './Card';
import { latestDay, recoveryWords, signed, sleepWords, summary, trend } from './logic';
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
  return (
    <View>
      <Metric size="display" value={score == null ? '–' : String(score)} unit={score == null ? undefined : 'of 100'} compare={recoveryWords(days, day)} />
      {line ? <Text style={[type.body, { marginTop: space.m }]}>{line}</Text> : null}
    </View>
  );
}

function Details({ days, day }: { days: RingDay[]; day: RingDay }) {
  return (
    <List style={{ marginTop: space.xl }}>
      {linesFor(day).map(({ metric, title, show }) => {
        const n = day[metric];
        const [value, unit] = n == null ? ['–'] : show(n);
        const points = trend(days, day, metric);
        return (
          <View key={metric} accessible accessibilityLabel={`${title}, ${unit ? `${value} ${unit}` : value}`} style={[ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.s }]}>
            <Text style={[type.body, { flex: 1, color: colors.dim }]}>{title}</Text>
            {points.length > 1 ? <Spark values={points} /> : null}
            <Text style={[type.strong, { minWidth: touch * 2, textAlign: 'right', fontVariant: ['tabular-nums'] }]}>
              {unit ? `${value} ` : value}
              {unit ? <Text style={type.caption}>{unit}</Text> : null}
            </Text>
          </View>
        );
      })}
    </List>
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
