import { Pressable, Text, View } from 'react-native';
import { colors, fonts, radius } from '../theme';

type Props<T extends string> = { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void };

export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', padding: 4, borderRadius: radius.pill, backgroundColor: colors.raised }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={({ pressed }) => ({ flex: 1, minHeight: 44, paddingHorizontal: 8, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill, backgroundColor: selected ? colors.capsule : 'transparent', opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, textAlign: 'center', color: selected ? colors.text : colors.dim }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
