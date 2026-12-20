import { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, space } from '../theme';
import { arcPath, gaugeArcs } from './shapes';

type Props = {
  value: number;
  label: string;
  segments?: number[];
  hue?: string;
  live?: boolean;
  size?: number;
  children?: ReactNode;
};

const sweep = 204;

const glow = Array.from({ length: 8 }, (_, i) => 3 - i * 0.25);

export function Gauge({ value, label, segments = [1], live, size: wanted = 300, children }: Props) {
  const size = Math.min(wanted, useWindowDimensions().width - space.m * 2);
  const thick = size * 0.075;
  const pad = live ? thick : 0;
  const r = (size - thick) / 2;
  const c = size / 2 + pad;
  const { arcs, knob } = gaugeArcs(value, segments, sweep, 14);
  const height = size * 0.66;
  const lit = arcs.filter((a) => a.on);
  return (
    <View style={{ alignSelf: 'center', width: size, height }}>
      <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ position: 'absolute', left: -pad, top: -pad }}>
        <Svg width={size + pad * 2} height={height + pad * 2}>
          {live
            ? glow.flatMap((w) => lit.map((a) => <Path key={`${w}-${a.from}`} d={arcPath(c, c, r, a)} stroke={colors.light} strokeOpacity={0.04} strokeWidth={thick * w} strokeLinecap="round" fill="none" />))
            : null}
          {arcs.map((a) => (
            <Path key={a.from} d={arcPath(c, c, r, a)} stroke={a.on ? colors.accent : colors.chart} strokeWidth={thick} strokeLinecap="round" fill="none" />
          ))}
          {knob == null ? null : <Path d={arcPath(c, c, r, { from: knob - 2, to: knob + 2 })} stroke={colors.text} strokeWidth={thick * 0.84} strokeLinecap="round" fill="none" />}
        </Svg>
      </View>
      <View style={{ position: 'absolute', left: thick * 2, right: thick * 2, top: size * 0.22, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
