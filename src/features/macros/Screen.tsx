import { ChevronLeft, ChevronRight, Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, IconButton } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { Gauge } from '../../components/Gauge';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Tiles';
import { addDays, dayLabel, fromYmd, ymd } from '../../dates';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { MacroRow, standingHue, StandingIcon } from './Amount';
import { useMacros } from './data';
import { dayEntries, fmt, noAmounts, Standing, standing, totalOf, undoMessage } from './logic';
import { MealForm } from './MealForm';
import { MealRow, WaitingMeal } from './MealRow';

const quarters = [1, 1, 1, 1];

function CalorieGauge({ value, eaten }: { value: Standing; eaten: number }) {
  const color = value.state === 'over' ? { color: colors.danger } : null;
  return (
    <View style={{ marginTop: space.s, marginBottom: space.xxl }}>
      <Gauge value={value.share ?? 0} segments={quarters} hue={standingHue(value)} label={`Calories, ${value.text}`}>
        <View aria-hidden style={{ width: '100%', alignItems: 'center' }}>
          {value.number ? (
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[type.hero, color]}>
              {value.number}
            </Text>
          ) : null}
          <View style={{ flexDirection: value.number ? 'row' : 'column', alignItems: 'center', gap: 6 }}>
            <StandingIcon value={value} size={value.number ? 18 : 32} />
            <Text maxFontSizeMultiplier={1.2} style={[value.number ? type.h2 : type.h1, { flexShrink: 1, textAlign: 'center' }, color]}>
              {value.words}
            </Text>
          </View>
        </View>
      </Gauge>
      <Text style={[type.dim, { textAlign: 'center', marginTop: space.s }]}>
        {value.state === 'open' ? 'Add a kcal target to your sheet to see what is left.' : `${fmt(eaten)} kcal eaten`}
      </Text>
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
      <Screen title="Food" aside={dayLabel(now)} tab>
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
  const items = dayEntries(log, pending, day);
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

  const undo = async (item: WaitingMeal) => {
    try {
      const removed = await outbox.remove(item.id);
      setMessage(undoMessage(item.payload.food, removed, item.attempts));
      if (removed && item.attempts > 0) await remote.refresh();
    } catch {
      setMessage("Couldn't undo that on your phone. Try again.");
    }
  };

  return (
    <Screen
      title="Food"
      aside={dayLabel(fromYmd(day))}
      tab
      refreshing={refreshing}
      onRefresh={refresh}
      action={
        <View style={[ui.row, { gap: space.s }]}>
          <IconButton icon={ChevronLeft} label="Previous day" filled disabled={day <= oldest} onPress={() => move(-1)} />
          <IconButton icon={ChevronRight} label="Next day" filled disabled={isToday} onPress={() => move(1)} />
        </View>
      }
    >
      {isToday ? (
        <MealForm now={now} foods={data?.foods ?? []} log={log} eaten={data ? eaten : null} targets={targets} />
      ) : (
        <Button title="Back to today" icon={Undo2} kind="ghost" onPress={() => setPast(null)} style={{ marginBottom: space.m }} />
      )}

      {data ? (
        <>
          <CalorieGauge value={kcal} eaten={eaten.kcal} />
          <Card style={{ gap: space.l }}>
            {(['protein_g', 'carbs_g', 'fat_g'] as const).map((m) => (
              <MacroRow key={m} macro={m} value={standing(m, eaten[m], targets[m])} />
            ))}
          </Card>
        </>
      ) : remote.error ? null : (
        <Text style={type.dim}>Loading your food log</Text>
      )}
      {remote.error ? (
        <View style={{ marginBottom: space.m }}>
          <Problem text={remote.error} />
        </View>
      ) : null}

      <Section title={`${isToday ? "Today's meals" : 'Meals'}${items.length ? ` (${items.length})` : ''}`} />
      {items.length === 0 ? (
        <Text style={type.dim}>{isToday ? 'Meals you log today show up here.' : 'Nothing logged this day.'}</Text>
      ) : (
        <Card style={{ paddingVertical: space.xs }}>
          {items.map((item, i) => (
            <MealRow key={item.waiting?.id ?? `row-${items.length - i}`} item={item} first={i === 0} onUndo={undo} />
          ))}
        </Card>
      )}
    </Screen>
  );
}
