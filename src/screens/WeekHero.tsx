import { Text, View } from 'react-native';
import { WeekDots } from '../components/WeekDots';
import { trainedDates, weekDays, weekWords } from '../logic';
import { useApp } from '../state';
import { space, type, ui } from '../theme';

export function WeekHero() {
  const { brain, finished } = useApp();
  const week = weekDays(trainedDates(brain, finished));
  const words = weekWords(week.length);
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
