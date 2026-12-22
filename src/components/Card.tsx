import { ChevronRight, Clock, LucideIcon, TriangleAlert } from 'lucide-react-native';
import { ReactNode } from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { colors, space, touch, type, ui } from '../theme';
import { Metric } from './Metric';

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

export function Card({ title, meta, action, onPress, onOpen, style, children }: Props) {
  const row = title ? (
    <View style={[ui.row, { gap: space.s, marginBottom: children ? space.s : 0, minHeight: onOpen || action ? touch : undefined }]}>
      <Text accessibilityRole={onOpen || onPress ? undefined : 'header'} style={[type.label, { flex: 1 }]}>
        {title}
      </Text>
      {meta ? <Text style={[type.caption, { flexShrink: 1, textAlign: 'right' }]}>{meta}</Text> : null}
      {action}
      {onOpen ? <ChevronRight size={20} color={colors.dim} /> : null}
    </View>
  ) : null;
  const head = onOpen ? (
    <Pressable accessibilityRole="button" accessibilityLabel={`Open ${title}`} onPress={onOpen} style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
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

export function Stat({ value, unit, caption }: { value: string; unit?: string; caption?: string }) {
  return <Metric value={value} unit={unit} label={caption} />;
}

export function Waiting({ count, error }: { count: number; error?: string | null }) {
  if (count === 0) return null;
  return (
    <View style={[ui.row, { gap: space.s, marginTop: space.s }]}>
      <Clock size={16} color={colors.warn} />
      <Text style={[type.caption, { color: colors.warn, flex: 1 }]}>
        {count === 1 ? 'Waiting to send' : `${count} waiting to send`}
        {error ? `: ${error}` : ''}
      </Text>
    </View>
  );
}

export function Problem({ text, subject }: { text: string | null | undefined; subject?: string }) {
  if (!text) return null;
  return (
    <View style={[ui.row, { gap: space.s, marginTop: space.s }]}>
      <TriangleAlert size={16} color={colors.danger} />
      <Text style={[type.caption, { color: colors.danger, flex: 1 }]}>{subject ? `Couldn't load ${subject}: ${text}` : `Couldn't load: ${text}`}</Text>
    </View>
  );
}
