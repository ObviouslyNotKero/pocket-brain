import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state';
import { colors, ui } from '../theme';
import { Kind, PlanExercise } from '../types';
import { Button } from './Button';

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
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[ui.screen, { paddingTop: insets.top + 12, paddingHorizontal: 16 }]}>
        <View style={[ui.row, { justifyContent: 'space-between', marginBottom: 12 }]}>
          <Text style={ui.h2}>{title}</Text>
          <Pressable onPress={onClose}>
            <Text style={{ color: colors.accent, fontWeight: '600' }}>Close</Text>
          </Pressable>
        </View>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Search exercises"
          placeholderTextColor={colors.faint}
          autoFocus
          style={{ backgroundColor: colors.card, color: colors.text, borderRadius: 10, padding: 12, fontSize: 16, marginBottom: 12 }}
        />
        {q.trim() && !exact ? (
          <View style={[ui.card, { marginBottom: 12 }]}>
            <Text style={[ui.body, { marginBottom: 8 }]}>New exercise: {q.trim()}</Text>
            <View style={[ui.row, { gap: 6, flexWrap: 'wrap', marginBottom: 8 }]}>
              {kinds.map((k) => (
                <Pressable
                  key={k.kind}
                  onPress={() => setKind(k.kind)}
                  style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, backgroundColor: kind === k.kind ? colors.accent : colors.raised }}
                >
                  <Text style={{ color: colors.text, fontSize: 13 }}>{k.label}</Text>
                </Pressable>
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
          renderItem={({ item }) => (
            <Pressable onPress={() => pick(item)} style={({ pressed }) => ({ paddingVertical: 14, borderBottomWidth: 1, borderColor: colors.line, opacity: pressed ? 0.6 : 1 })}>
              <Text style={ui.body}>{item}</Text>
              {brain.last[item] ? <Text style={ui.dim}>Last done {brain.last[item].date}</Text> : null}
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}
