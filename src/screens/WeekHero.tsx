import { Text, View } from 'react-native';
import { WeekDots } from '../components/WeekDots';
import { trainedDates, weekDays, weekGoal } from '../logic';
import { useApp } from '../state';
import { space, type, ui } from '../theme';

export function WeekHero() {
  const { brain, finished } = useApp();
  const week = weekDays(trainedDates(brain, finished));
  const left = weekGoal - week.length;
  const words = left > 0 ? `${left} left of ${weekGoal} workouts` : `Week goal done, ${week.length} workouts`;
  return (
    <View style={{ marginTop: space.l, gap: space.s }}>
      <View accessible accessibilityLabel={`This week, ${words}`} style={[ui.between, { flexWrap: 'wrap', columnGap: space.m }]}>
        <Text style={type.label}>This week</Text>
        <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>{words}</Text>
      </View>
      <WeekDots hit={week} />
    </View>
  );
}
