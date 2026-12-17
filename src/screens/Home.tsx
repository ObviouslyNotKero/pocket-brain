import { useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { sheetIdFrom } from '../config';
import { fmtClock, weekDays } from '../logic';
import { useApp } from '../state';
import { colors, ui } from '../theme';
import { Routine } from '../types';

type Props = {
  openWorkout: () => void;
  openProgress: () => void;
  openSummary: (id: string) => void;
};

const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function Home({ openWorkout, openProgress, openSummary }: Props) {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const dates = [...app.brain.sessionDates, ...app.finished.map((f) => f.date)];
  const week = weekDays(dates);
  const waiting = app.finished.filter((f) => !f.synced && !f.trial).length;
  const recent = [...app.finished].reverse().slice(0, 5);
  const [sheetText, setSheetText] = useState('');

  const saveSheet = () => {
    if (!sheetText.trim()) return;
    const id = sheetIdFrom(sheetText);
    if (!id) {
      Alert.alert('That does not look like a Google Sheet link', 'Copy the link from the address bar of the sheet and paste it here.');
      return;
    }
    setSheetText('');
    if (id !== app.settings.sheetId) app.setSettings({ ...app.settings, sheetId: id });
  };

  const begin = (r: Routine | null) => {
    if (app.active) {
      Alert.alert('Workout in progress', 'Finish or discard the current workout first.', [
        { text: 'Resume', onPress: openWorkout },
        { text: 'Cancel', style: 'cancel' },
      ]);
      return;
    }
    app.start(r);
    openWorkout();
  };

  return (
    <ScrollView
      style={ui.screen}
      contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 100, paddingHorizontal: 16 }}
      refreshControl={<RefreshControl refreshing={!!app.busy} onRefresh={app.refresh} tintColor={colors.dim} />}
    >
      <Text style={ui.h1}>Pocket brain</Text>
      <Text style={[ui.dim, { marginBottom: 16 }]}>Gym</Text>

      {app.active ? (
        <Pressable onPress={openWorkout} style={[ui.card, { backgroundColor: '#14263f' }]}>
          <Text style={ui.h2}>{app.active.title}</Text>
          <Text style={ui.dim}>In progress · {fmtClock((Date.now() - app.active.startedAt) / 1000)} · tap to resume</Text>
        </Pressable>
      ) : null}

      <View style={ui.card}>
        <Text style={ui.h2}>{week.length} of 3 this week</Text>
        <View style={[ui.row, { marginTop: 10, justifyContent: 'space-between' }]}>
          {dayNames.map((d, i) => {
            const now = new Date();
            const monday = new Date(now);
            monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
            const day = new Date(monday);
            day.setDate(monday.getDate() + i);
            const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
            const hit = week.includes(key);
            return (
              <View key={d} style={{ alignItems: 'center' }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: hit ? colors.doneText : colors.raised }} />
                <Text style={[ui.dim, { marginTop: 4 }]}>{d}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <Text style={[ui.h2, { marginVertical: 8 }]}>Routines</Text>
      {app.routines.map((r) => (
        <View key={r.id} style={ui.card}>
          <Text style={ui.h2}>{r.title}</Text>
          <Text style={[ui.dim, { marginVertical: 6 }]} numberOfLines={2}>
            {r.exercises.filter((e) => e.sets.some((s) => s.type !== 'warmup')).map((e) => e.name).join(', ')}
          </Text>
          <Button title="Start" onPress={() => begin(r)} />
        </View>
      ))}
      <Button title="Empty workout" kind="ghost" onPress={() => begin(null)} style={{ marginBottom: 20 }} />

      <View style={[ui.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
        <Text style={ui.h2}>Recent</Text>
        <Pressable onPress={openProgress}>
          <Text style={{ color: colors.accent, fontWeight: '600' }}>Progress and PRs</Text>
        </Pressable>
      </View>
      {recent.length === 0 ? <Text style={[ui.dim, { marginBottom: 16 }]}>Workouts you log here show up here.</Text> : null}
      {recent.map((f) => (
        <Pressable key={f.id} onPress={() => openSummary(f.id)} style={ui.card}>
          <Text style={ui.body}>{f.title}</Text>
          <Text style={ui.dim}>
            {f.date} · {f.mins} min · {f.volume} kg · {f.trial ? 'trial, kept on phone' : f.synced ? 'in your sheet' : 'waiting to send'}
          </Text>
        </Pressable>
      ))}

      <Text style={[ui.h2, { marginVertical: 8 }]}>Settings</Text>
      <View style={ui.card}>
        {app.account ? (
          <>
            <Text style={ui.body}>Signed in as {app.account.email}</Text>
            <Text style={[ui.dim, { marginVertical: 6 }]}>
              {app.brain.pulledAt ? `History loaded ${new Date(app.brain.pulledAt).toLocaleString()}` : 'History not loaded yet'}
            </Text>
            <View style={[ui.row, { gap: 8 }]}>
              <Button title="Reload history" kind="ghost" onPress={app.refresh} style={{ flex: 1 }} />
              <Button title="Sign out" kind="ghost" onPress={app.signOut} style={{ flex: 1 }} />
            </View>
          </>
        ) : (
          <>
            <Text style={[ui.dim, { marginBottom: 8 }]}>Sign in to load your history and send workouts to your Google Sheet.</Text>
            <Button title="Sign in with Google" onPress={app.signIn} />
          </>
        )}
      </View>
      <View style={ui.card}>
        <Text style={ui.body}>Google Sheet</Text>
        <Text style={[ui.dim, { marginVertical: 6 }]}>
          {app.settings.sheetId ? `Using sheet ${app.settings.sheetId.slice(0, 8)}...` : 'Paste the link to the Google Sheet you want to use. Missing tabs are added for you.'}
        </Text>
        <TextInput
          value={sheetText}
          onChangeText={setSheetText}
          onSubmitEditing={saveSheet}
          onBlur={saveSheet}
          placeholder="Sheet link or ID"
          placeholderTextColor={colors.dim}
          autoCapitalize="none"
          autoCorrect={false}
          style={{ color: colors.text, backgroundColor: colors.raised, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 8 }}
        />
      </View>
      <View style={ui.card}>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <Text style={[ui.body, { flex: 1 }]}>Send workouts to your sheet</Text>
          <Switch
            value={app.settings.writeToSheet}
            onValueChange={(v) => app.setSettings({ ...app.settings, writeToSheet: v })}
            trackColor={{ true: colors.accent, false: colors.raised }}
          />
        </View>
        <Text style={[ui.dim, { marginTop: 6 }]}>
          Leave this off while you still log workouts in another app, so the same workout doesn't land in your sheet twice. Workouts logged while it's off stay on your phone as trials.
        </Text>
        {waiting > 0 ? <Button title={`Send ${waiting} waiting`} kind="ghost" onPress={app.syncAll} style={{ marginTop: 10 }} /> : null}
      </View>
    </ScrollView>
  );
}
