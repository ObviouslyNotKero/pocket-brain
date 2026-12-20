import { ReactNode } from 'react';
import { StyleProp, Text, TextStyle, View, ViewStyle } from 'react-native';
import { colors, space, type, ui } from '../theme';

export type MetricSize = 'display' | 'metric' | 'inline';
export type MetricTone = 'default' | 'danger' | 'warn' | 'good';

type Props = {
  value: string;
  unit?: string;
  label?: string;
  compare?: string;
  size?: MetricSize;
  tone?: MetricTone;
  icon?: ReactNode;
  align?: 'start' | 'center';
  style?: StyleProp<ViewStyle>;
};

const number: Record<MetricSize, TextStyle> = { display: type.display, metric: type.metric, inline: type.strong };

const unitStyle: Record<MetricSize, TextStyle> = { display: type.unit, metric: type.caption, inline: type.caption };

const ink: Record<MetricTone, string | null> = { default: null, danger: colors.danger, warn: colors.warn, good: colors.good };

export function Metric({ value, unit, label, compare, size = 'metric', tone = 'default', icon, align = 'start', style }: Props) {
  const color = ink[tone];
  const centre = align === 'center';
  return (
    <View accessible accessibilityLabel={[label, unit ? `${value} ${unit}` : value, compare].filter(Boolean).join(', ')} style={[{ gap: space.xs, alignItems: centre ? 'center' : 'flex-start', flexShrink: 1 }, style]}>
      {label ? <Text style={[type.label, centre ? { textAlign: 'center' } : null]}>{label}</Text> : null}
      <View style={[ui.row, { gap: space.s, flexShrink: 1 }]}>
        {icon}
        <Text
          numberOfLines={size === 'display' ? 1 : undefined}
          adjustsFontSizeToFit={size === 'display'}
          maxFontSizeMultiplier={size === 'display' ? 1.2 : undefined}
          style={[number[size], { flexShrink: 1, fontVariant: ['tabular-nums'] }, color ? { color } : null]}
        >
          {unit ? `${value} ` : value}
          {unit ? <Text style={[unitStyle[size], color ? { color } : null]}>{unit}</Text> : null}
        </Text>
      </View>
      {compare ? <Text style={[type.caption, centre ? { textAlign: 'center' } : null]}>{compare}</Text> : null}
    </View>
  );
}
