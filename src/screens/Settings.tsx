import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { ReactNode, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Waiting } from '../components/Card';
import { Input } from '../components/Input';
import { List, ListRow, Section } from '../components/List';
import { Screen } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { RingSettings } from '../features/ring/Settings';
import { StorageRow } from '../features/storage/StorageRow';
import { updateLabel } from '../lib/updates';
import { docIdFrom, sheetIdFrom } from '../links';
import { linkInfo } from '../source';
import { useApp } from '../state';
import { colors, space, touch, type, ui } from '../theme';
import { LinkKey } from '../types';

function Row({ label, detail, children }: { label: string; detail?: string; children?: ReactNode }) {
  return (
    <View style={[ui.row, { minHeight: touch, paddingVertical: space.s, gap: space.m }]}>
      <View style={{ flex: 1 }}>
        <Text style={type.strong}>{label}</Text>
        {detail ? <Text style={type.caption}>{detail}</Text> : null}
      </View>
      {children}
    </View>
  );
}

function Toggle({ label, detail, value, onChange }: { label: string; detail?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row label={label} detail={detail}>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.track }} thumbColor={value ? colors.accentInk : colors.text} />
    </Row>
  );
}

type LinkProps = {
  title: string;
  about: string;
  file: string;
  example: string;
  id: string;
  blocked: boolean;
  parse: (s: string) => string;
  onSave: (id: string) => void;
  onAllow: () => void;
};

function LinkRow({ title, about, file, example, id, blocked, parse, onSave, onAllow }: LinkProps) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const editing = !id || open;
  const status = !id ? 'Not set up' : blocked ? 'No access' : 'Linked';
  const save = () => {
    if (!text.trim()) return;
    const next = parse(text);
    if (!next) {
      Alert.alert(`That doesn't look like a ${file} link`, 'Copy the link from Share or the address bar and paste it here.');
      return;
    }
    setText('');
    setOpen(false);
    if (next !== id) onSave(next);
  };
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <View style={{ paddingBottom: editing || blocked ? space.m : 0 }}>
      <ListRow
        label={title}
        accessibilityLabel={`${title}, ${status}`}
        accessibilityHint={id ? (open ? 'Hides the link field' : 'Shows a field to paste a new link') : undefined}
        onPress={id ? () => setOpen(!open) : undefined}
        chevron={false}
        accessory={
          <>
            <Text style={[type.body, { color: blocked ? colors.danger : colors.dim }]}>{status}</Text>
            {id ? <Chevron size={20} color={colors.dim} /> : null}
          </>
        }
      />
      {!id ? <Text style={[type.caption, { marginBottom: space.s }]}>{about}</Text> : null}
      {editing ? (
        <Input
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          onBlur={save}
          accessibilityLabel={`${title} link`}
          placeholder={example}
          autoCapitalize="none"
          autoCorrect={false}
        />
      ) : null}
      {blocked ? <Button title="Allow access" kind="ghost" onPress={onAllow} style={{ marginTop: editing ? space.s : 0 }} /> : null}
    </View>
  );
}

const examples = { docs: 'docs.google.com/document/d/…', sheets: 'docs.google.com/spreadsheets/d/…' };

export function SettingsScreen() {
  const app = useApp();
  const router = useRouter();
  const { settings: s, setSettings } = app;
  const waiting = app.finished.filter((f) => !f.synced && !f.trial).length;

  const saveLink = async (key: LinkKey, id: string) => {
    setSettings({ ...s, links: { ...s.links, [key]: id } });
    if (app.account) await app.allow(linkInfo[key].access);
  };

  const toggleCalendar = async (on: boolean) => {
    if (on && app.account && !(await app.allow('calendar'))) return;
    setSettings({ ...s, calendar: on });
  };

  return (
    <Screen title="Settings">
      <Section title="Account" style={{ marginTop: space.s }}>
        {app.account ? (
          <Row label="Google account" detail={app.account.email}>
            <Button title="Sign out" kind="ghost" onPress={app.signOut} />
          </Row>
        ) : (
          <>
            <Row label="Google account" detail="Not signed in" />
            <Text style={[type.caption, { marginBottom: space.m }]}>Sign in to read and write your own files. Nothing goes through a server.</Text>
            <Button title="Sign in with Google" onPress={app.signIn} />
          </>
        )}
      </Section>

      <Section title="Sources">
        <List>
          {(Object.keys(linkInfo) as LinkKey[]).map((key) => {
            const info = linkInfo[key];
            return (
              <LinkRow
                key={key}
                title={info.title}
                about={info.about}
                file={info.file}
                example={examples[info.access === 'docs' ? 'docs' : 'sheets']}
                id={s.links[key]}
                blocked={!!app.account && !!s.links[key] && !app.access[info.access]}
                parse={info.access === 'docs' ? docIdFrom : sheetIdFrom}
                onSave={(id) => saveLink(key, id)}
                onAllow={() => app.allow(info.access)}
              />
            );
          })}
          <Toggle label="Show my calendar on Today" detail="The app only reads your calendar." value={s.calendar} onChange={toggleCalendar} />
          <ListRow label="Saved places" detail="Weather on Today" onPress={() => router.push('/weather')} />
        </List>
      </Section>

      <Section title="Gym">
        <List>
          <LinkRow
            title="Gym log"
            about="Your workout history. Missing tabs are added for you."
            file="Google Sheet"
            example={examples.sheets}
            id={s.sheetId}
            blocked={!!app.account && !!s.sheetId && !app.access.sheets}
            parse={sheetIdFrom}
            onSave={(id) => setSettings({ ...s, sheetId: id })}
            onAllow={() => app.allow('sheets')}
          />
          <Toggle
            label="Send workouts to this sheet"
            detail={s.writeToSheet ? undefined : 'Turn this on once you stop logging workouts in another app, or each workout lands in the sheet twice. Until then the newest 60 workouts stay on this phone.'}
            value={s.writeToSheet}
            onChange={(v) => setSettings({ ...s, writeToSheet: v })}
          />
        </List>
        <Waiting count={waiting} />
        {waiting > 0 || (app.account && s.sheetId) ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.m }}>
            {waiting > 0 ? <Button title={waiting === 1 ? 'Send 1 workout' : `Send ${waiting} workouts`} kind="ghost" onPress={app.syncAll} /> : null}
            {app.account && s.sheetId ? <Button title="Reload history" kind="ghost" onPress={app.refresh} /> : null}
          </View>
        ) : null}
      </Section>

      <Section title="Ring">
        <RingSettings />
      </Section>

      <Section title="App">
        <List>
          <View style={{ paddingVertical: space.s, gap: space.s }}>
            <Text style={type.strong}>When I tick a task</Text>
            <Segmented
              label="When I tick a task"
              value={s.taskDone}
              options={[
                { value: 'strike', label: 'Strike through' },
                { value: 'delete', label: 'Delete the line' },
              ]}
              onChange={(taskDone) => setSettings({ ...s, taskDone })}
            />
          </View>
          <Toggle label="Vibrate on taps and saves" detail="The rest timer still buzzes when rest ends." value={s.haptics} onChange={(haptics) => setSettings({ ...s, haptics })} />
          <StorageRow />
        </List>
        <Text style={[type.caption, { marginTop: space.m }]}>{updateLabel()}</Text>
      </Section>
    </Screen>
  );
}
