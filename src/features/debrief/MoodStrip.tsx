import { Smile } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Card } from '../../components/Card';
import { dayLabel, fromYmd } from '../../dates';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { Mood, moodStrip } from './logic';

const full = 48;

export function MoodStrip({ moods, now }: { moods: Mood[]; now: Date }) {
  const { days, summary } = moodStrip(moods, now);
  const empty = days.every((d) => d.mood === null);
  return (
    <Card title="Mood, last 14 days" icon={Smile} hue={hues.journal}>
      {empty ? (
        <Text style={type.dim}>No mood in the last 14 days. The app reads lines under a heading with &quot;mood&quot; in it, such as &quot;Mood and energy log&quot;.</Text>
      ) : (
        <View accessible accessibilityRole="image" accessibilityLabel={summary}>
          <View style={[ui.row, { gap: space.xs, alignItems: 'flex-end' }]}>
            {days.map(({ date, mood }) => (
              <View key={date} style={{ flex: 1, alignItems: 'center', gap: space.xs }}>
                <View style={{ width: '100%', height: mood === null ? space.xs : (full * mood) / 10, borderRadius: mood === null ? 2 : radius.cell, backgroundColor: mood === null ? colors.raised : hues.journal }} />
                <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[type.label, { fontVariant: ['tabular-nums'] }]}>
                  {mood === null ? '' : Math.round(mood)}
                </Text>
              </View>
            ))}
          </View>
          <View style={ui.between}>
            <Text style={type.label}>{dayLabel(fromYmd(days[0].date))}</Text>
            <Text style={type.label}>Today</Text>
          </View>
        </View>
      )}
    </Card>
  );
}
