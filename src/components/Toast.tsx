import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import { useApp } from '../state';
import { colors } from '../theme';

export function Toast() {
  const { message, setMessage, busy } = useApp();
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 5000);
    return () => clearTimeout(t);
  }, [message]);
  const text = busy ? `${busy}…` : message;
  if (!text) return null;
  return (
    <Pressable
      onPress={() => setMessage(null)}
      style={{ position: 'absolute', left: 16, right: 16, bottom: 28, backgroundColor: colors.raised, borderRadius: 12, padding: 14, borderWidth: 1, borderColor: colors.line }}
    >
      <Text style={{ color: colors.text, fontSize: 14 }}>{text}</Text>
    </Pressable>
  );
}
