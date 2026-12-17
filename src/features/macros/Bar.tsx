import { View } from 'react-native';
import { colors, hues, radius } from '../../theme';
import { Standing } from './logic';

export function Bar({ label, value, height }: { label: string; value: Standing; height: number }) {
  if (value.share == null) return null;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value.share * 100), text: value.text }}
      style={{ height, borderRadius: radius.pill, backgroundColor: colors.raised, overflow: 'hidden' }}
    >
      <View style={{ height, width: `${value.share * 100}%`, borderRadius: radius.pill, backgroundColor: value.state === 'over' ? colors.danger : hues.food }} />
    </View>
  );
}
