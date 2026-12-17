import { Pressable, StyleProp, Text, ViewStyle } from 'react-native';
import { colors, ui } from '../theme';

type Props = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function Button({ title, onPress, kind = 'primary', style, disabled }: Props) {
  const box = kind === 'primary' ? ui.button : kind === 'danger' ? [ui.ghost, { backgroundColor: '#3a1f22' }] : ui.ghost;
  const text = kind === 'primary' ? ui.buttonText : [ui.ghostText, kind === 'danger' ? { color: colors.danger } : null];
  return (
    <Pressable onPress={onPress} disabled={disabled} style={({ pressed }) => [box, style, { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 }]}>
      <Text style={text}>{title}</Text>
    </Pressable>
  );
}
