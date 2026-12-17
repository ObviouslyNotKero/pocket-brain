import { Check } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { addDays, weekdays, ymd } from '../dates';
import { colors, hues, radius, type, ui } from '../theme';

export function WeekDots({ hit }: { hit: string[] }) {
  const now = new Date();
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  return (
    <View style={ui.between}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const done = hit.includes(ymd(d));
        const today = ymd(d) === ymd(now);
        return (
          <View key={i} accessible accessibilityLabel={`${weekdays[d.getDay()]}, ${done ? 'trained' : 'no workout'}`} style={{ alignItems: 'center', gap: 6 }}>
            <View
              style={{ width: 34, height: 28, borderRadius: radius.cell + 2, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? hues.gym : colors.raised, borderWidth: today ? 1.5 : 0, borderStyle: 'dashed', borderColor: colors.text }}
            >
              {done ? <Check size={16} color={colors.ink} strokeWidth={3} /> : null}
            </View>
            <Text style={[type.label, today ? { color: colors.text } : null]}>{weekdays[d.getDay()]}</Text>
          </View>
        );
      })}
    </View>
  );
}
