import { X } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '../lib/motion';
import { dayWords } from '../logic';
import { useApp } from '../state';
import { space, type, ui } from '../theme';
import { Kind, PlanExercise } from '../types';
import { Button, Chip, IconButton } from './Button';
import { Card } from './Card';
import { Input } from './Input';
import { Divider, ListRow } from './List';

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
  const reduced = useReducedMotion();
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
    <Modal visible={visible} animationType={reduced ? 'fade' : 'slide'} onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={[ui.screen, { paddingTop: insets.top + space.m, paddingHorizontal: space.m }]}>
        <View style={[ui.row, { gap: space.m, marginBottom: space.m }]}>
          <Text accessibilityRole="header" style={[type.heading, { flex: 1 }]}>
            {title}
          </Text>
          <IconButton icon={X} label="Close" onPress={onClose} filled />
        </View>
        <Input value={q} onChangeText={setQ} placeholder="Search exercises" accessibilityLabel="Search exercises" autoFocus style={{ marginBottom: space.m }} />
        {q.trim() && !exact ? (
          <Card title="New exercise">
            <Text style={[type.strong, { marginBottom: space.m }]}>{q.trim()}</Text>
            <View style={[ui.wrap, { marginBottom: space.m }]}>
              {kinds.map((k) => (
                <Chip key={k.kind} label={k.label} selected={kind === k.kind} onPress={() => setKind(k.kind)} />
              ))}
            </View>
            <Button
              title="Create exercise"
              onPress={() => {
                onPick(q.trim(), kind);
                setQ('');
              }}
            />
          </Card>
        ) : null}
        <FlatList
          data={shown}
          keyExtractor={(n) => n}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: insets.bottom + space.l }}
          ItemSeparatorComponent={Divider}
          ListEmptyComponent={q.trim() ? undefined : <Text style={type.caption}>Type a name to add your first exercise.</Text>}
          renderItem={({ item }) => <ListRow label={item} detail={brain.last[item] ? `Last done ${dayWords(brain.last[item].date)}` : undefined} onPress={() => pick(item)} chevron={false} />}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}
