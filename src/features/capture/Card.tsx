import { ArrowUp, X } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Waiting } from '../../components/Card';
import { Input } from '../../components/Input';
import { haptic } from '../../lib/haptics';
import { outbox, usePending } from '../../lib/queue';
import { useApp } from '../../state';
import { colors, radius, space, touch, type, ui } from '../../theme';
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
      haptic('success');
      setMessage(ready ? 'Captured' : 'Saved on this phone. Add your Tasks doc in Settings to send it.');
    } catch {
      setMessage("Couldn't save that on this phone. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View>
      <View style={[ui.row, { gap: space.s }]}>
        <Input
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          placeholder="Capture a thought"
          returnKeyType="send"
          submitBehavior="submit"
          style={{ flex: 1, borderRadius: radius.pill, paddingHorizontal: space.l }}
        />
        <IconButton
          icon={ArrowUp}
          label="Save capture"
          onPress={save}
          disabled={!text.trim() || saving}
          filled
          color={text.trim() ? colors.accentInk : colors.dim}
          style={[{ width: touch, height: touch }, text.trim() ? { backgroundColor: colors.accent } : null]}
        />
      </View>
      {pending.map((p) => (
        <View key={p.id} style={[ui.row, { marginTop: space.s, paddingLeft: space.l }]}>
          <Text style={[type.caption, { flex: 1 }]} numberOfLines={2}>
            {p.payload.line}
          </Text>
          <IconButton icon={X} label="Remove this capture" color={colors.dim} onPress={() => outbox.remove(p.id)} />
        </View>
      ))}
      <Waiting count={pending.length} error={pending.find((p) => p.error)?.error} />
    </View>
  );
}
