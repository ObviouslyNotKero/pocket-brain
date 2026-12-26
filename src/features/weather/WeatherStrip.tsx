import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { haptic } from '../../lib/haptics';
import { fonts, radius, space, type, ui, weather } from '../../theme';
import { degrees, Forecast, Hour, nextHours } from './logic';
import { turnRange } from './store';
import { labels, marks, Range, ranges, rainMarks, skyColor, skyWords, summary, tempColor, wetWords, windLevel, windWords } from './strip';

type GraphProps = { hours: Hour[]; range: Range; width: number; height: number };

const windRow = 5;

function Graph({ hours, range, width, height }: GraphProps) {
  const column = width / hours.length;
  const temps = hours.map((h) => h.temp);
  const high = Math.max(...temps);
  const spread = Math.max(4, high - Math.min(...temps));
  const y = (temp: number) => height * 0.32 + ((high - temp) / spread) * height * 0.24;
  const x = (i: number) => column * (i + 0.5);
  const line = [`M 0 ${y(temps[0])}`, ...temps.map((t, i) => `L ${x(i)} ${y(t)}`), `L ${width} ${y(temps[temps.length - 1])}`].join(' ');
  const dot = Math.min(3, column * 0.36);
  const dash = Math.min(space.m, column * 0.6) / 2;
  const mostWind = Math.floor((height * 0.24) / windRow);
  return (
    <Svg width={width} height={height}>
      {hours.map((h, i) => (
        <Rect key={h.time} x={i * column} width={column + 0.5} height={height} fill={skyColor(h.isDay, h.cloud)} />
      ))}
      {hours.map((h, i) => {
        const next = temps[i + 1] ?? h.temp;
        const before = temps[i - 1] ?? h.temp;
        const left = i * column;
        const from = i === 0 ? y(h.temp) : (y(before) + y(h.temp)) / 2;
        const to = i === hours.length - 1 ? y(h.temp) : (y(h.temp) + y(next)) / 2;
        return <Path key={h.time} d={`M ${left} ${from} L ${x(i)} ${y(h.temp)} L ${left + column + 0.5} ${to} V ${height} H ${left} Z`} fill={tempColor(h.temp)} />;
      })}
      {hours.map((h, i) => (
        <G key={h.time}>
          {Array.from({ length: rainMarks(h.wet) }, (_, k) =>
            h.snow ? (
              <Circle key={k} cx={x(i)} cy={space.s + k * space.s} r={dot} fill={weather.snow} stroke={weather.ink} strokeWidth={0.5} />
            ) : (
              <Rect key={k} x={x(i) - Math.max(dot, dash)} y={space.s - dot + k * space.s} width={Math.max(dot, dash) * 2} height={dot * 2} rx={dot} fill={h.isDay === false ? weather.rain.night : weather.rain.day} />
            ),
          )}
          {Array.from({ length: Math.min(mostWind, windLevel(h.wind)) }, (_, k) => {
            const top = height - space.xs - k * windRow;
            const left = x(i) - column * 0.36;
            return <Path key={k} d={`M ${left} ${top - 1.5} L ${left + column * 0.72} ${top} L ${left} ${top + 1.5} Z`} fill={weather.ink} />;
          })}
        </G>
      ))}
      {marks(hours, range).map((m) => {
        const end = m.i * column > width - space.xl;
        return (
          <G key={m.i}>
            <Line x1={m.i * column} x2={m.i * column} y1={y(temps[m.i])} y2={height} stroke={weather.ink} strokeWidth={1} />
            <SvgText x={m.i * column + (end ? -space.xs : space.xs)} y={height * 0.76} textAnchor={end ? 'end' : 'start'} fill={weather.ink} fontFamily={fonts.semibold} fontSize={12}>
              {m.text}
            </SvgText>
          </G>
        );
      })}
      <Path d={line} stroke={weather.ink} strokeWidth={3} strokeLinejoin="round" fill="none" />
      {labels(hours).map((l) => {
        const w = 12 + l.text.length * 8;
        const cx = Math.min(width - w / 2 - 2, Math.max(w / 2 + 2, x(l.i)));
        return (
          <G key={l.i}>
            <Rect x={cx - w / 2} y={y(temps[l.i]) - 11} width={w} height={22} rx={11} fill={weather.ink} />
            <SvgText x={cx} y={y(temps[l.i]) + 5} textAnchor="middle" fill={tempColor(temps[l.i])} fontFamily={fonts.bold} fontSize={14}>
              {l.text}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function Now({ f, row }: { f: Forecast; row: boolean }) {
  const wet = wetWords(f.code);
  const wind = windWords(f.wind);
  const words = [type.caption, { textAlign: row ? ('left' as const) : ('right' as const) }];
  return (
    <View style={row ? [ui.wrap, { alignItems: 'center' }] : { width: 104, alignItems: 'flex-end', justifyContent: 'center' }}>
      <Text style={[words, wet === 'Dry' ? null : { color: weather.rain.night }]}>{wet}</Text>
      <Text style={words}>{skyWords(f)}</Text>
      <Text style={[type.title, { fontSize: 40, lineHeight: 44, color: tempColor(f.temp), fontVariant: ['tabular-nums'] }]}>{degrees(f.temp)}</Text>
      {wind ? <Text style={words}>{wind}</Text> : null}
    </View>
  );
}

export function WeatherStrip({ f, now, range, height = 128 }: { f: Forecast; now: Date; range: Range; height?: number }) {
  const [width, setWidth] = useState(0);
  const row = useWindowDimensions().fontScale >= 1.3;
  const hours = nextHours(f, now, ranges[range]);
  return (
    <View style={{ flexDirection: row ? 'column' : 'row', gap: space.m }}>
      <Now f={f} row={row} />
      {hours.length ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={summary(hours)}
          accessibilityHint="Changes how many hours show"
          onPress={() => {
            haptic('tick');
            turnRange();
          }}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={({ pressed }) => ({ flex: row ? undefined : 1, height, borderRadius: radius.field, overflow: 'hidden', opacity: pressed ? 0.7 : 1 })}
        >
          {width > 0 ? <Graph hours={hours} range={range} width={width} height={height} /> : null}
        </Pressable>
      ) : null}
    </View>
  );
}
