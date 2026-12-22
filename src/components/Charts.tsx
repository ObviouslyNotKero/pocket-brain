import { useId } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Polyline, Stop } from 'react-native-svg';
import { colors, radius, space, stroke, type, ui } from '../theme';
import { curve, plot } from './shapes';

export function Spark({ values, hue = colors.accent, width = 48, height = 40 }: { values: number[]; hue?: string; width?: number; height?: number }) {
  if (values.length === 0) return null;
  const points = plot(values, width, height, 5);
  const last = points[points.length - 1];
  return (
    <Svg width={width} height={height}>
      <Polyline points={points.map((p) => `${p.x},${p.y}`).join(' ')} stroke={colors.chart} strokeWidth={3} strokeLinejoin="round" fill="none" />
      {points.slice(0, -1).map((p) => (
        <Circle key={p.x} cx={p.x} cy={p.y} r={3} fill={colors.bg} stroke={colors.chart} strokeWidth={2} />
      ))}
      <Circle cx={last.x} cy={last.y} r={4.5} fill={hue} />
    </Svg>
  );
}

export function Area({ values, label, hue = colors.accent, height = 64 }: { values: number[]; label: string; hue?: string; height?: number }) {
  const id = `area${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  if (values.length < 2) return null;
  const line = curve(plot(values, 100, height * 0.6).map((p) => ({ x: p.x, y: p.y + 3 })));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={hue} stopOpacity={0.45} />
            <Stop offset="1" stopColor={hue} stopOpacity={0.12} />
          </LinearGradient>
        </Defs>
        <Path d={`${line} L 100 ${height} L 0 ${height} Z`} fill={`url(#${id})`} />
        <Path d={line} stroke={hue} strokeWidth={2} vectorEffect="non-scaling-stroke" fill="none" />
      </Svg>
    </View>
  );
}

export type Bar = { key: string; value: number; label?: string; text?: string };

type BarsProps = { data: Bar[]; label: string; hue?: string; highlight?: number; height?: number; from?: number; max?: number };

export function Bars({ data, label, hue = colors.accent, highlight, height = 64, from = 0, max }: BarsProps) {
  const top = max ?? Math.max(...data.map((d) => d.value), from);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[ui.row, { alignItems: 'flex-end', gap: space.xs }]}>
      {data.map((d, i) => (
        <View key={d.key} style={{ flex: 1, alignItems: 'center', gap: space.xs }}>
          {d.text ? (
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[type.small, { fontVariant: ['tabular-nums'] }]}>
              {d.text}
            </Text>
          ) : null}
          <View
            style={{
              width: '100%',
              maxWidth: 36,
              height: d.value <= from || top <= from ? 4 : Math.max(8, Math.min(1, (d.value - from) / (top - from)) * height),
              borderRadius: d.value <= from ? 2 : radius.cell,
              backgroundColor: i === highlight ? hue : d.value <= from ? colors.hairline : colors.chart,
            }}
          />
          {d.label == null ? null : (
            <Text maxFontSizeMultiplier={1.2} style={type.small}>
              {d.label}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

export type Cell = { key: string; level: number; today?: boolean; current?: boolean };

export function HeatGrid({ cells, label, columns = 10, hue }: { cells: Cell[]; label: string; columns?: number; hue?: string }) {
  const rows = Array.from({ length: Math.ceil(cells.length / columns) }, (_, i) => cells.slice(i * columns, (i + 1) * columns));
  const marked = cells.some((c) => c.current);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ gap: space.xs }}>
      {rows.map((row) => (
        <View key={row[0].key} style={[ui.row, { gap: space.xs }]}>
          {Array.from({ length: columns }, (_, i) => {
            const cell = row[i];
            if (!cell) return <View key={i} style={{ flex: 1 }} />;
            return (
              <View key={cell.key} style={{ flex: 1, height: 20, borderRadius: radius.cell, backgroundColor: colors.hairline, borderWidth: cell.today ? stroke.focus : 0, borderColor: colors.text, overflow: 'hidden' }}>
                {cell.level > 0 ? <View style={marked ? { flex: 1, backgroundColor: cell.current ? (hue ?? colors.accent) : colors.chart, opacity: 1 } : { flex: 1, backgroundColor: hue ?? colors.accent, opacity: 0.35 + 0.65 * Math.min(1, cell.level) }} /> : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function ProgressBar({ value, label, hue = colors.accent, height = 8 }: { value: number; label: string; hue?: string; height?: number }) {
  const part = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(part * 100) }}
      style={{ height, borderRadius: radius.pill, backgroundColor: colors.hairline, overflow: 'hidden' }}
    >
      <View style={{ height, width: `${part * 100}%`, borderRadius: radius.pill, backgroundColor: hue }} />
    </View>
  );
}
