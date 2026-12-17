import { ChevronLeft, ChevronRight, Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { addDays, dayLabel, fromYmd, ymd } from '../../dates';
import { OutboxItem } from '../../lib/outbox';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { Bar } from './Bar';
import { useMacros } from './data';
import { DayEntry, dayEntries, fmt, macroInfo, MealPayload, noAmounts, sentence, Standing, standing, tidy, totalOf, undoMessage, undoTarget } from './logic';
import { MealForm } from './MealForm';

type WaitingMeal = OutboxItem<MealPayload>;

function Headline({ value }: { value: Standing }) {
  const color = value.state === 'over' ? { color: colors.danger } : null;
  return (
    <View accessible accessibilityLabel={value.text} style={{ marginBottom: space.m }}>
      {value.number ? <Text style={[type.display, color]}>{value.number}</Text> : null}
      <Text style={[value.number ? type.body : type.h1, color]}>{value.words}</Text>
    </View>
  );
}

function MealRow({ item: { entry, waiting }, onUndo }: { item: DayEntry<WaitingMeal>; onUndo: (item: WaitingMeal) => void }) {
  return (
    <View style={{ paddingVertical: space.s, borderTopWidth: 1, borderColor: colors.line }}>
      <View style={[ui.row, { gap: space.m, minHeight: 44 }]}>
        <View style={{ flex: 1 }}>
          <Text style={type.body}>{entry.food || 'No name'}</Text>
          <Text style={type.dim}>{[sentence(entry.meal), entry.time, entry.amount].filter(Boolean).join(', ')}</Text>
        </View>
        <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>{entry.kcal == null ? 'No calories' : `${fmt(tidy('kcal', entry.kcal))} kcal`}</Text>
        {waiting ? <IconButton icon={Undo2} label={`Undo ${entry.food}`} onPress={() => onUndo(waiting)} /> : null}
      </View>
      {waiting ? <Waiting count={1} error={waiting.error} /> : null}
    </View>
  );
}

export function MacrosScreen() {
  const now = new Date(useNow());
  const { setMessage } = useApp();
  const { source, remote, pending } = useMacros();
  const [past, setPast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  if (source.status !== 'ready') {
    return (
      <Screen title="Food" tab>
        <Card>
          <ConnectPrompt source={source} link="macros" what="log meals and see what is left today" />
          <Waiting count={pending.length} />
        </Card>
      </Screen>
    );
  }

  const { data } = remote;
  const log = data?.log ?? [];
  const targets = data?.targets ?? noAmounts;
  const today = ymd(now);
  const day = past && past < today ? past : today;
  const isToday = day === today;
  const items = dayEntries(log, pending, day, data?.header);
  const eaten = totalOf(items.map((x) => x.entry));
  const kcal = standing('kcal', eaten.kcal, targets.kcal);
  const oldest = [...log, ...pending.map((p) => p.payload)].reduce((first, e) => (e.date < first ? e.date : first), today);

  const move = (by: number) => {
    const next = ymd(addDays(fromYmd(day), by));
    setPast(next < today ? next : null);
  };

  const refresh = async () => {
    setRefreshing(true);
    await outbox.flush();
    await remote.refresh();
    setRefreshing(false);
  };

  const undo = async (picked: WaitingMeal) => {
    const item = undoTarget(picked, pending, data?.header);
    try {
      const removed = await outbox.remove(item.id);
      setMessage(undoMessage(item.payload.food, removed, item.attempts));
      if (removed && item.attempts > 0) await remote.refresh();
    } catch {
      setMessage("Couldn't undo that on your phone. Try again.");
    }
  };

  return (
    <Screen title="Food" tab refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <View style={[ui.between, { marginBottom: space.s }]}>
          <IconButton icon={ChevronLeft} label="Previous day" filled disabled={day <= oldest} onPress={() => move(-1)} />
          <Text style={type.strong}>{isToday ? 'Today' : dayLabel(fromYmd(day))}</Text>
          <IconButton icon={ChevronRight} label="Next day" filled disabled={isToday} onPress={() => move(1)} />
        </View>
        {data ? (
          <>
            <Headline value={kcal} />
            <Bar label="Calories" value={kcal} height={10} />
            {(['protein_g', 'carbs_g', 'fat_g'] as const).map((m) => {
              const value = standing(m, eaten[m], targets[m]);
              return (
                <View key={m} style={{ marginTop: space.l, gap: 6 }}>
                  <View style={[ui.between, { gap: space.m }]}>
                    <Text style={type.body}>{macroInfo[m].label}</Text>
                    <Text style={[type.dim, { flexShrink: 1, textAlign: 'right' }, value.state === 'over' ? { color: colors.danger } : null]}>{value.text}</Text>
                  </View>
                  <Bar label={macroInfo[m].label} value={value} height={6} />
                </View>
              );
            })}
          </>
        ) : remote.error ? null : (
          <Text style={type.dim}>Loading your food log</Text>
        )}
        <Problem text={remote.error} />
      </Card>

      {isToday ? <MealForm now={now} foods={data?.foods ?? []} log={log} pending={pending} header={data?.header} eaten={data ? eaten : null} targets={targets} /> : null}

      <Card title={isToday ? "Today's meals" : 'Meals'}>
        {items.length === 0 ? <Text style={type.dim}>{isToday ? 'Meals you log today show up here.' : 'Nothing logged this day.'}</Text> : null}
        {items.map((item, i) => (
          <MealRow key={item.waiting?.id ?? `row-${items.length - i}`} item={item} onUndo={undo} />
        ))}
      </Card>
    </Screen>
  );
}
