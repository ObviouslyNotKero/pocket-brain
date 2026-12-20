import { useRouter } from 'expo-router';
import { Apple, BookOpen, CalendarDays, Check, ChevronRight, Clock3, CloudSun, Dumbbell, ListTodo, LucideIcon, Sunrise, UserRound } from 'lucide-react-native';
import { ReactNode, useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import { Button } from '../components/Button';
import { Card, Waiting } from '../components/Card';
import { Input } from '../components/Input';
import { Screen } from '../components/Screen';
import { Segmented } from '../components/Segmented';
import { RingSettings } from '../features/ring/Settings';
import { updateLabel } from '../lib/updates';
import { docIdFrom, sheetIdFrom } from '../links';
import { linkInfo } from '../source';
import { useApp } from '../state';
import { colors, hues, space, type, ui } from '../theme';
import { LinkKey } from '../types';

const hueOf: Record<LinkKey, string> = { hub: hues.tasks, dayLog: hues.dayLog, macros: hues.food, journal: hues.journal, briefs: hues.journal };
const iconOf: Record<LinkKey, LucideIcon> = { hub: ListTodo, dayLog: Clock3, macros: Apple, journal: BookOpen, briefs: Sunrise };

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={[ui.between, { gap: space.m, minHeight: 44 }]}>
      <Text style={[type.body, { flex: 1 }]}>{label}</Text>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: colors.accent, false: colors.raised }} thumbColor={value ? colors.accentInk : colors.dim} />
    </View>
  );
}

type LinkProps = {
  title: string;
  icon: LucideIcon;
  hue: string;
  about: string;
  file: string;
  id: string;
  parse: (s: string) => string;
  onSave: (id: string) => void;
  children?: ReactNode;
};

function LinkCard({ title, icon, hue, about, file, id, parse, onSave, children }: LinkProps) {
  const [text, setText] = useState('');
  const save = () => {
    if (!text.trim()) return;
    const next = parse(text);
    if (!next) {
      Alert.alert(`That does not look like a ${file} link`, 'Copy the link from the Share button or the address bar and paste it here.');
      return;
    }
    setText('');
    if (next !== id) onSave(next);
  };
  return (
    <Card title={title} icon={icon} hue={hue} action={id ? <Check accessibilityLabel="Linked" size={20} color={colors.good} /> : null}>
      <Text style={[type.dim, { marginBottom: space.m }]}>{about}</Text>
      <Input
        value={text}
        onChangeText={setText}
        onSubmitEditing={save}
        onBlur={save}
        accessibilityLabel={`${title} link`}
        placeholder={id ? `Linked (${id.slice(0, 6)}...). Paste to change` : `Paste your ${file} link`}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {children}
    </Card>
  );
}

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
      <Card title="Google account" icon={UserRound}>
        <Text style={[type.dim, { marginBottom: space.m }]}>
          {app.account ? `Signed in as ${app.account.email}` : 'Sign in to read and write your own files. Nothing goes through a server.'}
        </Text>
        {app.account ? <Button title="Sign out" kind="ghost" onPress={app.signOut} /> : <Button title="Sign in with Google" onPress={app.signIn} />}
      </Card>

      <Card title="Calendar" icon={CalendarDays} hue={hues.calendar}>
        <Toggle label="Show my calendar on Today" value={s.calendar} onChange={toggleCalendar} />
        <Text style={type.dim}>Read only. The app never changes your calendar.</Text>
      </Card>

      {(Object.keys(linkInfo) as LinkKey[]).map((key) => {
        const info = linkInfo[key];
        const blocked = !!app.account && !!s.links[key] && !app.access[info.access];
        return (
          <LinkCard
            key={key}
            title={info.title}
            icon={iconOf[key]}
            hue={hueOf[key]}
            about={info.about}
            file={info.file}
            id={s.links[key]}
            parse={info.access === 'docs' ? docIdFrom : sheetIdFrom}
            onSave={(id) => saveLink(key, id)}
          >
            {blocked ? <Button title="Allow access" kind="ghost" onPress={() => app.allow(info.access)} style={{ marginTop: space.m }} /> : null}
            {key === 'hub' ? (
              <View style={{ marginTop: space.m, gap: space.s }}>
                <Text style={type.label}>When I tick a task</Text>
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
            ) : null}
          </LinkCard>
        );
      })}

      <LinkCard
        title="Gym log"
        icon={Dumbbell}
        hue={hues.gym}
        about="Your training history. Missing tabs are added for you."
        file="Google Sheet"
        id={s.sheetId}
        parse={sheetIdFrom}
        onSave={(id) => setSettings({ ...s, sheetId: id })}
      >
        {app.account && s.sheetId && !app.access.sheets ? <Button title="Allow access" kind="ghost" onPress={() => app.allow('sheets')} style={{ marginTop: space.m }} /> : null}
        <View style={{ marginTop: space.m }}>
          <Toggle label="Send workouts to this sheet" value={s.writeToSheet} onChange={(v) => setSettings({ ...s, writeToSheet: v })} />
          <Text style={type.dim}>Leave this off while you still log workouts in another app, or the same workout lands in the sheet twice. Until then they stay on your phone as trials.</Text>
          <Waiting count={waiting} />
          {waiting > 0 ? <Button title="Send now" kind="ghost" onPress={app.syncAll} style={{ marginTop: space.m }} /> : null}
          {app.account && s.sheetId ? <Button title="Reload history" kind="ghost" onPress={app.refresh} style={{ marginTop: space.m }} /> : null}
        </View>
      </LinkCard>

      <RingSettings />

      <Card title="Weather places" icon={CloudSun} hue={hues.weather} onPress={() => router.push('/weather')} action={<ChevronRight size={20} color={colors.dim} />} />

      <Text style={[type.label, { textAlign: 'center', marginTop: space.s }]}>{updateLabel()}</Text>
    </Screen>
  );
}
