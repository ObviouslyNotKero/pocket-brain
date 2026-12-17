import { ComponentProps } from 'react';
import { Text, TextInput, View } from 'react-native';
import { colors, fonts, radius, space, type } from '../theme';

type Props = ComponentProps<typeof TextInput> & { label?: string };

export function Input({ label, style, multiline, ...rest }: Props) {
  const box = (
    <TextInput
      accessibilityLabel={label ?? rest.placeholder}
      placeholderTextColor={colors.faint}
      selectionColor={colors.accent}
      multiline={multiline}
      style={[
        { minWidth: 0, minHeight: multiline ? 76 : 48, backgroundColor: colors.raised, color: colors.text, borderRadius: radius.tile, paddingHorizontal: 14, paddingVertical: 12, fontFamily: fonts.medium, fontSize: 16 },
        multiline ? { textAlignVertical: 'top' } : null,
        style,
      ]}
      {...rest}
    />
  );
  if (!label) return box;
  return (
    <View style={{ gap: 6, marginBottom: space.m }}>
      <Text style={type.label}>{label}</Text>
      {box}
    </View>
  );
}
