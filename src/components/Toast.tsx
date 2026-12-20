import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { colors, radius, space, tabBarSpace, touch, type } from '../theme';

export function Toast() {
  const { message, setMessage, busy } = useApp();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(t);
  }, [message, setMessage]);
  const text = busy ? `${busy}…` : message;
  if (!text) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Dismiss"
      accessibilityLiveRegion="polite"
      onPress={() => setMessage(null)}
      style={{ position: 'absolute', left: space.m, right: space.m, bottom: insets.bottom + tabBarSpace, minHeight: touch, justifyContent: 'center', backgroundColor: colors.raised, borderRadius: radius.field, paddingVertical: space.s, paddingHorizontal: space.m }}
    >
      <Text style={[type.caption, { color: colors.text }]}>{text}</Text>
    </Pressable>
  );
}
