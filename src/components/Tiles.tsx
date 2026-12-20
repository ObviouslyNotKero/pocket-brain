import { LucideIcon } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, radius, space, tint, type, ui } from '../theme';
import { Spark } from './Charts';
import { Metric } from './Metric';

export { Section } from './List';

export function IconTile({ icon: Icon, hue = colors.dim, size = 32 }: { icon: LucideIcon; hue?: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center', backgroundColor: tint(hue) }}>
      <Icon size={size * 0.56} color={hue} strokeWidth={2.25} />
    </View>
  );
}

export function Delta({ from, to }: { from: number; to: number }) {
  if (!from) return null;
  const pct = Math.round(((to - from) / from) * 100);
  return <Text style={[type.label, { color: pct > 0 ? colors.good : colors.dim, fontVariant: ['tabular-nums'] }]}>{`${pct > 0 ? '+' : ''}${pct}%`}</Text>;
}

export function Fact({ icon: Icon, text }: { icon?: LucideIcon; text: string }) {
  return (
    <View style={[ui.row, { gap: space.s, minHeight: 32, maxWidth: '100%', paddingHorizontal: space.m, paddingVertical: space.xs, borderRadius: radius.pill, backgroundColor: colors.raised }]}>
      {Icon ? <Icon size={16} color={colors.dim} /> : null}
      <Text style={[type.label, { flexShrink: 1 }]}>{text}</Text>
    </View>
  );
}

export function Tag({ text, hue = colors.accent }: { text: string; hue?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: space.s, paddingVertical: space.xs, borderRadius: radius.pill, backgroundColor: hue }}>
      <Text style={[type.small, { color: colors.accentInk }]}>{text}</Text>
    </View>
  );
}

type StatTileProps = { icon?: LucideIcon; value: string; caption: string; action?: ReactNode };

export function StatTile({ value, caption, action }: StatTileProps) {
  return (
    <View style={[ui.row, { flex: 1, alignItems: 'flex-start', gap: space.s, marginBottom: space.m }]}>
      <Metric value={value} label={caption} style={{ flex: 1 }} />
      {action}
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
