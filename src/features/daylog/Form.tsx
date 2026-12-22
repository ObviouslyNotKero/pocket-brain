import { Minus, Pencil, Plus } from 'lucide-react-native';
import { ReactNode, useRef, useState } from 'react';
import { Keyboard, Pressable, Text, View } from 'react-native';
import { Button, Chip, IconButton } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Segmented } from '../../components/Segmented';
import { dayLabel, fromYmd, tz, ymd } from '../../dates';
import { haptic } from '../../lib/haptics';
import { outbox } from '../../lib/queue';
import { useApp } from '../../state';
import { colors, radius, space, stroke, touch, type, ui } from '../../theme';
import { build, categoriesOf, Draft, Entry, fmtRange, lastEnd, parseTime, preview, shift, Times, timesOf } from './logic';

const step = 5;
const settle = 1000;

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.s, marginBottom: space.m }}>
      <Text style={type.label}>{label}</Text>
      {children}
    </View>
  );
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (time: string) => void }) {
  const time = parseTime(value);
  const move = (by: number) => {
    if (time) onChange(shift(time, by));
  };
  return (
    <View style={[ui.row, { gap: space.s }]}>
      <Text style={[type.body, { flex: 1 }]}>{label}</Text>
      <IconButton icon={Minus} label={`${label} ${step} minutes earlier`} filled disabled={!time} onPress={() => move(-step)} />
      <Input
        accessibilityLabel={`${label} time`}
        value={value}
        onChangeText={onChange}
        onBlur={() => {
          if (time && time !== value) onChange(time);
        }}
        keyboardType="number-pad"
        maxLength={5}
        selectTextOnFocus
        style={{ minWidth: touch * 2, textAlign: 'center', fontVariant: ['tabular-nums'] }}
      />
      <IconButton icon={Plus} label={`${label} ${step} minutes later`} filled disabled={!time} onPress={() => move(step)} />
    </View>
  );
}

export function LogForm({ entries, now, onSaved }: { entries: Entry[]; now: Date; onSaved: (at: Date) => void }) {
  const { setMessage } = useApp();
  const [activity, setActivity] = useState('');
  const [category, setCategory] = useState('');
  const [naming, setNaming] = useState(false);
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState<Draft>({ mode: 'auto' });
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const savedAt = useRef(0);

  const last = lastEnd(entries, now);
  const times = timesOf(draft, last, now);
  const categories = categoriesOf(entries);
  const mode = draft.mode === 'auto' ? (last ? 'since' : 'now') : draft.mode;
  const summary = times.start === times.end ? times.start : `${fmtRange(times)}, ${preview(times, now)}`;

  const pickMode = (next: Draft['mode']) => {
    setProblem(null);
    setDraft(next === 'custom' ? { mode: next, ...times } : { mode: next });
  };

  const setTimes = (change: Partial<Times>) => {
    setProblem(null);
    setDraft({ mode: 'custom', ...times, ...change });
  };

  const save = async () => {
    if (busy.current) return;
    const at = new Date();
    if (!activity.trim() && at.getTime() - savedAt.current < settle) return;
    const built = build({ ...timesOf(draft, last, at), activity, category, notes }, categories, at, tz());
    if (!built.ok) {
      setProblem(built.problem);
      haptic('reject');
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      await outbox.add('dayLog', built.entry);
      savedAt.current = new Date().getTime();
      onSaved(at);
      haptic('success');
      Keyboard.dismiss();
      setActivity('');
      setCategory('');
      setNaming(false);
      setNotes('');
      setDraft({ mode: 'auto' });
      setProblem(null);
      if (built.entry.date !== ymd(at)) setMessage(`Logged under ${dayLabel(fromYmd(built.entry.date))}`);
    } catch {
      setProblem("Couldn't save that on this phone. Try again.");
      haptic('reject');
    }
    busy.current = false;
    setSaving(false);
  };

  return (
    <Card>
      <Input
        label="What did you do?"
        value={activity}
        onChangeText={(v) => {
          setActivity(v);
          setProblem(null);
        }}
        placeholder="Walk, lunch, emails"
        maxLength={300}
        returnKeyType="done"
      />
      <Field label="Category">
        <View style={ui.wrap}>
          {categories.map((c) => (
            <Chip
              key={c}
              label={c}
              selected={!naming && category === c}
              onPress={() => {
                setCategory(!naming && category === c ? '' : c);
                setNaming(false);
              }}
            />
          ))}
          <Chip
            label="New category"
            selected={naming}
            onPress={() => {
              setCategory('');
              setNaming(!naming);
            }}
          />
        </View>
      </Field>
      {naming ? <Input label="Category name" value={category} onChangeText={setCategory} placeholder="Reading" maxLength={60} autoFocus /> : null}

      <Field label="When">
        {last || mode === 'custom' ? (
          <Segmented<Draft['mode']>
            label="When"
            options={[{ value: 'now', label: 'Just now' }, ...(last ? [{ value: 'since' as const, label: `Since ${last}` }] : [])]}
            value={mode}
            onChange={pickMode}
          />
        ) : null}
        {mode === 'custom' ? (
          <>
            <TimeField label="Start" value={times.start} onChange={(start) => setTimes({ start })} />
            <TimeField label="End" value={times.end} onChange={(end) => setTimes({ end })} />
            <Text style={type.caption}>{preview(times, now)}</Text>
          </>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Change times, ${summary}`}
            onPress={() => pickMode('custom')}
            style={({ pressed }) => [
              ui.row,
              { minHeight: touch, gap: space.s, paddingHorizontal: space.m, paddingVertical: space.s, borderRadius: radius.field, borderWidth: stroke.hair, borderStyle: 'dashed', borderColor: colors.faint, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={[type.strong, { flex: 1, fontVariant: ['tabular-nums'] }]}>{summary}</Text>
            <Pencil size={16} color={colors.dim} />
          </Pressable>
        )}
      </Field>

      <Input label="Notes" value={notes} onChangeText={setNotes} maxLength={2000} />
      {problem ? (
        <Text accessibilityLiveRegion="polite" style={[type.caption, { color: colors.danger, marginBottom: space.m }]}>
          {problem}
        </Text>
      ) : null}
      <Button title="Log activity" onPress={save} disabled={saving} />
    </Card>
  );
}
