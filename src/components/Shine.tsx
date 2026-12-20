import { useId } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { colors, shineStrength } from '../theme';

export function Shine() {
  const { width } = useWindowDimensions();
  const id = `shine${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const height = width * 0.8;
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', top: 0, left: 0, right: 0, height, pointerEvents: 'none' }}>
      <Svg width={width} height={height}>
        <Defs>
          <RadialGradient id={id} cx="30%" cy="0%" rx="80%" ry="100%" fx="30%" fy="0%">
            <Stop offset="0" stopColor={colors.light} stopOpacity={shineStrength} />
            <Stop offset="0.5" stopColor={colors.light} stopOpacity={shineStrength * 0.25} />
            <Stop offset="1" stopColor={colors.light} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
