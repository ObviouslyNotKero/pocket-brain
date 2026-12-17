import { Text, View } from 'react-native';
import { Gauge } from '../components/Gauge';
import { WeekDots } from '../components/WeekDots';
import { trainedDates, weekDays, weekGoal } from '../logic';
import { useApp } from '../state';
import { space, type } from '../theme';

export function WeekHero() {
  const { brain, finished } = useApp();
  const week = weekDays(trainedDates(brain, finished));
  const left = weekGoal - week.length;
  return (
    <View style={{ marginTop: space.s, marginBottom: space.xxl }}>
      <Gauge value={week.length / weekGoal} segments={Array.from({ length: weekGoal }, () => 1)} label={`${week.length} of ${weekGoal} workouts this week`}>
        <Text maxFontSizeMultiplier={1.2} style={type.hero}>
          {week.length}
          <Text style={[type.num, { letterSpacing: 0 }]}>/{weekGoal}</Text>
        </Text>
        <Text maxFontSizeMultiplier={1.2} style={type.dim}>
          {left > 0 ? `${left} more workout${left === 1 ? '' : 's'} this week` : 'Week goal done'}
        </Text>
      </Gauge>
      <View style={{ marginTop: space.l }}>
        <WeekDots hit={week} />
      </View>
    </View>
  );
}
