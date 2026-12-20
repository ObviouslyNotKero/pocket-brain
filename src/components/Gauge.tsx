import { ReactNode, useId } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { colors, space, tint } from '../theme';
import { arcPath, gaugeArcs } from './shapes';

type Props = {
  value: number;
  label: string;
  segments?: number[];
  hue?: string;
  size?: number;
  children?: ReactNode;
};

const sweep = 204;

export function Gauge({ value, label, segments = [1], hue = colors.accent, size: wanted = 300, children }: Props) {
  const size = Math.min(wanted, useWindowDimensions().width - space.m * 2);
  const glow = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const thick = size * 0.075;
  const r = (size - thick) / 2;
  const c = size / 2;
  const { arcs, knob } = gaugeArcs(value, segments, sweep, 14);
  const height = size * 0.66;
  const wide = size * 1.2;
  return (
    <View style={{ alignSelf: 'center', width: size, height }}>
      <Svg width={wide} height={wide} style={{ position: 'absolute', left: (size - wide) / 2, top: c - wide / 2, pointerEvents: 'none' }}>
        <Defs>
          <RadialGradient id={glow} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={hue} stopOpacity={0.24} />
            <Stop offset="0.55" stopColor={hue} stopOpacity={0.08} />
            <Stop offset="1" stopColor={hue} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={wide / 2} cy={wide / 2} r={wide / 2} fill={`url(#${glow})`} />
      </Svg>
      <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Svg width={size} height={height}>
          {arcs.map((a) => (
            <Path key={a.from} d={arcPath(c, c, r, a)} stroke={a.on ? tint(hue, 0.4) : colors.raised} strokeWidth={thick} strokeLinecap="round" fill="none" />
          ))}
          {knob == null ? null : <Path d={arcPath(c, c, r, { from: knob - 2, to: knob + 2 })} stroke={hue} strokeWidth={thick * 0.84} strokeLinecap="round" fill="none" />}
        </Svg>
      </View>
      <View style={{ position: 'absolute', left: thick * 2, right: thick * 2, top: size * 0.22, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
    </View>
  );
}
