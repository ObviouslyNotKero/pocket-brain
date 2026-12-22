import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Problem } from '../../components/Card';
import { Input } from '../../components/Input';
import { ListRow } from '../../components/List';
import { colors, space, type, ui } from '../../theme';
import { removeToken, saveToken, useRing } from './store';

const portal = 'https://vision.ultrahuman.com/developer-docs';

const notes = {
  saved: null,
  invalid: "That doesn't look like an API token. Copy the whole token and paste it again.",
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
    <View>
      <ListRow label="Ultrahuman ring" detail={on ? undefined : 'Shows your sleep and recovery. The token is encrypted on this phone and is only sent to Ultrahuman.'} value={on ? 'Token saved' : 'No token'} accessory={on ? <Check size={20} color={colors.good} /> : null} />
      {on ? null : (
        <Text accessibilityRole="link" onPress={() => Linking.openURL(portal).catch(() => {})} style={[type.link, { paddingVertical: space.m }]}>
          Make a personal API token
        </Text>
      )}
      <Text style={[type.label, { marginTop: on ? space.s : 0, marginBottom: space.s }]}>API token</Text>
      <Input
        value={text}
        onChangeText={setText}
        onSubmitEditing={save}
        accessibilityLabel="Ultrahuman API token"
        placeholder={on ? 'Token saved. Paste a new one to change it.' : 'Paste your token'}
        secureTextEntry
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        importantForAutofill="no"
      />
      {note ? <Text style={[type.caption, { color: colors.danger, marginTop: space.s }]}>{note}</Text> : null}
      {on ? <Problem subject="your ring data" text={error} /> : null}
      <View style={[ui.wrap, { marginTop: space.m }]}>
        {text.trim() || !on ? <Button title="Save token" kind="ghost" disabled={!text.trim()} onPress={save} /> : <Button title="Open Ring" kind="ghost" onPress={() => router.push('/ring')} />}
        {on ? <Button title="Remove token" kind="danger" onPress={remove} /> : null}
      </View>
    </View>
  );
}
