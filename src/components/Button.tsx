import { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, fonts, radius, space } from '../theme';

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

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: space.s, borderRadius: radius.pill, paddingHorizontal: space.xl, paddingVertical: space.s, alignItems: 'center', justifyContent: 'center', minHeight: 44 },
  primary: { backgroundColor: colors.accent, minHeight: 52 },
  ghost: { backgroundColor: colors.raised },
  danger: { backgroundColor: colors.dangerDim },
  text: { fontFamily: fonts.semibold, fontSize: 16, flexShrink: 1, textAlign: 'center' },
  badge: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accentInk },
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
      {Icon && kind === 'primary' ? (
        <View style={styles.badge}>
          <Icon size={14} color={colors.accent} strokeWidth={3} />
        </View>
      ) : Icon ? (
        <Icon size={18} color={ink[kind]} />
      ) : null}
      <Text style={[styles.text, { color: ink[kind] }]}>{title}</Text>
    </Pressable>
  );
}

type IconProps = { icon: LucideIcon; label: string; onPress: () => void; color?: string; filled?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> };

export function IconButton({ icon: Icon, label, onPress, color = colors.text, filled, disabled, style }: IconProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? colors.raised : 'transparent', opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
        style,
      ]}
    >
      <Icon size={20} color={color} />
    </Pressable>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({ minHeight: 36, maxWidth: '100%', justifyContent: 'center', paddingHorizontal: 14, paddingVertical: space.s, borderRadius: radius.pill, backgroundColor: selected ? colors.white : colors.raised, opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: selected ? colors.ink : colors.text }}>{label}</Text>
    </Pressable>
  );
}
