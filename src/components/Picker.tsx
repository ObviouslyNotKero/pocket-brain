import { X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { colors, space, type, ui } from '../theme';
import { Kind, PlanExercise } from '../types';
import { Button, Chip, IconButton } from './Button';
import { Input } from './Input';

type Props = {
  visible: boolean;
  title: string;
  onClose: () => void;
  onPick: (name: string, kind: Kind, template?: PlanExercise) => void;
};

const kinds: { kind: Kind; label: string }[] = [
  { kind: 'weight', label: 'Weight and reps' },
  { kind: 'time', label: 'Time' },
  { kind: 'carry', label: 'Weight and distance' },
];

export function Picker({ visible, title, onClose, onPick }: Props) {
  const { routines, brain } = useApp();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind>('weight');

  const templates = useMemo(() => {
    const m = new Map<string, PlanExercise>();
    for (const r of routines) for (const e of r.exercises) if (!m.has(e.name)) m.set(e.name, e);
    return m;
  }, [routines]);

  const names = useMemo(() => {
    const all = new Set<string>([...templates.keys(), ...Object.keys(brain.last), ...Object.keys(brain.prs)]);
    return [...all].sort((a, b) => a.localeCompare(b));
  }, [templates, brain]);

  const shown = names.filter((n) => n.toLowerCase().includes(q.trim().toLowerCase()));
  const exact = names.some((n) => n.toLowerCase() === q.trim().toLowerCase());

  const pick = (name: string) => {
    const t = templates.get(name);
    const last = brain.last[name];
    const guess: Kind = t ? t.kind : last && last.sets.some((s) => s.seconds != null && s.reps == null) ? 'time' : last && last.sets.some((s) => s.meters != null) ? 'carry' : 'weight';
    onPick(name, guess, t);
    setQ('');
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={[ui.screen, { paddingTop: insets.top + space.m, paddingHorizontal: space.m }]}>
        <View style={[ui.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
          <Text accessibilityRole="header" style={[type.h2, { flex: 1 }]}>
            {title}
          </Text>
          <IconButton icon={X} label="Close" onPress={onClose} filled />
        </View>
        <Input value={q} onChangeText={setQ} placeholder="Search exercises" autoFocus style={{ marginBottom: space.m }} />
        {q.trim() && !exact ? (
          <View style={[ui.card, { marginBottom: 12 }]}>
            <Text style={[type.body, { marginBottom: 8 }]}>New exercise: {q.trim()}</Text>
            <View style={[ui.row, { gap: 6, flexWrap: 'wrap', marginBottom: 8 }]}>
              {kinds.map((k) => (
                <Chip key={k.kind} label={k.label} selected={kind === k.kind} onPress={() => setKind(k.kind)} />
              ))}
            </View>
            <Button
              title="Add it"
              onPress={() => {
                onPick(q.trim(), kind);
                setQ('');
              }}
            />
          </View>
        ) : null}
        <FlatList
          data={shown}
          keyExtractor={(n) => n}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={q.trim() ? undefined : <Text style={type.dim}>Type a name to add your first exercise.</Text>}
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" onPress={() => pick(item)} style={({ pressed }) => ({ minHeight: 56, justifyContent: 'center', paddingVertical: space.s, borderBottomWidth: 1, borderColor: colors.line, opacity: pressed ? 0.7 : 1 })}>
              <Text style={type.body}>{item}</Text>
              {brain.last[item] ? <Text style={type.dim}>Last done {brain.last[item].date}</Text> : null}
            </Pressable>
          )}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}
