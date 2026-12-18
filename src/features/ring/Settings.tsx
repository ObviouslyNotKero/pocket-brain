import { useRouter } from 'expo-router';
import { Check, HeartPulse } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem } from '../../components/Card';
import { Input } from '../../components/Input';
import { colors, hues, space, type } from '../../theme';
import { removeToken, saveToken, useRing } from './store';

const portal = 'https://vision.ultrahuman.com/developer-docs';

const notes = {
  saved: null,
  invalid: 'That does not look like an API token. Copy the whole token and paste it again.',
  failed: "Couldn't save the token on this phone. Try again.",
};

export function RingSettings() {
  const router = useRouter();
  const { link, error } = useRing();
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const on = link === 'on';

  const save = async () => {
    if (!text.trim()) return;
    const result = await saveToken(text);
    setNote(notes[result]);
    if (result !== 'failed') setText('');
  };

  const remove = async () => {
    const removed = await removeToken();
    setText('');
    setNote(removed ? null : "Couldn't remove the token. Try again.");
  };

  return (
    <Card title="Ultrahuman ring" icon={HeartPulse} hue={hues.recovery} action={on ? <Check accessibilityLabel="Token saved" size={20} color={colors.good} /> : null}>
      <Text style={type.dim}>Shows your sleep and recovery. The token is encrypted on this phone and is only sent to Ultrahuman.</Text>
      <Text accessibilityRole="link" onPress={() => Linking.openURL(portal).catch(() => {})} style={[type.link, { paddingVertical: space.m }]}>
        Make a personal API token
      </Text>
      <Input
        value={text}
        onChangeText={setText}
        onSubmitEditing={save}
        accessibilityLabel="Ultrahuman API token"
        placeholder={on ? 'Token saved. Paste to change' : 'Paste your token'}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
      />
      {note ? <Text style={[type.dim, { color: colors.danger, marginTop: space.s }]}>{note}</Text> : null}
      {on ? <Problem text={error} /> : null}
      <View style={{ gap: space.s, marginTop: space.m }}>
        {text.trim() || !on ? <Button title="Save token" kind="ghost" disabled={!text.trim()} onPress={save} /> : <Button title="Open ring data" kind="ghost" onPress={() => router.push('/ring')} />}
        {on ? <Button title="Remove token" kind="danger" onPress={remove} /> : null}
      </View>
    </Card>
  );
}
