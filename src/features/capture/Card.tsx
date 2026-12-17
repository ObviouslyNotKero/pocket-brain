import * as Haptics from 'expo-haptics';
import { ArrowUp, X } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Waiting } from '../../components/Card';
import { Input } from '../../components/Input';
import { outbox, usePending } from '../../lib/queue';
import { useApp } from '../../state';
import { colors, radius, space, type, ui } from '../../theme';
import { Capture, captureOf } from './logic';

export function CaptureCard() {
  const { account, settings, setMessage } = useApp();
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = usePending<Capture>('capture');
  const ready = !!account && !!settings.links.hub;

  const save = async () => {
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      await outbox.add('capture', captureOf(text, new Date()));
      setText('');
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setMessage(ready ? 'Captured' : 'Saved on your phone. Link a doc in Settings to send it.');
    } catch {
      setMessage('Could not save that on your phone. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ marginBottom: space.m }}>
      <View style={[ui.row, { gap: space.s }]}>
        <Input
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          placeholder="Capture a thought"
          returnKeyType="send"
          submitBehavior="submit"
          style={{ flex: 1, minHeight: 52, borderRadius: radius.pill, paddingHorizontal: space.xl }}
        />
        <IconButton
          icon={ArrowUp}
          label="Save to quick capture"
          onPress={save}
          disabled={!text.trim() || saving}
          color={colors.accentInk}
          style={{ width: 52, height: 52, borderRadius: radius.pill, backgroundColor: colors.accent }}
        />
      </View>
      {pending.map((p) => (
        <View key={p.id} style={[ui.row, { marginTop: space.s, paddingLeft: space.xl }]}>
          <Text style={[type.dim, { flex: 1 }]} numberOfLines={2}>
            {p.payload.line}
          </Text>
          <IconButton icon={X} label="Remove this capture" color={colors.dim} onPress={() => outbox.remove(p.id)} />
        </View>
      ))}
      <Waiting count={pending.length} error={pending.find((p) => p.error)?.error} />
    </View>
  );
}
