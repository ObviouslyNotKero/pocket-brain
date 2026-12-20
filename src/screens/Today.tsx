import { useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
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
import { space } from '../theme';
import { refreshAll } from '../lib/remote';
import { WeekHero } from './WeekHero';
import { WorkoutCard } from './WorkoutCard';

export function Today() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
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
      <RingCard />
      <WeatherCard />
      <CalendarCard />
      <TasksCard />
      <WorkoutCard />
      <View style={{ flexDirection: 'row', gap: space.m }}>
        <View style={{ flex: 1 }}>
          <MacrosCard style={{ flex: 1 }} />
        </View>
        <View style={{ flex: 1 }}>
          <DayLogCard style={{ flex: 1 }} />
        </View>
      </View>
      <DebriefCard />
    </Screen>
  );
}
