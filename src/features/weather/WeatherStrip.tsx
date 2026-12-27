import { useState } from 'react';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { haptic } from '../../lib/haptics';
import { colors, radius, space, type, ui, weather } from '../../theme';
import { useWeatherFonts } from './fonts';
import { degrees, Forecast, Hour, nextHours } from './logic';
import { turnRange } from './store';
import { labels, marks, Range, ranges, rainMarks, skyColor, skyWords, small, summary, tempColor, wetWords, windLevel, windWords } from './strip';

type Fonts = ReturnType<typeof useWeatherFonts>;
type GraphProps = { hours: Hour[]; range: Range; width: number; height: number; fonts: Fonts };

const windRow = 4;
const bar = { width: 346, height: 85, side: 73 };
const minus = (text: string) => text.replace('-', '\u2212');

function Graph({ hours, range, width, height, fonts }: GraphProps) {
  const column = width / hours.length;
  const temps = hours.map((h) => h.temp);
  const high = Math.max(...temps);
  const spread = Math.max(4, high - Math.min(...temps));
  const y = (temp: number) => height * 0.34 + ((high - temp) / spread) * height * 0.2;
  const x = (i: number) => column * (i + 0.5);
  const line = [`M 0 ${y(temps[0])}`, ...temps.map((t, i) => `L ${x(i)} ${y(t)}`), `L ${width} ${y(temps[temps.length - 1])}`].join(' ');
  const dot = Math.min(3, column * 0.36);
  const dash = Math.min(space.m, column * 0.6) / 2;
  const mostWind = Math.floor((height * 0.19) / windRow);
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
              <Circle key={k} cx={x(i)} cy={7 + k * 7} r={dot} fill={weather.snow} stroke={weather.ink} strokeWidth={0.5} />
            ) : (
              <Rect key={k} x={x(i) - Math.max(dot, dash)} y={7 - dot + k * 7} width={Math.max(dot, dash) * 2} height={dot * 2} rx={dot} fill={h.isDay === false ? weather.rain.night : weather.rain.day} />
            ),
          )}
          {Array.from({ length: Math.min(mostWind, windLevel(h.wind)) }, (_, k) => {
            const top = height - 3 - k * windRow;
            const left = x(i) - column * 0.36;
            return <Path key={k} d={`M ${left} ${top - 1.25} L ${left + column * 0.72} ${top} L ${left} ${top + 1.25} Z`} fill={weather.ink} />;
          })}
        </G>
      ))}
      {marks(hours, range).map((m) => {
        const end = m.i * column > width - space.xl;
        return (
          <G key={m.i}>
            <Line x1={m.i * column} x2={m.i * column} y1={y(temps[m.i])} y2={height} stroke={weather.ink} strokeWidth={1} />
            <SvgText x={m.i * column + (end ? -space.xs : space.xs)} y={height * 0.76} textAnchor={end ? 'end' : 'start'} fill={weather.ink} fontFamily={fonts.regular} fontSize={10}>
              {m.text}
            </SvgText>
          </G>
        );
      })}
      <Path d={line} stroke={weather.ink} strokeWidth={2.5} strokeLinejoin="round" fill="none" />
      {labels(hours).map((l) => {
        const w = 10 + l.text.length * 7;
        const cx = Math.min(width - w / 2 - 2, Math.max(w / 2 + 2, x(l.i)));
        return (
          <G key={l.i}>
            <Rect x={cx - w / 2} y={y(temps[l.i]) - 8} width={w} height={16} rx={8} fill={weather.ink} />
            <SvgText x={cx} y={y(temps[l.i]) + 4} textAnchor="middle" fill={tempColor(temps[l.i])} fontFamily={fonts.heavy} fontSize={13}>
              {minus(l.text)}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

function Now({ f, row, fonts }: { f: Forecast; row: boolean; fonts: Fonts }) {
  const wet = wetWords(f.code);
  const wetColor = wet === 'Dry' ? colors.dim : weather.rain.night;
  const wind = windWords(f.wind);
  if (row) {
    return (
      <View style={[ui.wrap, { alignItems: 'center', padding: space.s }]}>
        <Text style={[type.caption, { fontFamily: fonts.regular, color: wetColor }]}>{wet}</Text>
        <Text style={[type.caption, { fontFamily: fonts.regular }]}>{skyWords(f)}</Text>
        <Text style={[type.metric, { fontFamily: fonts.heavy, color: tempColor(f.temp) }]}>{minus(degrees(f.temp))}</Text>
        {wind ? <Text style={[type.caption, { fontFamily: fonts.regular }]}>{wind}</Text> : null}
      </View>
    );
  }
  const right = 65;
  const line = (y: number, words: string, color: string) => (
    <SvgText x={right} y={y} textAnchor="end" fill={color} fontFamily={fonts.regular} fontSize={small(words).size} letterSpacing={-0.35}>
      {small(words).text}
    </SvgText>
  );
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={[degrees(f.temp), wet, skyWords(f), wind].filter(Boolean).join(', ')} style={{ width: bar.side }}>
      <Svg width={bar.side} height={bar.height}>
        {line(16, wet, wetColor)}
        {line(30, skyWords(f), colors.dim)}
        <SvgText x={right - 14} y={61} textAnchor="end" fill={tempColor(f.temp)} fontFamily={fonts.heavy} fontSize={30} letterSpacing={-1}>
          {minus(String(Math.round(f.temp) || 0))}
        </SvgText>
        <SvgText x={right} y={48} textAnchor="end" fill={tempColor(f.temp)} fontFamily={fonts.heavy} fontSize={12.7}>
          °C
        </SvgText>
        {wind ? line(74, wind, colors.dim) : null}
      </Svg>
    </View>
  );
}

export function WeatherStrip({ f, now, range }: { f: Forecast; now: Date; range: Range }) {
  const [width, setWidth] = useState(0);
  const fonts = useWeatherFonts();
  const row = useWindowDimensions().fontScale >= 1.3;
  const hours = nextHours(f, now, ranges[range]);
  return (
    <View style={{ alignSelf: 'center', width: row ? '100%' : bar.width, marginHorizontal: row ? 0 : -space.m, flexDirection: row ? 'column' : 'row', borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.raised }}>
      <Now f={f} row={row} fonts={fonts} />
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
          style={({ pressed }) => ({ flex: row ? undefined : 1, height: bar.height, opacity: pressed ? 0.7 : 1 })}
        >
          {width > 0 ? <Graph hours={hours} range={range} width={width} height={bar.height} fonts={fonts} /> : null}
        </Pressable>
      ) : null}
    </View>
  );
}
