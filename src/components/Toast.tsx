import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { colors, radius, space, tabBarSpace, touch, type } from '../theme';

export const toastTime = (text: string) => Math.max(4000, text.split(/\s+/).filter(Boolean).length * 400 + 2000);

export function Toast() {
  const { message, setMessage, busy } = useApp();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), toastTime(message));
    return () => clearTimeout(t);
  }, [message, setMessage]);
  const text = busy ?? message;
  return (
    <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: space.m, right: space.m, bottom: insets.bottom + tabBarSpace, pointerEvents: 'box-none' }}>
      {text ? (
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Dismiss"
          onPress={() => setMessage(null)}
          style={{ minHeight: touch, justifyContent: 'center', backgroundColor: colors.raised, borderRadius: radius.field, paddingVertical: space.s, paddingHorizontal: space.m }}
        >
          <Text style={[type.caption, { color: colors.text }]}>{text}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
