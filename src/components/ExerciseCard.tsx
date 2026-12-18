import { Check, Ellipsis, Plus } from 'lucide-react-native';
import { Pressable, Text, TextInput, View } from 'react-native';
import { fmtSet, nudge, previousFor, setLabel } from '../logic';
import { useApp } from '../state';
import { colors, fonts, hues, radius, space, type, ui } from '../theme';
import { LiveExercise, LiveSet, SetType } from '../types';
import { Button, IconButton } from './Button';

type Props = {
  ex: LiveExercise;
  onSet: (index: number, patch: Partial<LiveSet>) => void;
  onTick: (index: number) => void;
  onCycle: (index: number) => void;
  onRemoveSet: (index: number) => void;
  onAddSet: () => void;
  onMenu: () => void;
};

const cell = { color: colors.text, fontFamily: fonts.semibold, fontSize: 17, textAlign: 'center' as const, paddingHorizontal: 0, paddingVertical: 8, minHeight: 44, borderRadius: radius.icon };

const typeColor: Record<SetType, string> = { normal: colors.text, warmup: colors.warn, failure: colors.danger, dropset: hues.calendar };

function Field({ label, value, hint, onChange, done }: { label: string; value: string; hint?: number; onChange: (v: string) => void; done: boolean }) {
  return (
    <TextInput
      maxFontSizeMultiplier={1.2}
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      placeholder={hint != null ? String(hint) : '-'}
      placeholderTextColor={colors.faint}
      keyboardType="decimal-pad"
      selectTextOnFocus
      style={[cell, { flex: 1, minWidth: 0, marginHorizontal: 3, backgroundColor: done ? 'transparent' : colors.raised }]}
    />
  );
}

export function ExerciseCard({ ex, onSet, onTick, onCycle, onRemoveSet, onAddSet, onMenu }: Props) {
  const { brain } = useApp();
  const tip = nudge(ex, brain);
  const heads = ex.kind === 'time' ? ['Seconds'] : ex.kind === 'carry' ? ['Kg', 'Metres'] : ['Kg', 'Reps'];
  const range = ex.repMin && ex.repMax ? `${ex.repMin}-${ex.repMax} reps, ` : '';
  return (
    <View style={[ui.card, { paddingHorizontal: 10 }]}>
      <View style={[ui.row, { justifyContent: 'space-between', paddingHorizontal: 4 }]}>
        <View style={{ flex: 1 }}>
          <Text style={type.h2}>{ex.name}</Text>
          <Text style={type.dim}>
            {ex.superset != null ? `Superset ${ex.superset}, ` : ''}
            {range}rest {ex.rest}s
          </Text>
        </View>
        <IconButton icon={Ellipsis} label={`Options for ${ex.name}`} color={colors.dim} onPress={onMenu} />
      </View>
      {ex.note ? <Text style={[type.dim, { marginTop: 6, paddingHorizontal: 4 }]}>{ex.note}</Text> : null}
      {tip ? <Text style={[type.dim, { color: colors.warn, marginTop: 6, paddingHorizontal: 4 }]}>{tip}</Text> : null}
      <View style={[ui.row, { marginTop: 10, marginBottom: 4 }]}>
        <Text maxFontSizeMultiplier={1.2} style={[type.label, { width: 44, textAlign: 'center' }]}>Set</Text>
        <Text maxFontSizeMultiplier={1.2} style={[type.label, { flex: 1.4, textAlign: 'center' }]}>Last time</Text>
        {heads.map((h) => (
          <Text key={h} maxFontSizeMultiplier={1.2} style={[type.label, { flex: 1, textAlign: 'center' }]}>
            {h}
          </Text>
        ))}
        <View style={{ width: 48 }} />
      </View>
      {ex.sets.map((s, i) => {
        const prev = previousFor(brain, ex.name, ex.sets, i);
        const label = setLabel(ex.sets, i);
        return (
          <View key={s.id} style={[ui.row, { paddingVertical: 4, borderRadius: radius.tile, backgroundColor: s.done ? colors.accentDim : 'transparent' }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Set ${label}`}
              accessibilityHint="Tap to change the set type, hold to delete"
              onPress={() => onCycle(i)}
              onLongPress={() => onRemoveSet(i)}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            >
              <Text maxFontSizeMultiplier={1.2} style={[type.strong, { color: typeColor[s.type] }]}>{label}</Text>
            </Pressable>
            <Text maxFontSizeMultiplier={1.2} style={[type.dim, { flex: 1.4, textAlign: 'center', fontVariant: ['tabular-nums'] }]} numberOfLines={2}>
              {prev ? fmtSet(prev, ex.kind) : '-'}
            </Text>
            {ex.kind === 'time' ? (
              <Field label="Seconds" value={s.seconds} hint={s.hintSeconds} onChange={(v) => onSet(i, { seconds: v })} done={s.done} />
            ) : (
              <>
                <Field label="Kilograms" value={s.weight} hint={s.hintWeight} onChange={(v) => onSet(i, { weight: v })} done={s.done} />
                {ex.kind === 'carry' ? (
                  <Field label="Metres" value={s.meters} hint={s.hintMeters} onChange={(v) => onSet(i, { meters: v })} done={s.done} />
                ) : (
                  <Field label="Reps" value={s.reps} hint={s.hintReps} onChange={(v) => onSet(i, { reps: v })} done={s.done} />
                )}
              </>
            )}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityLabel={`Set ${label} done`}
              accessibilityState={{ checked: s.done }}
              onPress={() => onTick(i)}
              style={{ width: 44, height: 44, marginHorizontal: 2, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center', backgroundColor: s.done ? colors.accent : colors.raised }}
            >
              <Check size={18} color={s.done ? colors.accentInk : colors.dim} strokeWidth={3} />
            </Pressable>
          </View>
        );
      })}
      <Button title="Add set" icon={Plus} kind="ghost" onPress={onAddSet} style={{ marginTop: space.s }} />
    </View>
  );
}
