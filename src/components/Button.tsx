import { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import { colors, radius, space, touch, type } from '../theme';

type Kind = 'primary' | 'ghost' | 'danger';

type Props = {
  title: string;
  onPress: () => void;
  kind?: Kind;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

const ink: Record<Kind, string> = { primary: colors.accentInk, ghost: colors.text, danger: colors.danger };

const slop = (size: number) => Math.max(0, (touch - size) / 2);

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: space.s, borderRadius: radius.pill, paddingHorizontal: space.l, paddingVertical: space.s, alignItems: 'center', justifyContent: 'center', minHeight: touch },
  primary: { backgroundColor: colors.accent },
  ghost: { backgroundColor: colors.raised },
  danger: { backgroundColor: colors.raised },
});

export function Button({ title, onPress, kind = 'primary', icon: Icon, style, disabled }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.box, styles[kind], { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }, style]}
    >
      {Icon ? <Icon size={20} color={ink[kind]} strokeWidth={2.25} /> : null}
      <Text style={[type.button, { color: ink[kind], flexShrink: 1, textAlign: 'center' }]}>{title}</Text>
    </Pressable>
  );
}

type IconProps = { icon: LucideIcon; label: string; onPress: () => void; color?: string; filled?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> };

const iconSize = 44;

export function IconButton({ icon: Icon, label, onPress, color = colors.text, filled, disabled, style }: IconProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      hitSlop={slop(iconSize)}
      style={({ pressed }) => [
        { width: iconSize, height: iconSize, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? colors.raised : 'transparent', opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Icon size={20} color={color} />
    </Pressable>
  );
}

const chipHeight = 36;

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      hitSlop={slop(chipHeight)}
      style={({ pressed }) => ({
        minHeight: chipHeight,
        maxWidth: '100%',
        justifyContent: 'center',
        paddingHorizontal: space.m,
        paddingVertical: space.s,
        borderRadius: radius.pill,
        backgroundColor: selected ? colors.selected : colors.raised,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text style={[type.label, { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}
