import * as Haptics from 'expo-haptics';
import { Minus, Plus } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Chip, IconButton } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { tz } from '../../dates';
import { OutboxItem } from '../../lib/outbox';
import { outbox } from '../../lib/queue';
import { useApp } from '../../state';
import { colors, space, type, ui } from '../../theme';
import { afterMeal, Amounts, blankDraft, Draft, fmt, Food, LogEntry, Macro, macroInfo, mealAt, MealPayload, meals, pickFood, readDraft, recentFoods, searchFoods, sentence, setField, setName, stepQty, tidy, withTwins } from './logic';

type Props = { now: Date; foods: Food[]; log: LogEntry[]; pending: OutboxItem<MealPayload>[]; header?: string[]; eaten: Record<Macro, number> | null; targets: Amounts };

const about = (f: Food) => [f.kcal == null ? '' : `${fmt(tidy('kcal', f.kcal))} kcal`, f.serving].filter(Boolean).join(', ');

export function MealForm({ now, foods, log, pending, header, eaten, targets }: Props) {
  const { setMessage } = useApp();
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const recent = useMemo(() => recentFoods(log, foods), [log, foods]);
  const hits = draft.base ? [] : searchFoods(draft.name, foods, recent).slice(0, 6);
  const after = eaten && afterMeal(draft, eaten, targets);

  const change = (next: Draft) => {
    setDraft(next);
    setProblem(null);
  };

  const save = async () => {
    if (busy.current) return;
    const read = readDraft(draft, new Date(), tz());
    if (!read.ok) {
      setProblem(read.problem);
      return;
    }
    busy.current = true;
    setSaving(true);
    try {
      await outbox.add('meal', withTwins(read.meal, log, pending, header));
      change(blankDraft);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } catch {
      setMessage("Couldn't save that meal on your phone. Check today's meals before you try again.");
    }
    busy.current = false;
    setSaving(false);
  };

  const field = (m: Macro) => (
    <View key={m} style={{ flex: 1 }}>
      <Input
        label={`${macroInfo[m].label} (${macroInfo[m].unit})`}
        placeholder={m === 'kcal' ? 'Needed' : 'Optional'}
        value={draft.fields[m]}
        onChangeText={(s) => change(setField(draft, m, s))}
        keyboardType="decimal-pad"
      />
    </View>
  );

  return (
    <Card title="Log a meal">
      <Input label="Food" placeholder="Search or type a name" value={draft.name} onChangeText={(s) => change(setName(draft, s))} autoCorrect={false} />
      {hits.length > 0 ? (
        <View style={{ marginBottom: space.m }}>
          {hits.map((f, i) => (
            <Pressable
              key={`${i}:${f.name}`}
              accessibilityRole="button"
              onPress={() => change(pickFood(draft, f))}
              style={({ pressed }) => ({ minHeight: 48, justifyContent: 'center', paddingVertical: space.s, borderBottomWidth: 1, borderColor: colors.line, opacity: pressed ? 0.7 : 1 })}
            >
              <Text style={type.body}>{f.name}</Text>
              {about(f) ? <Text style={type.dim}>{about(f)}</Text> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      {draft.base ? (
        <View style={[ui.between, { marginBottom: space.m, gap: space.m }]}>
          <Text style={[type.dim, { flex: 1 }]}>{draft.base.serving || '1 serving'}</Text>
          <View style={[ui.row, { gap: space.s }]}>
            <IconButton icon={Minus} label="Less" filled disabled={draft.qty <= 0.5} onPress={() => change(stepQty(draft, -0.5))} />
            <Text accessibilityLabel={`Quantity ${draft.qty}`} accessibilityLiveRegion="polite" style={[type.strong, { minWidth: 36, textAlign: 'center', fontVariant: ['tabular-nums'] }]}>
              {draft.qty}
            </Text>
            <IconButton icon={Plus} label="More" filled onPress={() => change(stepQty(draft, 0.5))} />
          </View>
        </View>
      ) : null}
      <View style={ui.row}>{field('kcal')}</View>
      <View style={[ui.row, { gap: space.s }]}>{(['protein_g', 'carbs_g', 'fat_g'] as const).map(field)}</View>
      <View style={[ui.wrap, { marginBottom: space.l }]}>
        {meals.map((m) => (
          <Chip key={m} label={sentence(m)} selected={(draft.meal ?? mealAt(now)) === m} onPress={() => change({ ...draft, meal: m })} />
        ))}
      </View>
      {after ? <Text style={[type.dim, { marginBottom: space.m }, after.state === 'over' ? { color: colors.danger } : null]}>After this meal: {after.text}</Text> : null}
      {problem ? (
        <Text accessibilityLiveRegion="polite" style={[type.dim, { color: colors.danger, marginBottom: space.m }]}>
          {problem}
        </Text>
      ) : null}
      <Button title="Log meal" onPress={save} disabled={saving} />
    </Card>
  );
}
