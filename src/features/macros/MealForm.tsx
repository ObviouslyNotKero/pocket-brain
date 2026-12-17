import * as Haptics from 'expo-haptics';
import { Check, Minus, Plus, Search, Utensils, X } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Chip, IconButton } from '../../components/Button';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { tz } from '../../dates';
import { outbox } from '../../lib/queue';
import { useApp } from '../../state';
import { colors, hues, space, type, ui } from '../../theme';
import { Amount } from './Amount';
import { afterMeal, Amounts, blankDraft, Draft, fmt, Food, LogEntry, Macro, macroInfo, mealAt, meals, pickFood, readDraft, recentFoods, searchFoods, sentence, setField, setName, stepQty, tidy } from './logic';

type Props = { now: Date; foods: Food[]; log: LogEntry[]; eaten: Record<Macro, number> | null; targets: Amounts };

const about = (f: Food) => [f.kcal == null ? '' : `${fmt(tidy('kcal', f.kcal))} kcal`, f.serving].filter(Boolean).join(', ');

export function MealForm({ now, foods, log, eaten, targets }: Props) {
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
      await outbox.add('meal', read.meal);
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

  const open = draft.name !== '' || Object.values(draft.fields).some(Boolean);

  return (
    <View>
      <View style={{ marginBottom: space.m, justifyContent: 'center' }}>
        <Input
          accessibilityLabel="Food"
          placeholder="Search or log a food"
          value={draft.name}
          onChangeText={(s) => change(setName(draft, s))}
          autoCorrect={false}
          style={{ minHeight: 52, paddingLeft: 48, paddingRight: open ? 52 : space.l }}
        />
        <View style={{ position: 'absolute', left: space.l, pointerEvents: 'none' }}>
          <Search size={20} color={colors.dim} strokeWidth={2.25} />
        </View>
        {open ? <IconButton icon={X} label="Clear this meal" color={colors.dim} disabled={saving} onPress={() => change(blankDraft)} style={{ position: 'absolute', right: space.xs }} /> : null}
      </View>
      {open ? (
        <Card title="Log a meal" icon={Utensils} hue={hues.food}>
          {hits.length > 0 ? (
            <View style={{ marginTop: -space.s, marginBottom: space.l }}>
              {hits.map((f, i) => (
                <Pressable
                  key={`${i}:${f.name}`}
                  accessibilityRole="button"
                  onPress={() => change(pickFood(draft, f))}
                  style={({ pressed }) => [ui.row, { gap: space.m, minHeight: 52, paddingVertical: space.s, borderBottomWidth: 1, borderColor: colors.line, opacity: pressed ? 0.7 : 1 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={type.strong} numberOfLines={3}>
                      {f.name}
                    </Text>
                    {about(f) ? (
                      <Text style={type.dim} numberOfLines={2}>
                        {about(f)}
                      </Text>
                    ) : null}
                  </View>
                  <Plus size={20} color={colors.dim} />
                </Pressable>
              ))}
            </View>
          ) : null}
          {draft.base ? (
            <View style={[ui.tile, ui.between, { marginBottom: space.m, gap: space.m }]}>
              <Text style={[type.dim, { flex: 1 }]}>{draft.base.serving || '1 serving'}</Text>
              <View style={[ui.row, { gap: space.xs }]}>
                <IconButton icon={Minus} label="Less" disabled={draft.qty <= 0.5} onPress={() => change(stepQty(draft, -0.5))} style={{ backgroundColor: colors.capsule }} />
                <Text accessibilityLabel={`Quantity ${draft.qty}`} accessibilityLiveRegion="polite" style={[type.num, { minWidth: 48, textAlign: 'center' }]}>
                  {draft.qty}
                </Text>
                <IconButton icon={Plus} label="More" onPress={() => change(stepQty(draft, 0.5))} style={{ backgroundColor: colors.capsule }} />
              </View>
            </View>
          ) : null}
          <View style={ui.row}>{field('kcal')}</View>
          <View style={[ui.row, { alignItems: 'flex-end', gap: space.s }]}>{(['protein_g', 'carbs_g', 'fat_g'] as const).map(field)}</View>
          <View style={[ui.wrap, { marginBottom: space.l }]}>
            {meals.map((m) => (
              <Chip key={m} label={sentence(m)} selected={(draft.meal ?? mealAt(now)) === m} onPress={() => change({ ...draft, meal: m })} />
            ))}
          </View>
          {after ? (
            <View style={{ marginBottom: space.l }}>
              <Text style={type.dim}>After this meal</Text>
              <Amount value={after} />
            </View>
          ) : null}
          {problem ? (
            <Text accessibilityLiveRegion="polite" style={[type.dim, { color: colors.danger, marginBottom: space.m }]}>
              {problem}
            </Text>
          ) : null}
          <Button title="Log meal" icon={Check} onPress={save} disabled={saving} />
        </Card>
      ) : null}
    </View>
  );
}
