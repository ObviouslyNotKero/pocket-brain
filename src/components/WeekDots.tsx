import { Check } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { addDays, weekdays, ymd } from '../dates';
import { colors, radius, type, ui } from '../theme';

export function DayDisc({ day, done, today, later }: { day: number; done?: boolean; today?: boolean; later?: boolean }) {
  return (
    <View
      style={{
        width: 38,
        height: 38,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.raised,
        borderWidth: today || done ? 1.5 : 0,
        borderColor: today ? colors.white : colors.accent,
      }}
    >
      <Text maxFontSizeMultiplier={1.2} style={[type.strong, { fontVariant: ['tabular-nums'], color: today ? colors.accent : later ? colors.dim : colors.text }]}>
        {day}
      </Text>
      {done ? (
        <View style={{ position: 'absolute', top: -5, right: -5, width: 18, height: 18, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent }}>
          <Check size={12} color={colors.accentInk} strokeWidth={3.5} />
        </View>
      ) : null}
    </View>
  );
}

export function WeekDots({ hit }: { hit: string[] }) {
  const now = new Date();
  const today = ymd(now);
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  return (
    <View style={ui.between}>
      {Array.from({ length: 7 }, (_, i) => {
        const d = addDays(monday, i);
        const key = ymd(d);
        const done = hit.includes(key);
        return (
          <View key={key} accessible accessibilityLabel={`${weekdays[d.getDay()]} ${d.getDate()}, ${done ? 'trained' : 'no workout'}`} style={{ alignItems: 'center', gap: 6 }}>
            <DayDisc day={d.getDate()} done={done} today={key === today} later={key > today} />
            <Text maxFontSizeMultiplier={1.2} style={[type.label, key === today ? { color: colors.text } : null]}>
              {weekdays[d.getDay()]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
