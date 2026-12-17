import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { ExerciseCard } from '../components/ExerciseCard';
import { Picker } from '../components/Picker';
import { Sheet, SheetItem } from '../components/Sheet';
import { addSet, cycleType, fillFromHints, fmtClock, newExercise, restAfter } from '../logic';
import { useApp } from '../state';
import { colors, ui } from '../theme';
import { Kind, LiveExercise, LiveSet, PlanExercise, Workout as W } from '../types';

type Props = { back: () => void; finished: (id: string) => void };

type Rest = { endAt: number; total: number } | null;

const restChoices = [0, 30, 45, 60, 90, 120, 180, 240];

export function Workout({ back, finished }: Props) {
  useKeepAwake();
  const app = useApp();
  const w = app.active;
  const insets = useSafeAreaInsets();
  const [now, setNow] = useState(Date.now());
  const [rest, setRest] = useState<Rest>(null);
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'swap'; index: number } | null>(null);
  const [menu, setMenu] = useState<{ title: string; items: SheetItem[] } | null>(null);
  const buzzed = useRef(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!rest) return;
    if (now >= rest.endAt && !buzzed.current) {
      buzzed.current = true;
      Vibration.vibrate([0, 400, 200, 400]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setRest(null);
    }
  }, [now, rest]);

  if (!w) {
    return (
      <View style={[ui.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={ui.body}>No workout running.</Text>
        <Button title="Back" kind="ghost" onPress={back} style={{ marginTop: 12 }} />
      </View>
    );
  }

  const setEx = (index: number, fn: (e: LiveExercise) => LiveExercise) =>
    app.edit((x: W) => ({ ...x, exercises: x.exercises.map((e, i) => (i === index ? fn(e) : e)) }));

  const patchSet = (ei: number, si: number, patch: Partial<LiveSet>) =>
    setEx(ei, (e) => ({ ...e, sets: e.sets.map((s, i) => (i === si ? { ...s, ...patch } : s)) }));

  const tick = (ei: number, si: number) => {
    const s = w.exercises[ei].sets[si];
    if (s.done) {
      patchSet(ei, si, { done: false });
      return;
    }
    patchSet(ei, si, { ...fillFromHints(s), done: true });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const secs = restAfter(w, ei);
    if (secs > 0) {
      buzzed.current = false;
      setRest({ endAt: Date.now() + secs * 1000, total: secs });
    }
  };

  const move = (ei: number, dir: -1 | 1) =>
    app.edit((x) => {
      const j = ei + dir;
      if (j < 0 || j >= x.exercises.length) return x;
      const list = [...x.exercises];
      [list[ei], list[j]] = [list[j], list[ei]];
      return { ...x, exercises: list };
    });

  const exMenu = (ei: number) => {
    const ex = w.exercises[ei];
    setMenu({
      title: ex.name,
      items: [
        { label: 'Replace exercise', onPress: () => setPicker({ mode: 'swap', index: ei }) },
        { label: 'Move up', onPress: () => move(ei, -1) },
        { label: 'Move down', onPress: () => move(ei, 1) },
        {
          label: `Rest timer: ${ex.rest}s`,
          onPress: () =>
            setMenu({
              title: 'Rest after each set',
              items: restChoices.map((r) => ({ label: r === 0 ? 'Off' : `${r}s`, onPress: () => setEx(ei, (e) => ({ ...e, rest: r })) })),
            }),
        },
        {
          label: 'Remove exercise',
          danger: true,
          onPress: () => app.edit((x) => ({ ...x, exercises: x.exercises.filter((_, i) => i !== ei) })),
        },
      ],
    });
  };

  const onPick = (name: string, kind: Kind, template?: PlanExercise) => {
    const ex = newExercise(name, kind, app.brain, template);
    if (picker?.mode === 'swap') {
      const i = picker.index;
      app.edit((x) => ({ ...x, exercises: x.exercises.map((e, k) => (k === i ? { ...ex, superset: e.superset } : e)) }));
    } else {
      app.edit((x) => ({ ...x, exercises: [...x.exercises, ex] }));
    }
    setPicker(null);
  };

  const doneCount = w.exercises.reduce((a, e) => a + e.sets.filter((s) => s.done).length, 0);

  const finish = () => {
    if (doneCount === 0) {
      Alert.alert('Nothing ticked yet', 'Tick at least one set, or discard the workout.');
      return;
    }
    const open = w.exercises.reduce((a, e) => a + e.sets.filter((s) => !s.done).length, 0);
    Alert.alert('Finish workout?', open > 0 ? `${open} sets aren't ticked and won't be saved.` : `${doneCount} sets logged.`, [
      { text: 'Keep going', style: 'cancel' },
      {
        text: 'Finish',
        onPress: () => {
          const f = app.finish();
          if (f) finished(f.id);
        },
      },
    ]);
  };

  const topMenu = () =>
    setMenu({
      title: w.title,
      items: [
        { label: w.routineId ? 'Update routine with today' : 'Save as routine', onPress: () => app.saveAsRoutine(w) },
        { label: 'Minimise', onPress: back },
        {
          label: 'Discard workout',
          danger: true,
          onPress: () =>
            Alert.alert('Discard workout?', 'Everything in this workout will be deleted.', [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Discard',
                style: 'destructive',
                onPress: () => {
                  app.discard();
                  back();
                },
              },
            ]),
        },
      ],
    });

  const left = rest ? Math.max(0, (rest.endAt - now) / 1000) : 0;

  return (
    <KeyboardAvoidingView style={ui.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[ui.row, { paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderColor: colors.line }]}>
        <Pressable onPress={back} hitSlop={10}>
          <Text style={{ color: colors.accent, fontSize: 15, fontWeight: '600' }}>Back</Text>
        </Pressable>
        <Text style={[ui.body, { flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>{fmtClock((now - w.startedAt) / 1000)}</Text>
        <Pressable onPress={topMenu} hitSlop={10} style={{ marginRight: 14 }}>
          <Text style={{ color: colors.dim, fontSize: 22 }}>⋯</Text>
        </Pressable>
        <Button title="Finish" onPress={finish} style={{ paddingVertical: 8 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 140 }}>
        <TextInput
          value={w.title}
          onChangeText={(t) => app.edit((x) => ({ ...x, title: t }))}
          style={[ui.h1, { marginBottom: 4 }]}
        />
        <Text style={[ui.dim, { marginBottom: 14 }]}>
          {doneCount} sets done · tap a set number to mark warm-up, failure or drop set · hold it to delete
        </Text>
        {w.exercises.map((ex, ei) => (
          <ExerciseCard
            key={ex.id}
            ex={ex}
            onSet={(si, patch) => patchSet(ei, si, patch)}
            onTick={(si) => tick(ei, si)}
            onCycle={(si) => patchSet(ei, si, { type: cycleType(ex.sets[si].type) })}
            onRemoveSet={(si) => setEx(ei, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== si) }))}
            onAddSet={() => setEx(ei, (e) => addSet(e, app.brain))}
            onMenu={() => exMenu(ei)}
          />
        ))}
        <Button title="+ Add exercise" kind="ghost" onPress={() => setPicker({ mode: 'add' })} style={{ marginBottom: 12 }} />
        <TextInput
          value={w.notes}
          onChangeText={(t) => app.edit((x) => ({ ...x, notes: t }))}
          placeholder="Workout notes"
          placeholderTextColor={colors.faint}
          multiline
          style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 10, padding: 12, minHeight: 70, fontSize: 15, textAlignVertical: 'top' }}
        />
      </ScrollView>
      {rest ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom + 12, paddingTop: 12, paddingHorizontal: 16, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.line }}>
          <View style={{ height: 4, backgroundColor: colors.raised, borderRadius: 2, marginBottom: 10 }}>
            <View style={{ height: 4, width: `${(left / rest.total) * 100}%`, backgroundColor: colors.accent, borderRadius: 2 }} />
          </View>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Button title="-15" kind="ghost" onPress={() => setRest({ ...rest, endAt: rest.endAt - 15000 })} />
            <Text style={[ui.h1, { fontVariant: ['tabular-nums'] }]}>{fmtClock(left)}</Text>
            <Button title="+15" kind="ghost" onPress={() => setRest({ endAt: rest.endAt + 15000, total: rest.total + 15 })} />
            <Button title="Skip" onPress={() => setRest(null)} />
          </View>
        </View>
      ) : null}
      <Picker visible={!!picker} title={picker?.mode === 'swap' ? 'Replace exercise' : 'Add exercise'} onClose={() => setPicker(null)} onPick={onPick} />
      <Sheet visible={!!menu} title={menu?.title} items={menu?.items ?? []} onClose={() => setMenu(null)} />
    </KeyboardAvoidingView>
  );
}
