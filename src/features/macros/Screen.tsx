import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Button, IconButton } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { ProgressBar } from '../../components/Charts';
import { List, Section } from '../../components/List';
import { Screen } from '../../components/Screen';
import { addDays, dayLabel, fromYmd, ymd } from '../../dates';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { MacroRow } from './Amount';
import { useMacros } from './data';
import { dayEntries, fmt, noAmounts, Standing, standing, totalOf, undoMessage } from './logic';
import { MealForm } from './MealForm';
import { MealRow, WaitingMeal } from './MealRow';

function CaloriesLeft({ value, eaten }: { value: Standing; eaten: number }) {
  const ink = value.state === 'over' ? { color: colors.danger } : null;
  const label = `Calories, ${value.text}`;
  return (
    <View style={{ gap: space.s }}>
      <View
        accessible={value.share == null}
        aria-hidden={value.share != null}
        accessibilityLabel={label}
        style={[ui.row, { flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.s }]}
      >
        {value.number ? (
          <Text maxFontSizeMultiplier={1.2} style={[type.display, ink]}>
            {value.number}
          </Text>
        ) : null}
        <Text style={[value.number ? type.unit : type.title, { flexShrink: 1 }, ink]}>{value.words}</Text>
      </View>
      {value.share == null ? null : <ProgressBar value={value.share} label={label} hue={ink ? colors.danger : colors.accent} />}
      <Text style={type.caption}>{value.state === 'open' ? "Add a kcal row to the targets tab to see what's left." : `${fmt(eaten)} kcal eaten`}</Text>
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
          <ConnectPrompt source={source} link="macros" what="log meals and see what's left today" />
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
      setMessage("Couldn't undo that on this phone. Try again.");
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
        <Button title="Back to today" kind="ghost" onPress={() => setPast(null)} style={{ marginBottom: space.m }} />
      )}

      <View style={{ marginTop: space.m }}>
        {data ? (
          <View style={{ gap: space.l }}>
            <CaloriesLeft value={kcal} eaten={eaten.kcal} />
            <View style={{ gap: space.m }}>
              {(['protein_g', 'carbs_g', 'fat_g'] as const).map((m) => (
                <MacroRow key={m} macro={m} value={standing(m, eaten[m], targets[m])} />
              ))}
            </View>
          </View>
        ) : remote.error ? null : (
          <Text style={type.caption}>Loading your food log</Text>
        )}
        <Problem subject="your Food sheet" text={remote.error} />
      </View>

      <Section title={isToday ? "Today's meals" : 'Meals'}>
        {items.length === 0 ? (
          <Text style={type.caption}>{isToday ? 'Meals you log today show up here.' : 'Nothing logged on this day.'}</Text>
        ) : (
          <List>
            {items.map((item, i) => (
              <MealRow key={item.waiting?.id ?? `row-${items.length - i}`} item={item} onUndo={undo} />
            ))}
          </List>
        )}
      </Section>
    </Screen>
  );
}
