import { useRouter } from 'expo-router';
import { Text, useWindowDimensions, View } from 'react-native';
import { Card, Problem } from '../../components/Card';
import { ListRow } from '../../components/List';
import { Metric } from '../../components/Metric';
import { dayLabel, fromYmd, ymd } from '../../dates';
import { space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { hasNight, latestDay, sleepWords } from './logic';
import { useRing } from './store';

export const emptyWords = (loading: boolean) => (loading ? 'Loading your ring data' : 'No ring data for the last 7 days. Open the Ultrahuman app to load it from your ring.');

export const noNightWords = 'No sleep recorded in the last 7 days. Wear your ring overnight to see recovery, sleep and HRV.';

export function RingCard() {
  const router = useRouter();
  const today = ymd(new Date(useNow()));
  const { link, days, loading, error } = useRing();
  const day = latestDay(days);
  const stack = useWindowDimensions().fontScale >= 1.3;

  if (link === 'checking') return null;
  if (link === 'off') {
    return (
      <View style={{ marginBottom: space.m }}>
        <ListRow label="Ring" detail="Connect it in Settings to see sleep and recovery" onPress={() => router.push('/settings')} />
      </View>
    );
  }

  return (
    <Card title="Ring" meta={day && hasNight(day) ? (day.date === today ? 'Today' : dayLabel(fromYmd(day.date))) : undefined} onOpen={() => router.push('/ring')}>
      {day && hasNight(day) ? (
        <View style={[stack ? null : ui.row, { alignItems: 'flex-start', gap: space.m }]}>
          <Metric value={day.recoveryScore == null ? '–' : String(day.recoveryScore)} compare="Recovery" style={stack ? null : { flex: 1 }} />
          <Metric value={day.sleepMinutes == null ? '–' : sleepWords(day.sleepMinutes)} compare="Sleep" style={stack ? null : { flex: 1.4 }} />
          <Metric value={day.hrvMs == null ? '–' : String(day.hrvMs)} unit={day.hrvMs == null ? undefined : 'ms'} compare="HRV" style={stack ? null : { flex: 1 }} />
        </View>
      ) : null}
      {day && !hasNight(day) ? <Text style={type.caption}>{noNightWords}</Text> : null}
      {!day && !error ? <Text style={type.caption}>{emptyWords(loading)}</Text> : null}
      <Problem subject="your ring data" text={error} />
    </Card>
  );
}
