import { ChevronRight, Clock, LucideIcon, TriangleAlert } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { colors, space, type, ui } from '../theme';
import { IconTile } from './Tiles';

type Props = {
  title?: string;
  meta?: string;
  icon?: LucideIcon;
  hue?: string;
  action?: ReactNode;
  onPress?: () => void;
  onOpen?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function Card({ title, meta, icon, hue = colors.dim, action, onPress, onOpen, style, children }: Props) {
  const row = title ? (
    <View style={[ui.row, { gap: space.m, marginBottom: children ? space.m : 0, minHeight: 32 }]}>
      {icon ? <IconTile icon={icon} hue={hue} size={28} /> : null}
      <Text accessibilityRole={onOpen || onPress ? undefined : 'header'} style={[type.overline, { flex: 1 }]}>{title}</Text>
      {meta ? <Text style={type.meta}>{meta}</Text> : null}
      {action}
      {onOpen ? <ChevronRight size={20} color={colors.dim} /> : null}
    </View>
  ) : null;
  const head = onOpen ? (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${title}`} hitSlop={space.m} onPress={onOpen} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {row}
    </Pressable>
  ) : (
    row
  );
  if (!onPress) {
    return (
      <View style={[ui.card, style]}>
        {head}
        {children}
      </View>
    );
  }
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [ui.card, { opacity: pressed ? 0.7 : 1 }, style]}>
      {head}
      {children}
    </Pressable>
  );
}

export function Stat({ value, unit, caption, color }: { value: string; unit?: string; caption?: string; color?: string }) {
  return (
    <View>
      <Text style={[type.num, color ? { color } : null]}>
        {unit ? `${value} ` : value}
        {unit ? <Text style={type.dim}>{unit}</Text> : null}
      </Text>
      {caption ? <Text style={type.dim}>{caption}</Text> : null}
    </View>
  );
}

export function Waiting({ count, error }: { count: number; error?: string | null }) {
  if (count === 0) return null;
  return (
    <View style={[ui.row, { gap: 6, marginTop: space.s }]}>
      <Clock size={14} color={colors.warn} />
      <Text style={[type.dim, { color: colors.warn, flex: 1 }]}>
        {count === 1 ? 'Waiting to send' : `${count} waiting to send`}
        {error ? `: ${error}` : ''}
      </Text>
    </View>
  );
}

export function Problem({ text }: { text: string | null | undefined }) {
  if (!text) return null;
  return (
    <View style={[ui.row, { gap: 6, marginTop: space.s }]}>
      <TriangleAlert size={14} color={colors.danger} />
      <Text style={[type.dim, { color: colors.danger, flex: 1 }]}>Couldn&apos;t load: {text}</Text>
    </View>
  );
}
