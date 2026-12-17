import { useRouter } from 'expo-router';
import { Dumbbell, Play } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { WeekDots } from '../components/WeekDots';
import { ymd } from '../dates';
import { fmtClock, nextRoutine, trainedDates, weekDays } from '../logic';
import { useApp } from '../state';
import { useNow } from '../useNow';
import { hues, space, type } from '../theme';
import { useBegin } from './Gym';

export function WorkoutCard() {
  const { active, brain, finished, routines } = useApp();
  const router = useRouter();
  const begin = useBegin();
  const now = useNow();
  const week = weekDays(trainedDates(brain, finished));
  const trained = week.includes(ymd(new Date()));
  const done = [...finished].reverse().find((f) => f.date === ymd(new Date()));
  const next = nextRoutine(routines, finished);

  return (
    <Card
      title={active ? active.title : trained ? (done?.title ?? 'Workout done') : (next?.title ?? 'Workout')}
      icon={Dumbbell}
      hue={hues.gym}
      onOpen={() => router.push(active ? '/workout' : '/gym')}
    >
      <Text style={[type.dim, { marginBottom: space.m }]}>
        {active
          ? `In progress, ${fmtClock((now - active.startedAt) / 1000)}. Tap to resume.`
          : trained
            ? `Trained today. ${week.length} of 3 this week.`
            : `${week.length} of 3 this week.`}
      </Text>
      <WeekDots hit={week} />
      {!active && !trained && next ? (
        <View style={{ marginTop: space.l }}>
          <Button title={`Start ${next.title}`} icon={Play} onPress={() => begin(next)} />
        </View>
      ) : null}
    </Card>
  );
}
