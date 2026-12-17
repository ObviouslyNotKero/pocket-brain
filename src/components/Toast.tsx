import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { colors, radius, space, tabBarSpace, type } from '../theme';

export function Toast() {
  const { message, setMessage, busy } = useApp();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(t);
  }, [message, setMessage]);
  const text = busy ? `${busy}...` : message;
  if (!text) return null;
  return (
    <Pressable
      accessibilityLiveRegion="polite"
      onPress={() => setMessage(null)}
      style={{ position: 'absolute', left: space.l, right: space.l, bottom: insets.bottom + tabBarSpace, backgroundColor: colors.raised, borderRadius: radius.card, paddingVertical: 14, paddingHorizontal: space.xl, borderWidth: 1, borderColor: colors.line }}
    >
      <Text style={[type.body, { fontSize: 14, lineHeight: 20 }]}>{text}</Text>
    </Pressable>
  );
}
