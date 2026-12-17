import { BookOpen } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Button, Chip } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { canSave, dayName, Draft, Scores, Words } from './logic';

const fields: { key: keyof Words; label: string }[] = [
  { key: 'done', label: 'Done' },
  { key: 'notDone', label: 'Not done' },
  { key: 'win', label: 'Win' },
  { key: 'lesson', label: 'Lesson' },
  { key: 'carry', label: 'Carry to tomorrow' },
];

const scales: { key: keyof Scores; label: string }[] = [
  { key: 'mood', label: 'Mood' },
  { key: 'energy', label: 'Energy' },
  { key: 'stress', label: 'Stress' },
];

const rows = [
  [1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10],
];

function Scale({ label, value, disabled, onChange }: { label: string; value: number | null; disabled: boolean; onChange: (v: number | null) => void }) {
  return (
    <View style={{ marginBottom: space.m }}>
      <Text style={type.label}>{value === null ? label : `${label} ${value} out of 10`}</Text>
      {rows.map((row) => (
        <View key={row[0]} style={[ui.row, { marginHorizontal: -2 }]}>
          {row.map((n) => {
            const selected = n === value;
            return (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={`${label} ${n} out of 10`}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                onPress={() => onChange(selected ? null : n)}
                style={({ pressed }) => ({ flex: 1, height: 48, paddingHorizontal: 2, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
              >
                <View style={{ height: 44, borderRadius: radius.cell, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.white : colors.raised }}>
                  <Text maxFontSizeMultiplier={1.2} style={[type.strong, { fontVariant: ['tabular-nums'], color: selected ? colors.ink : colors.text }]}>
                    {n}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

type Props = {
  draft: Draft;
  day: string;
  days: string[];
  now: Date;
  saving: boolean;
  onDay: (day: string) => void;
  onChange: (patch: Partial<Draft>) => void;
  onSave: () => void;
};

export function DebriefForm({ draft, day, days, now, saving, onDay, onChange, onSave }: Props) {
  const edit = (patch: Partial<Draft>) => onChange({ date: day, ...patch });
  const ready = canSave(draft);
  return (
    <Card title="Evening debrief" icon={BookOpen} hue={hues.journal}>
      <View style={[ui.wrap, { marginBottom: space.l }]}>
        {days.map((d) => (
          <Chip key={d} label={dayName(d, now)} selected={d === day} onPress={() => onDay(d)} />
        ))}
      </View>
      {fields.map((f) => (
        <Input key={f.key} label={f.label} value={draft[f.key]} multiline editable={!saving} onChangeText={(text) => edit({ [f.key]: text })} />
      ))}
      {scales.map((s) => (
        <Scale key={s.key} label={s.label} value={draft[s.key]} disabled={saving} onChange={(v) => edit({ [s.key]: v })} />
      ))}
      <Input label="Main source of stress" value={draft.source} editable={!saving} onChangeText={(source) => edit({ source })} />
      {ready ? null : <Text style={[type.dim, { marginBottom: space.m }]}>Write at least one line to save, such as what you got done.</Text>}
      <Button title="Save debrief" onPress={onSave} disabled={!ready || saving} />
    </Card>
  );
}
