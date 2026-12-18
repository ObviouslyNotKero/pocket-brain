import { BedDouble, Footprints, Heart, HeartPulse, LucideIcon, Moon, Thermometer } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Card, Problem } from '../../components/Card';
import { Gauge } from '../../components/Gauge';
import { Screen } from '../../components/Screen';
import { MetricTile } from '../../components/Tiles';
import { dayLabel, fromYmd, hm } from '../../dates';
import { hues, space, type, ui } from '../../theme';
import { emptyWords, RingPrompt } from './Card';
import { latestDay, recoveryWords, signed, summary, trend } from './logic';
import { source, useRing } from './store';
import { Metric, RingDay } from './types';

type Tile = { metric: Metric; title: string; icon: LucideIcon; unit?: string; show: (n: number) => string };

const hours = (mins: number) => `${Math.floor(mins / 60)}h`;

const tilesFor = (day: RingDay): Tile[][] => [
  [
    { metric: 'sleepMinutes', title: 'Sleep', icon: BedDouble, show: hours },
    { metric: 'sleepScore', title: 'Sleep score', icon: Moon, unit: '/100', show: String },
  ],
  [
    { metric: 'hrvMs', title: 'HRV', icon: HeartPulse, unit: 'ms', show: String },
    { metric: 'restingHeartRateBpm', title: 'Resting heart rate', icon: Heart, unit: 'bpm', show: String },
  ],
  [
    day.skinTempC == null && day.skinTempDeviationC != null
      ? { metric: 'skinTempDeviationC', title: 'Skin temperature change', icon: Thermometer, unit: '°C', show: signed }
      : { metric: 'skinTempC', title: 'Skin temperature', icon: Thermometer, unit: '°C', show: (n) => n.toFixed(1) },
    { metric: 'steps', title: 'Steps', icon: Footprints, show: (n) => n.toLocaleString('en-US') },
  ],
];

function Recovery({ days, day }: { days: RingDay[]; day: RingDay }) {
  const score = day.recoveryScore;
  const words = recoveryWords(days, day);
  const line = summary(days, day);
  return (
    <View style={{ marginBottom: space.xl }}>
      <Gauge value={(score ?? 0) / 100} segments={[1, 1, 1, 1, 1]} hue={hues.recovery} label={score == null ? words : `${words}, ${score} out of 100`}>
        <Text style={type.hero}>
          {score ?? '–'}
          {score == null ? null : <Text style={type.dim}> /100</Text>}
        </Text>
        <Text style={type.dim}>{words}</Text>
      </Gauge>
      {line ? <Text style={[type.dim, { marginTop: space.m }]}>{line}</Text> : null}
    </View>
  );
}

function Tiles({ days, day }: { days: RingDay[]; day: RingDay }) {
  return tilesFor(day).map((row) => (
    <View key={row[0].title} style={[ui.row, { gap: space.m, alignItems: 'stretch' }]}>
      {row.map(({ metric, title, icon, unit, show }) => {
        const value = day[metric];
        return <MetricTile key={metric} title={title} icon={icon} hue={hues.recovery} value={value == null ? 'No data' : show(value)} unit={value == null ? undefined : metric === 'sleepMinutes' ? `${value % 60}m` : unit} points={trend(days, day, metric)} />;
      })}
    </View>
  ));
}

export function RingScreen() {
  const { link, days, at, loading, error, refresh } = useRing();
  const [refreshing, setRefreshing] = useState(false);
  const day = latestDay(days);

  const pull = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  if (link !== 'on') {
    return (
      <Screen title="Ring">
        {link === 'off' ? (
          <Card>
            <RingPrompt />
          </Card>
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen title="Ring" aside={day ? dayLabel(fromYmd(day.date)) : undefined} refreshing={refreshing} onRefresh={pull}>
      {day ? (
        <>
          <Recovery days={days} day={day} />
          <Tiles days={days} day={day} />
        </>
      ) : error ? null : (
        <Card>
          <Text style={type.dim}>{emptyWords(loading)}</Text>
        </Card>
      )}
      <Problem text={error} />
      <Text style={[type.dim, { marginTop: space.s, textAlign: 'center' }]}>
        Data from {source.credit}
        {day && at ? `, updated ${dayLabel(new Date(at))} ${hm(new Date(at))}` : ''}
      </Text>
    </Screen>
  );
}
