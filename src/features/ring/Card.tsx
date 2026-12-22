import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem } from '../../components/Card';
import { ListRow } from '../../components/List';
import { Metric } from '../../components/Metric';
import { dayLabel, fromYmd, ymd } from '../../dates';
import { space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { latestDay, sleepWords } from './logic';
import { useRing } from './store';

export function RingPrompt() {
  const router = useRouter();
  return (
    <>
      <Text style={[type.caption, { marginBottom: space.m }]}>Connect your Ultrahuman ring in Settings to see sleep and recovery.</Text>
      <Button title="Open Settings" kind="ghost" onPress={() => router.push('/settings')} />
    </>
  );
}

export const emptyWords = (loading: boolean) => (loading ? 'Loading your ring data' : 'No ring data for the last 7 days. Sync your ring in the Ultrahuman app.');

export function RingCard() {
  const router = useRouter();
  const today = ymd(new Date(useNow()));
  const { link, days, loading, error } = useRing();
  const day = latestDay(days);

  if (link === 'checking') return null;
  if (link === 'off') {
    return (
      <View style={{ marginBottom: space.m }}>
        <ListRow label="Ring" detail="Connect it in Settings to see sleep and recovery" onPress={() => router.push('/settings')} />
      </View>
    );
  }

  return (
    <Card title="Ring" meta={day ? (day.date === today ? 'Today' : dayLabel(fromYmd(day.date))) : undefined} onOpen={() => router.push('/ring')}>
      {day ? (
        <View style={[ui.row, { alignItems: 'flex-start', gap: space.m }]}>
          <Metric value={day.recoveryScore == null ? '–' : String(day.recoveryScore)} compare="Recovery" style={{ flex: 1 }} />
          <Metric value={day.sleepMinutes == null ? '–' : sleepWords(day.sleepMinutes)} compare="Sleep" style={{ flex: 1.4 }} />
          <Metric value={day.hrvMs == null ? '–' : String(day.hrvMs)} unit={day.hrvMs == null ? undefined : 'ms'} compare="HRV" style={{ flex: 1 }} />
        </View>
      ) : null}
      {!day && !error ? <Text style={type.caption}>{emptyWords(loading)}</Text> : null}
      <Problem text={error} />
    </Card>
  );
}
