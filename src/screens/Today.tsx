import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { ReactNode, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton } from '../components/Button';
import { List, Section } from '../components/List';
import { Screen } from '../components/Screen';
import { dayLabel } from '../dates';
import { CalendarCard, CalendarSetup, useCalendarReady } from '../features/calendar/Card';
import { CaptureCard } from '../features/capture/Card';
import { DayLogCard } from '../features/daylog/Card';
import { DebriefCard } from '../features/debrief/Card';
import { MacrosCard } from '../features/macros/Card';
import { RingCard } from '../features/ring/Card';
import { TasksCard } from '../features/tasks/Card';
import { WeatherCard, WeatherSetup, useWeatherSetup } from '../features/weather/Card';
import { outbox } from '../lib/queue';
import { refreshAll } from '../lib/remote';
import { space } from '../theme';
import { useNow } from '../useNow';
import { TodayModule, todayOrder } from './todayOrder';
import { WeekHero } from './WeekHero';
import { WorkoutCard } from './WorkoutCard';

const styles = StyleSheet.create({
  modules: { marginTop: space.xl },
  pair: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.m },
  half: { flexGrow: 1, flexBasis: '40%' },
  full: { flexGrow: 1, flexBasis: '100%' },
  section: { marginTop: -space.m, marginBottom: space.l },
});

export function Today() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const half = useWindowDimensions().fontScale >= 1.3 ? styles.full : styles.half;
  const order = todayOrder(new Date(useNow()).getHours());
  const calendarReady = useCalendarReady();
  const weatherSetup = useWeatherSetup();
  const refresh = async () => {
    setRefreshing(true);
    await outbox.flush();
    await refreshAll();
    setRefreshing(false);
  };
  const modules: Record<TodayModule, ReactNode> = {
    brief: <DebriefCard key="brief" />,
    calendar: calendarReady ? (
      <View key="calendar" style={styles.section}>
        <CalendarCard />
      </View>
    ) : null,
    tasks: (
      <View key="tasks" style={styles.section}>
        <TasksCard />
      </View>
    ),
    ring: <RingCard key="ring" />,
    workout: <WorkoutCard key="workout" />,
    pair: (
      <View key="pair" style={styles.pair}>
        <MacrosCard half={half} full={styles.full} />
        <DayLogCard half={half} full={styles.full} />
      </View>
    ),
    weather: <WeatherCard key="weather" />,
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
      <View style={styles.modules}>{order.map((m) => modules[m])}</View>
      {!calendarReady || weatherSetup ? (
        <Section title="Set up">
          <List>
            {calendarReady ? null : <CalendarSetup />}
            {weatherSetup ? <WeatherSetup /> : null}
          </List>
        </Section>
      ) : null}
    </Screen>
  );
}
