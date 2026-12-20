import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useRouter } from 'expo-router';
import { ChevronDown, Ellipsis, Plus } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, Text, TextInput, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, IconButton } from '../components/Button';
import { ProgressBar } from '../components/Charts';
import { ExerciseCard } from '../components/ExerciseCard';
import { Input } from '../components/Input';
import { Picker } from '../components/Picker';
import { Sheet, SheetItem } from '../components/Sheet';
import { useRestAlert } from '../lib/restAlert';
import { addSet, cycleType, fillFromHints, fmtClock, newExercise, restAfter } from '../logic';
import { useApp } from '../state';
import { colors, radius, space, type, ui } from '../theme';
import { useNow } from '../useNow';
import { Kind, LiveExercise, LiveSet, PlanExercise, Workout as W } from '../types';

type Rest = { endAt: number; total: number } | null;

const restFor = (secs: number) => ({ endAt: Date.now() + secs * 1000, total: secs });

const restChoices = [0, 30, 45, 60, 90, 120, 180, 240];

export function Workout() {
  useKeepAwake();
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/gym'));
  const app = useApp();
  const w = app.active;
  const insets = useSafeAreaInsets();
  const now = useNow(1000);
  const [rest, setRest] = useState<Rest>(null);
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'swap'; index: number } | null>(null);
  const [menu, setMenu] = useState<{ title: string; items: SheetItem[] } | null>(null);
  const buzzed = useRef(false);

  useEffect(() => {
    if (!rest) return;
    if (now >= rest.endAt && !buzzed.current) {
      buzzed.current = true;
      Vibration.vibrate([0, 400, 200, 400]);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setRest(null);
    }
  }, [now, rest]);

  useRestAlert(rest && { endAt: rest.endAt, next: w?.exercises.find((e) => e.sets.some((s) => !s.done))?.name });

  if (!w) {
    return (
      <View style={[ui.screen, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={type.body}>No workout running.</Text>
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
      setRest(restFor(secs));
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

  const setCount = w.exercises.reduce((a, e) => a + e.sets.length, 0);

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
          if (f) router.replace({ pathname: '/summary/[id]', params: { id: f.id } });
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
    <KeyboardAvoidingView style={ui.screen} behavior="padding">
      <View style={[ui.row, { gap: space.s, paddingTop: insets.top + space.s, paddingHorizontal: space.l, paddingBottom: space.s }]}>
        <IconButton icon={ChevronDown} label="Minimise workout" filled onPress={back} />
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[type.num, { flex: 1, textAlign: 'center' }]}>{fmtClock((now - w.startedAt) / 1000)}</Text>
        <IconButton icon={Ellipsis} label="Workout options" filled onPress={topMenu} />
        <Button title="Finish" onPress={finish} style={{ minHeight: 44 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.l, paddingBottom: insets.bottom + (rest ? 180 : space.xxxl) }}>
        <TextInput
          accessibilityLabel="Workout name"
          value={w.title}
          onChangeText={(t) => app.edit((x) => ({ ...x, title: t }))}
          style={[type.h1, { minWidth: 0, marginBottom: space.l, paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.tile, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.faint }]}
        />
        <ProgressBar value={setCount ? doneCount / setCount : 0} label="Sets done" />
        <Text style={[type.dim, { marginTop: space.m, marginBottom: space.l }]}>
          {setCount === 0 ? 'Add an exercise to start logging sets.' : `${doneCount} of ${setCount} sets done. Tap a set number to mark it as a warm-up, failure or drop set. Hold it to delete.`}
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
        <Button title="Add exercise" icon={Plus} kind="ghost" onPress={() => setPicker({ mode: 'add' })} style={{ marginBottom: 12 }} />
        <Input value={w.notes} onChangeText={(t) => app.edit((x) => ({ ...x, notes: t }))} placeholder="Workout notes" multiline style={{ backgroundColor: colors.card }} />
      </ScrollView>
      {rest ? (
        <View style={{ position: 'absolute', left: space.m, right: space.m, bottom: insets.bottom + space.m, padding: space.m, gap: space.m, backgroundColor: colors.card, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line }}>
          <View style={[ui.row, { gap: space.m }]}>
            <Text maxFontSizeMultiplier={1.3} style={[type.h1, { fontVariant: ['tabular-nums'] }]}>
              {fmtClock(left)}
            </Text>
            <View style={{ flex: 1 }}>
              <ProgressBar value={left / rest.total} label="Rest left" />
            </View>
          </View>
          <View style={[ui.row, { gap: space.s, alignItems: 'stretch' }]}>
            <Button title="-15 s" kind="ghost" style={{ flex: 1, paddingHorizontal: space.s }} onPress={() => setRest({ ...rest, endAt: rest.endAt - 15000 })} />
            <Button title="+15 s" kind="ghost" style={{ flex: 1, paddingHorizontal: space.s }} onPress={() => setRest({ endAt: rest.endAt + 15000, total: rest.total + 15 })} />
            <Button title="Skip" kind="ghost" onPress={() => setRest(null)} style={{ flex: 1, paddingHorizontal: space.s }} />
          </View>
        </View>
      ) : null}
      <Picker visible={!!picker} title={picker?.mode === 'swap' ? 'Replace exercise' : 'Add exercise'} onClose={() => setPicker(null)} onPick={onPick} />
      <Sheet visible={!!menu} title={menu?.title} items={menu?.items ?? []} onClose={() => setMenu(null)} />
    </KeyboardAvoidingView>
  );
}
