import { Pressable, Text, View } from 'react-native';
import { colors, radius, space, touch, type } from '../theme';

type Props<T extends string> = { label: string; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void };

const inner = touch - space.xs * 2;

export function Segmented<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: 'row', padding: space.xs, borderRadius: radius.pill, backgroundColor: colors.raised }}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            hitSlop={{ top: space.xs, bottom: space.xs }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: inner,
              paddingHorizontal: space.s,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: radius.pill,
              backgroundColor: selected ? colors.selected : 'transparent',
              opacity: pressed ? 0.7 : 1,
            })}
          >
            <Text style={[type.label, { textAlign: 'center', color: selected ? colors.text : colors.dim }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
