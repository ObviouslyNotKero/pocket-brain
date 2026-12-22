import { Undo2 } from 'lucide-react-native';
import { View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Waiting } from '../../components/Card';
import { ListRow } from '../../components/List';
import { OutboxItem } from '../../lib/outbox';
import { colors, space, ui } from '../../theme';
import { amountWords, DayEntry, fmt, MealPayload, sentence, tidy } from './logic';

export type WaitingMeal = OutboxItem<MealPayload>;

type Props = { item: DayEntry<WaitingMeal>; onUndo: (item: WaitingMeal) => void };

export function MealRow({ item: { entry, waiting }, onUndo }: Props) {
  const name = entry.food || 'No name';
  const about = [sentence(entry.meal), entry.time, amountWords(entry.amount)].filter(Boolean).join(', ');
  const kcal = entry.kcal == null ? null : `${fmt(tidy('kcal', entry.kcal))} kcal`;
  const row = <ListRow label={name} detail={about || undefined} value={kcal ?? '–'} accessibilityLabel={[name, about, kcal ?? 'no calories'].filter(Boolean).join(', ')} />;
  if (!waiting) return row;
  return (
    <View style={{ paddingBottom: space.s }}>
      <View style={[ui.row, { gap: space.s }]}>
        <View style={{ flex: 1 }}>{row}</View>
        <IconButton icon={Undo2} label={`Undo ${name}`} color={colors.dim} onPress={() => onUndo(waiting)} />
      </View>
      <Waiting count={1} error={waiting.error} />
    </View>
  );
}
