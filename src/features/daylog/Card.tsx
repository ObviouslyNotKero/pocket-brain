import { useRouter } from 'expo-router';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { Card, Problem, Waiting } from '../../components/Card';
import { Metric } from '../../components/Metric';
import { ymd } from '../../dates';
import { SetupRow } from '../../screens/SetupRow';
import { space, type } from '../../theme';
import { useNow } from '../../useNow';
import { fmtMins, fmtRange, onDay, totalMins } from './logic';
import { useDayLog } from './useDayLog';

export function DayLogCard({ half, full }: { half?: StyleProp<ViewStyle>; full?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const now = useNow();
  const { source, entries, waiting, loaded, loading, error } = useDayLog();
  const today = onDay(entries, ymd(new Date(now)));
  const last = today.at(0);

  if (source.status !== 'ready') {
    return (
      <View style={full}>
        <SetupRow source={source} link="dayLog" label="Day log" file="Day log sheet" />
        <Waiting count={waiting} />
      </View>
    );
  }

  return (
    <Card title="Day log" style={last ? half : full} onOpen={() => router.push('/log')}>
      {last ? (
        <View style={{ gap: space.s }}>
          <Metric value={fmtMins(totalMins(today))} compare="logged today" />
          <Text style={type.caption} numberOfLines={2}>
            Last: {last.activity}, {fmtRange(last)}
          </Text>
        </View>
      ) : loaded || !error ? (
        <Text style={type.caption}>{loading && !loaded ? 'Loading your day log' : 'Nothing logged today.'}</Text>
      ) : null}
      <Waiting count={waiting} />
      <Problem subject="your Day log sheet" text={error} />
    </Card>
  );
}
