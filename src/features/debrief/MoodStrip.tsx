import { Smile } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { Card, Stat } from '../../components/Card';
import { Bars } from '../../components/Charts';
import { fromYmd, weekdays } from '../../dates';
import { hues, space, type } from '../../theme';
import { dayName, Mood, moodStrip } from './logic';

const full = 64;

export function MoodStrip({ moods, now }: { moods: Mood[]; now: Date }) {
  const { days, summary } = moodStrip(moods, now);
  const latest = days.findLastIndex((d) => d.mood !== null);
  const best = Math.max(...days.map((d) => d.mood ?? 0));
  return (
    <Card title="Mood, last 14 days" icon={Smile} hue={hues.journal}>
      {latest < 0 ? (
        <Text style={type.dim}>No mood in the last 14 days. The app reads lines under a heading with &quot;mood&quot; in it, such as &quot;Mood and energy log&quot;.</Text>
      ) : (
        <View style={{ gap: space.m }}>
          <Stat value={String(days[latest].mood)} unit={`out of 10, ${dayName(days[latest].date, now).toLowerCase()}`} />
          <Bars
            label={summary}
            hue={hues.journal}
            highlight={latest}
            height={(full * best) / 10}
            data={days.map(({ date, mood }) => ({ key: date, value: mood ?? 0, label: weekdays[fromYmd(date).getDay()][0], text: mood === null ? undefined : String(Math.round(mood)) }))}
          />
        </View>
      )}
    </Card>
  );
}
