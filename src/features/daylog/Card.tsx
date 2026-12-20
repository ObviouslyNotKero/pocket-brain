import { useRouter } from 'expo-router';
import { Clock3 } from 'lucide-react-native';
import { StyleProp, Text, View, ViewStyle } from 'react-native';
import { Card, Problem, Stat, Waiting } from '../../components/Card';
import { Bars } from '../../components/Charts';
import { fromYmd, weekdays, ymd } from '../../dates';
import { recentDays } from '../../logic';
import { ConnectPrompt } from '../../source';
import { hues, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { fmtMins, fmtRange, onDay, totalMins } from './logic';
import { useDayLog } from './useDayLog';

export function DayLogCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const router = useRouter();
  const now = useNow();
  const { source, entries, waiting, loaded, loading, error } = useDayLog();
  const today = onDay(entries, ymd(new Date(now)));
  const last = today.at(0);
  const week = recentDays([], 7, new Date(now)).map(({ date }) => ({ date, mins: totalMins(onDay(entries, date)) }));
  const showWeek = loaded && !error && week.slice(0, -1).some((d) => d.mins > 0);

  return (
    <Card title="Day log" icon={Clock3} hue={hues.dayLog} style={style} onOpen={() => router.push('/log')}>
      {source.status !== 'ready' ? (
        <ConnectPrompt source={source} link="dayLog" what="log your day" />
      ) : last ? (
        <>
          <View style={[ui.wrap, { alignItems: 'flex-end', justifyContent: 'space-between', gap: space.m }]}>
            <Stat value={fmtMins(totalMins(today))} caption="logged today" />
            {showWeek ? (
              <View style={{ width: 120 }}>
                <Bars
                  label={`Time logged in the last 7 days: ${fmtMins(week.reduce((n, d) => n + d.mins, 0))}`}
                  hue={hues.dayLog}
                  highlight={week.length - 1}
                  height={32}
                  data={week.map((d) => ({ key: d.date, value: d.mins, label: weekdays[fromYmd(d.date).getDay()][0] }))}
                />
              </View>
            ) : null}
          </View>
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
