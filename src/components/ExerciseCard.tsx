import { Pressable, Text, TextInput, View } from 'react-native';
import { fmtSet, nudge, previousFor, setLabel } from '../logic';
import { useApp } from '../state';
import { colors, ui } from '../theme';
import { LiveExercise, LiveSet } from '../types';

type Props = {
  ex: LiveExercise;
  onSet: (index: number, patch: Partial<LiveSet>) => void;
  onTick: (index: number) => void;
  onCycle: (index: number) => void;
  onRemoveSet: (index: number) => void;
  onAddSet: () => void;
  onMenu: () => void;
};

const cell = { color: colors.text, fontSize: 16, textAlign: 'center' as const, paddingVertical: 6, borderRadius: 8 };

function Field({ value, hint, onChange, done }: { value: string; hint?: number; onChange: (v: string) => void; done: boolean }) {
  return (
    <TextInput
      value={value}
      onChangeText={onChange}
      placeholder={hint != null ? String(hint) : '-'}
      placeholderTextColor={colors.faint}
      keyboardType="decimal-pad"
      selectTextOnFocus
      style={[cell, { flex: 1, marginHorizontal: 4, backgroundColor: done ? 'transparent' : colors.raised }]}
    />
  );
}

export function ExerciseCard({ ex, onSet, onTick, onCycle, onRemoveSet, onAddSet, onMenu }: Props) {
  const { brain } = useApp();
  const tip = nudge(ex, brain);
  const heads = ex.kind === 'time' ? ['SECS'] : ex.kind === 'carry' ? ['KG', 'M'] : ['KG', 'REPS'];
  const range = ex.repMin && ex.repMax ? `${ex.repMin}-${ex.repMax} reps · ` : '';
  return (
    <View style={[ui.card, { paddingHorizontal: 10 }]}>
      <View style={[ui.row, { justifyContent: 'space-between', paddingHorizontal: 4 }]}>
        <View style={{ flex: 1 }}>
          <Text style={[ui.h2, { color: colors.accent }]}>{ex.name}</Text>
          <Text style={ui.dim}>
            {ex.superset != null ? `Superset ${ex.superset} · ` : ''}
            {range}rest {ex.rest}s
          </Text>
        </View>
        <Pressable onPress={onMenu} hitSlop={12} style={{ padding: 6 }}>
          <Text style={{ color: colors.dim, fontSize: 22 }}>⋯</Text>
        </Pressable>
      </View>
      {ex.note ? <Text style={[ui.dim, { marginTop: 6, paddingHorizontal: 4 }]}>{ex.note}</Text> : null}
      {tip ? <Text style={{ color: colors.warn, marginTop: 6, paddingHorizontal: 4 }}>{tip}</Text> : null}
      <View style={[ui.row, { marginTop: 10, marginBottom: 4 }]}>
        <Text style={[ui.dim, { width: 40, textAlign: 'center' }]}>SET</Text>
        <Text style={[ui.dim, { flex: 1.4, textAlign: 'center' }]}>PREVIOUS</Text>
        {heads.map((h) => (
          <Text key={h} style={[ui.dim, { flex: 1, textAlign: 'center' }]}>
            {h}
          </Text>
        ))}
        <View style={{ width: 44 }} />
      </View>
      {ex.sets.map((s, i) => {
        const prev = previousFor(brain, ex.name, ex.sets, i);
        const label = setLabel(ex.sets, i);
        return (
          <View key={s.id} style={[ui.row, { paddingVertical: 4, borderRadius: 8, backgroundColor: s.done ? colors.done : 'transparent' }]}>
            <Pressable onPress={() => onCycle(i)} onLongPress={() => onRemoveSet(i)} style={{ width: 40, alignItems: 'center' }}>
              <Text style={{ color: s.type === 'warmup' ? colors.warn : s.type === 'failure' ? colors.danger : s.type === 'dropset' ? colors.accent : colors.text, fontWeight: '700', fontSize: 16 }}>
                {label}
              </Text>
            </Pressable>
            <Text style={[ui.dim, { flex: 1.4, textAlign: 'center' }]} numberOfLines={1}>
              {prev ? fmtSet(prev, ex.kind) : '-'}
            </Text>
            {ex.kind === 'time' ? (
              <Field value={s.seconds} hint={s.hintSeconds} onChange={(v) => onSet(i, { seconds: v })} done={s.done} />
            ) : (
              <>
                <Field value={s.weight} hint={s.hintWeight} onChange={(v) => onSet(i, { weight: v })} done={s.done} />
                {ex.kind === 'carry' ? (
                  <Field value={s.meters} hint={s.hintMeters} onChange={(v) => onSet(i, { meters: v })} done={s.done} />
                ) : (
                  <Field value={s.reps} hint={s.hintReps} onChange={(v) => onSet(i, { reps: v })} done={s.done} />
                )}
              </>
            )}
            <Pressable
              onPress={() => onTick(i)}
              hitSlop={6}
              style={{ width: 36, height: 36, marginLeft: 6, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? colors.doneText : colors.raised }}
            >
              <Text style={{ color: s.done ? colors.bg : colors.dim, fontSize: 18, fontWeight: '800' }}>✓</Text>
            </Pressable>
          </View>
        );
      })}
      <Pressable onPress={onAddSet} style={({ pressed }) => [ui.ghost, { marginTop: 8, opacity: pressed ? 0.7 : 1 }]}>
        <Text style={ui.ghostText}>+ Add set</Text>
      </Pressable>
    </View>
  );
}
