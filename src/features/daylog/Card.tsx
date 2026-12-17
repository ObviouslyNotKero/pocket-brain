import { useRouter } from 'expo-router';
import { Clock3 } from 'lucide-react-native';
import { Text } from 'react-native';
import { Card, Problem, Stat, Waiting } from '../../components/Card';
import { ymd } from '../../dates';
import { ConnectPrompt } from '../../source';
import { hues, space, type } from '../../theme';
import { useNow } from '../../useNow';
import { fmtMins, fmtRange, onDay, totalMins } from './logic';
import { useDayLog } from './useDayLog';

export function DayLogCard() {
  const router = useRouter();
  const now = useNow();
  const { source, entries, waiting, loaded, loading, error } = useDayLog();
  const today = onDay(entries, ymd(new Date(now)));
  const last = today.at(0);

  return (
    <Card title="Day log" icon={Clock3} hue={hues.dayLog} onOpen={() => router.push('/log')}>
      {source.status !== 'ready' ? (
        <ConnectPrompt source={source} link="dayLog" what="log your day" />
      ) : last ? (
        <>
          <Stat value={fmtMins(totalMins(today))} unit="logged today" />
          <Text style={[type.dim, { marginTop: space.xs }]} numberOfLines={1}>
            Last: {last.activity}, {fmtRange(last)}
          </Text>
        </>
      ) : loaded || !error ? (
        <Text style={type.dim}>{loading && !loaded ? 'Loading' : 'Nothing logged today.'}</Text>
      ) : null}
      <Waiting count={waiting} />
      {source.status === 'ready' ? <Problem text={error} /> : null}
    </Card>
  );
}
