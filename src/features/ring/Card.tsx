import { useRouter } from 'expo-router';
import { HeartPulse } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem, Stat } from '../../components/Card';
import { dayLabel, fromYmd, ymd } from '../../dates';
import { hues, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { latestDay, sleepWords } from './logic';
import { source, useRing } from './store';

export function RingPrompt() {
  const router = useRouter();
  return (
    <>
      <Text style={[type.dim, { marginBottom: space.m }]}>Add your Ultrahuman token to see your sleep and recovery.</Text>
      <Button title="Add the token" kind="ghost" onPress={() => router.push('/settings')} />
    </>
  );
}

export const emptyWords = (loading: boolean) => (loading ? 'Loading your ring data' : 'No ring data for the last 7 days. Sync your ring in the Ultrahuman app.');

export function RingCard() {
  const router = useRouter();
  const today = ymd(new Date(useNow()));
  const { link, days, loading, error } = useRing();
  const day = latestDay(days);

  return (
    <Card title="Ring" icon={HeartPulse} hue={hues.recovery} onOpen={() => router.push('/ring')}>
      {link === 'off' ? <RingPrompt /> : null}
      {link === 'on' && day ? (
        <>
          <View style={[ui.row, { gap: space.m }]}>
            <View style={{ flex: 1 }}>
              <Stat value={day.recoveryScore == null ? '–' : String(day.recoveryScore)} caption="Recovery" />
            </View>
            <View style={{ flex: 1 }}>
              <Stat value={day.sleepMinutes == null ? '–' : sleepWords(day.sleepMinutes)} caption="Sleep" />
            </View>
            <View style={{ flex: 1 }}>
              <Stat value={day.hrvMs == null ? '–' : String(day.hrvMs)} unit={day.hrvMs == null ? undefined : 'ms'} caption="HRV" />
            </View>
          </View>
          <Text style={[type.label, { marginTop: space.s }]}>
            {day.date === today ? 'Today' : dayLabel(fromYmd(day.date))}, data from {source.credit}
          </Text>
        </>
      ) : null}
      {link === 'on' && !day && !error ? <Text style={type.dim}>{emptyWords(loading)}</Text> : null}
      {link === 'on' ? <Problem text={error} /> : null}
    </Card>
  );
}
