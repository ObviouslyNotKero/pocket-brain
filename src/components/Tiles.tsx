import { LucideIcon } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { colors, radius, space, tint, type, ui } from '../theme';
import { Spark } from './Charts';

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
    <View style={[ui.row, { gap: 6, minHeight: 32, maxWidth: '100%', paddingHorizontal: space.m, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.raised }]}>
      {Icon ? <Icon size={15} color={colors.dim} /> : null}
      <Text style={[type.label, { fontSize: 13, lineHeight: 18, flexShrink: 1 }]}>{text}</Text>
    </View>
  );
}

export function Tag({ text, hue = colors.accent }: { text: string; hue?: string }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: hue }}>
      <Text style={[type.label, { color: colors.accentInk }]}>{text}</Text>
    </View>
  );
}

export function Section({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={[ui.between, { minHeight: 44, marginTop: space.s, marginBottom: space.xs }]}>
      <Text accessibilityRole="header" style={[type.h2, { flexShrink: 1 }]}>
        {title}
      </Text>
      {action}
    </View>
  );
}

type StatTileProps = { icon?: LucideIcon; value: string; caption: string; action?: ReactNode };

export function StatTile({ icon: Icon, value, caption, action }: StatTileProps) {
  return (
    <View accessible accessibilityLabel={`${value} ${caption}`} style={[ui.card, { flex: 1, alignItems: 'center', paddingHorizontal: space.s, gap: space.xs }]}>
      {Icon ? <Icon size={18} color={colors.dim} strokeWidth={2.25} /> : null}
      <Text style={type.num} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={[type.dim, { textAlign: 'center' }]}>{caption}</Text>
      {action ? <View style={{ position: 'absolute', top: space.s, right: space.m }}>{action}</View> : null}
    </View>
  );
}

type MetricTileProps = { title: string; value: string; unit?: string; icon: LucideIcon; hue?: string; points?: number[]; selected?: boolean; onPress?: () => void };

export function MetricTile({ title, value, unit, icon, hue = colors.mono, points, selected, onPress }: MetricTileProps) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}, ${value}${unit ? ` ${unit}` : ''}`}
      accessibilityState={onPress ? { expanded: !!selected } : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [ui.card, { flex: 1, minHeight: 128, justifyContent: 'space-between', gap: space.m, opacity: pressed ? 0.7 : 1 }, selected ? { borderColor: colors.mono } : null]}
    >
      <View style={[ui.row, { alignItems: 'flex-start', gap: space.s }]}>
        <Text style={[type.strong, { flex: 1 }]} numberOfLines={3}>
          {title}
        </Text>
        {points?.length ? <Spark values={points} hue={hue} /> : null}
      </View>
      <View style={[ui.row, { alignItems: 'flex-end', gap: space.s }]}>
        <Text style={[type.num, { flex: 1 }]} numberOfLines={1} adjustsFontSizeToFit>
          {unit ? `${value} ` : value}
          {unit ? <Text style={type.dim}>{unit}</Text> : null}
        </Text>
        <IconTile icon={icon} hue={hue} />
      </View>
    </Pressable>
  );
}
