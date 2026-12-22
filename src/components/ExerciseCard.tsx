import { Check, Ellipsis } from 'lucide-react-native';
import { Pressable, Text, TextInput, View } from 'react-native';
import { fmtSet, nudge, previousFor, setLabel } from '../logic';
import { useApp } from '../state';
import { colors, radius, space, stroke, touch, type, ui } from '../theme';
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

const cap = 1.2;

const typeColor: Record<SetType, string> = { normal: colors.text, warmup: colors.dim, failure: colors.danger, dropset: colors.text };

const typeName: Record<SetType, string> = { normal: 'working set', warmup: 'warm-up', failure: 'failure set', dropset: 'drop set' };

function Field({ label, value, hint, onChange, done }: { label: string; value: string; hint?: number; onChange: (v: string) => void; done: boolean }) {
  return (
    <TextInput
      maxFontSizeMultiplier={cap}
      accessibilityLabel={label}
      value={value}
      onChangeText={onChange}
      placeholder={hint != null ? String(hint) : '–'}
      placeholderTextColor={colors.faint}
      selectionColor={colors.accent}
      keyboardType="decimal-pad"
      selectTextOnFocus
      style={[type.heading, { flex: 1, minWidth: 0, minHeight: touch, paddingHorizontal: 0, paddingVertical: 0, textAlign: 'center', fontVariant: ['tabular-nums'], borderRadius: radius.field, backgroundColor: done ? colors.bg : colors.raised }]}
    />
  );
}

export function ExerciseCard({ ex, onSet, onTick, onCycle, onRemoveSet, onAddSet, onMenu }: Props) {
  const { brain } = useApp();
  const tip = nudge(ex, brain);
  const heads = ex.kind === 'time' ? ['Seconds'] : ex.kind === 'carry' ? ['kg', 'Metres'] : ['kg', 'Reps'];
  const meta = [ex.superset != null ? `Superset ${ex.superset}` : null, ex.repMin && ex.repMax ? `${ex.repMin}–${ex.repMax} reps` : null, `rest ${ex.rest}s`].filter(Boolean).join(', ');
  return (
    <View style={{ marginBottom: space.xl }}>
      <View style={[ui.row, { gap: space.s }]}>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={type.heading}>
            {ex.name}
          </Text>
          <Text style={type.caption}>{meta}</Text>
        </View>
        <IconButton icon={Ellipsis} label={`Options for ${ex.name}`} color={colors.dim} onPress={onMenu} />
      </View>
      {ex.note ? <Text style={[type.caption, { marginTop: space.s }]}>{ex.note}</Text> : null}
      {tip ? <Text style={[type.caption, { color: colors.text, marginTop: space.s }]}>{tip}</Text> : null}
      <View style={[ui.row, { gap: space.xs, marginTop: space.m, marginBottom: space.xs }]}>
        <Text maxFontSizeMultiplier={cap} style={[type.small, { width: touch, textAlign: 'center' }]}>
          Set
        </Text>
        <Text maxFontSizeMultiplier={cap} style={[type.small, { flex: 1.4, textAlign: 'center' }]}>
          Last time
        </Text>
        {heads.map((h) => (
          <Text key={h} maxFontSizeMultiplier={cap} style={[type.small, { flex: 1, textAlign: 'center' }]}>
            {h}
          </Text>
        ))}
        <View style={{ width: touch }} />
      </View>
      {ex.sets.map((s, i) => {
        const prev = previousFor(brain, ex.name, ex.sets, i);
        const label = setLabel(ex.sets, i);
        return (
          <View key={s.id} style={[ui.row, { gap: space.xs, paddingVertical: space.xs }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Set ${label}, ${typeName[s.type]}`}
              accessibilityHint="Tap to change the set type, hold to delete"
              onPress={() => onCycle(i)}
              onLongPress={() => onRemoveSet(i)}
              style={({ pressed }) => ({ width: touch, height: touch, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
            >
              <Text maxFontSizeMultiplier={cap} style={[type.strong, { color: typeColor[s.type] }]}>
                {label}
              </Text>
            </Pressable>
            <Text maxFontSizeMultiplier={cap} style={[type.caption, { flex: 1.4, textAlign: 'center', fontVariant: ['tabular-nums'] }]} numberOfLines={2}>
              {prev ? fmtSet(prev, ex.kind) : '–'}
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
              style={({ pressed }) => ({ width: touch, height: touch, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
            >
              <View style={{ width: space.xl, height: space.xl, borderRadius: radius.pill, borderWidth: s.done ? 0 : stroke.hair, borderColor: colors.faint, backgroundColor: s.done ? colors.good : colors.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Check size={20} color={s.done ? colors.accentInk : colors.faint} strokeWidth={2.25} />
              </View>
            </Pressable>
          </View>
        );
      })}
      <Button title="Add set" kind="ghost" onPress={onAddSet} style={{ marginTop: space.s }} />
    </View>
  );
}
