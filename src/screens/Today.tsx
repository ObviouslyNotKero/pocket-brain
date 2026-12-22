import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton } from '../components/Button';
import { Screen } from '../components/Screen';
import { dayLabel } from '../dates';
import { CalendarCard } from '../features/calendar/Card';
import { CaptureCard } from '../features/capture/Card';
import { DayLogCard } from '../features/daylog/Card';
import { DebriefCard } from '../features/debrief/Card';
import { MacrosCard } from '../features/macros/Card';
import { RingCard } from '../features/ring/Card';
import { TasksCard } from '../features/tasks/Card';
import { WeatherCard } from '../features/weather/Card';
import { outbox } from '../lib/queue';
import { refreshAll } from '../lib/remote';
import { space } from '../theme';
import { WeekHero } from './WeekHero';
import { WorkoutCard } from './WorkoutCard';

const styles = StyleSheet.create({
  modules: { marginTop: space.xl },
  pair: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m },
  half: { flexGrow: 1, flexBasis: '40%' },
  full: { flexGrow: 1, flexBasis: '100%' },
});

export function Today() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const half = useWindowDimensions().fontScale >= 1.3 ? styles.full : styles.half;
  const refresh = async () => {
    setRefreshing(true);
    await outbox.flush();
    await refreshAll();
    setRefreshing(false);
  };
  return (
    <Screen
      tab
      title="Today"
      aside={dayLabel(new Date())}
      refreshing={refreshing}
      onRefresh={refresh}
      action={<IconButton icon={Settings} label="Settings" filled onPress={() => router.push('/settings')} />}
    >
      <CaptureCard />
      <WeekHero />
      <CalendarCard />
      <TasksCard />
      <View style={styles.modules}>
        <WorkoutCard />
        <View style={styles.pair}>
          <MacrosCard half={half} full={styles.full} />
          <DayLogCard half={half} full={styles.full} />
        </View>
        <RingCard />
        <WeatherCard />
        <DebriefCard />
      </View>
    </Screen>
  );
}
