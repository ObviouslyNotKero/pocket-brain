import * as Haptics from 'expo-haptics';
import { Minus, Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Keyboard, Text, View } from 'react-native';
import { Button, Chip, IconButton } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { dayLabel, fromYmd, tz, ymd } from '../../dates';
import { outbox } from '../../lib/queue';
import { useApp } from '../../state';
import { colors, space, type, ui } from '../../theme';
import { build, categoriesOf, Draft, Entry, lastEnd, parseTime, preview, shift, Times, timesOf, twinsOf } from './logic';

const step = 5;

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
        style={{ width: 84, textAlign: 'center' }}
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

  const last = lastEnd(entries, now);
  const times = timesOf(draft, last, now);
  const categories = categoriesOf(entries);
  const mode = draft.mode === 'auto' ? (last ? 'since' : 'now') : draft.mode;

  const pickMode = (next: 'now' | 'since') => {
    setProblem(null);
    setDraft({ mode: next });
  };

  const setTimes = (change: Partial<Times>) => {
    setProblem(null);
    setDraft({ mode: 'custom', ...times, ...change });
  };

  const save = async () => {
    if (busy.current) return;
    const at = new Date();
    const built = build({ ...timesOf(draft, last, at), activity, category, notes }, categories, at, tz());
    if (!built.ok) {
      setProblem(built.problem);
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      await outbox.add('dayLog', { ...built.entry, twins: twinsOf(entries, built.entry) });
      onSaved(at);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      Keyboard.dismiss();
      setActivity('');
      setCategory('');
      setNaming(false);
      setNotes('');
      setDraft({ mode: 'auto' });
      setProblem(null);
      if (built.entry.date !== ymd(at)) setMessage(`Logged under ${dayLabel(fromYmd(built.entry.date))}`);
    } catch {
      setProblem('Could not save that on this phone');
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
      <View style={[ui.wrap, { marginBottom: space.m }]}>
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
      {naming ? <Input label="Category name" value={category} onChangeText={setCategory} placeholder="Reading" maxLength={60} autoFocus /> : null}

      <View style={[ui.wrap, { marginBottom: space.m }]}>
        <Chip label="Just now" selected={mode === 'now'} onPress={() => pickMode('now')} />
        {last ? <Chip label={`Since ${last}`} selected={mode === 'since'} onPress={() => pickMode('since')} /> : null}
      </View>
      <View style={{ gap: space.s }}>
        <TimeField label="Start" value={times.start} onChange={(start) => setTimes({ start })} />
        <TimeField label="End" value={times.end} onChange={(end) => setTimes({ end })} />
      </View>
      <Text style={[type.dim, { marginVertical: space.s }]}>{preview(times, now)}</Text>

      <Input label="Notes" value={notes} onChangeText={setNotes} placeholder="Optional" maxLength={2000} />
      {problem ? (
        <Text accessibilityLiveRegion="polite" style={[type.dim, { color: colors.danger, marginBottom: space.s }]}>
          {problem}
        </Text>
      ) : null}
      <Button title="Log it" onPress={save} disabled={saving} />
    </Card>
  );
}
