import { Check, Moon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Segmented } from '../../components/Segmented';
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
      <View style={[ui.between, { minHeight: 30, marginBottom: 2 }]}>
        <Text style={type.strong}>{label}</Text>
        {value === null ? null : (
          <View style={[ui.row, { gap: 6, alignItems: 'baseline' }]}>
            <Text style={type.num}>{value}</Text>
            <Text style={type.dim}>out of 10</Text>
          </View>
        )}
      </View>
      {rows.map((row) => (
        <View key={row[0]} style={[ui.row, { marginHorizontal: -3 }]}>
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
                style={({ pressed }) => ({ flex: 1, height: 50, paddingHorizontal: 3, justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
              >
                <View style={{ height: 44, borderRadius: radius.tile, alignItems: 'center', justifyContent: 'center', backgroundColor: selected ? colors.white : colors.raised }}>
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
    <Card title="Evening debrief" icon={Moon} hue={hues.journal}>
      <View style={{ marginBottom: space.m }}>
        <Segmented label="Day" options={days.map((d) => ({ value: d, label: dayName(d, now) }))} value={day} onChange={onDay} />
      </View>
      {fields.map((f) => (
        <Input key={f.key} label={f.label} value={draft[f.key]} multiline editable={!saving} onChangeText={(text) => edit({ [f.key]: text })} />
      ))}
      {scales.map((s) => (
        <Scale key={s.key} label={s.label} value={draft[s.key]} disabled={saving} onChange={(v) => edit({ [s.key]: v })} />
      ))}
      <Input label="Main source of stress" value={draft.source} editable={!saving} onChangeText={(source) => edit({ source })} />
      {ready ? null : <Text style={[type.dim, { marginBottom: space.m }]}>Write at least one line to save, such as what you got done.</Text>}
      <Button title="Save debrief" icon={Check} onPress={onSave} disabled={!ready || saving} />
    </Card>
  );
}
