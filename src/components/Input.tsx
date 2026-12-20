import { ComponentProps } from 'react';
import { Text, TextInput, View } from 'react-native';
import { colors, fonts, radius, space, touch, type } from '../theme';

type Props = ComponentProps<typeof TextInput> & { label?: string };

export function Input({ label, style, multiline, ...rest }: Props) {
  const box = (
    <TextInput
      accessibilityLabel={label ?? rest.placeholder}
      placeholderTextColor={colors.faint}
      selectionColor={colors.accent}
      multiline={multiline}
      style={[
        { minWidth: 0, minHeight: multiline ? touch + space.l : touch, backgroundColor: colors.raised, color: colors.text, borderRadius: radius.field, paddingHorizontal: space.m, paddingVertical: space.s, fontFamily: fonts.regular, fontSize: type.body.fontSize },
        multiline ? { textAlignVertical: 'top' } : null,
        style,
      ]}
      {...rest}
    />
  );
  if (!label) return box;
  return (
    <View style={{ gap: space.s, marginBottom: space.m }}>
      <Text style={type.label}>{label}</Text>
      {box}
    </View>
  );
}
