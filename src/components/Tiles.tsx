import { LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { colors, radius, space, type, ui } from '../theme';
import { Spark } from './Charts';
import { Metric } from './Metric';

export function Fact({ icon: Icon, text }: { icon?: LucideIcon; text: string }) {
  return (
    <View style={[ui.row, { gap: space.s, minHeight: 32, maxWidth: '100%', paddingHorizontal: space.m, paddingVertical: space.xs, borderRadius: radius.pill, backgroundColor: colors.raised }]}>
      {Icon ? <Icon size={16} color={colors.dim} /> : null}
      <Text style={[type.label, { flexShrink: 1 }]}>{text}</Text>
    </View>
  );
}

type MetricTileProps = { title: string; value: string; unit?: string; icon: LucideIcon; hue?: string; points?: number[]; selected?: boolean; onPress?: () => void };

export function MetricTile({ title, value, unit, points, selected, onPress }: MetricTileProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}, ${value}${unit ? ` ${unit}` : ''}`}
      accessibilityState={onPress ? { expanded: !!selected } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [ui.card, { flex: 1, justifyContent: 'space-between', gap: space.m, opacity: pressed ? 0.7 : 1 }, selected ? { borderColor: colors.selected } : null]}
    >
      <Metric value={value} unit={unit} label={title} />
      {points?.length ? <Spark values={points} /> : null}
    </Pressable>
  );
}
