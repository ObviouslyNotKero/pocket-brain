import { Text, View } from 'react-native';
import { addDays, weekdays, ymd } from '../dates';
import { colors, radius, space, stroke, touch, type, ui } from '../theme';

const disc = touch - space.s;

export function DayDisc({ day, done, today, later }: { day: number; done?: boolean; today?: boolean; later?: boolean }) {
  return (
    <View
      style={{
        width: disc,
        height: disc,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: done ? colors.accent : colors.bg,
        borderWidth: today ? stroke.focus : stroke.hair,
        borderColor: today ? colors.text : done ? colors.accent : colors.hairline,
      }}
    >
      <Text maxFontSizeMultiplier={1.2} style={[type.strong, { fontVariant: ['tabular-nums'], color: done ? colors.accentInk : later ? colors.dim : colors.text }]}>
        {day}
      </Text>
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
          <View key={key} accessible accessibilityLabel={`${weekdays[d.getDay()]} ${d.getDate()}, ${done ? 'trained' : 'no workout'}`} style={{ alignItems: 'center', gap: space.s }}>
            <DayDisc day={d.getDate()} done={done} today={key === today} later={key > today} />
            <Text maxFontSizeMultiplier={1.2} style={[type.small, key === today ? { color: colors.text } : null]}>
              {weekdays[d.getDay()]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
