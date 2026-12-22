import { View } from 'react-native';
import { Bars } from '../../components/Charts';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/List';
import { Metric } from '../../components/Metric';
import { fromYmd, weekdays } from '../../dates';
import { space } from '../../theme';
import { dayName, Mood, moodStrip } from './logic';

export function MoodStrip({ moods, now }: { moods: Mood[]; now: Date }) {
  const { days, summary } = moodStrip(moods, now);
  const latest = days.findLastIndex((d) => d.mood !== null);
  return (
    <Section title="Mood, last 14 days">
      {latest < 0 ? (
        <EmptyState text="No mood logged in the last 14 days. The mood score in each debrief shows here." />
      ) : (
        <View style={{ gap: space.m }}>
          <Metric value={String(days[latest].mood)} unit={`out of 10, ${dayName(days[latest].date, now).toLowerCase()}`} />
          <Bars
            label={summary}
            highlight={latest}
            max={10}
            data={days.map(({ date, mood }) => ({ key: date, value: mood ?? 0, label: weekdays[fromYmd(date).getDay()][0], text: mood === null ? undefined : String(Math.round(mood)) }))}
          />
        </View>
      )}
    </Section>
  );
}
