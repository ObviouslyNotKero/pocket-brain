import { Coffee, Cookie, LucideIcon, Soup, Undo2, Utensils } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { IconButton } from '../../components/Button';
import { Waiting } from '../../components/Card';
import { IconTile } from '../../components/Tiles';
import { OutboxItem } from '../../lib/outbox';
import { colors, hues, space, type, ui } from '../../theme';
import { DayEntry, fmt, MealPayload, sentence, tidy } from './logic';

export type WaitingMeal = OutboxItem<MealPayload>;

const icons = new Map<string, LucideIcon>([
  ['breakfast', Coffee],
  ['lunch', Soup],
  ['dinner', Utensils],
  ['snack', Cookie],
]);

type Props = { item: DayEntry<WaitingMeal>; first: boolean; onUndo: (item: WaitingMeal) => void };

export function MealRow({ item: { entry, waiting }, first, onUndo }: Props) {
  const name = entry.food || 'No name';
  const about = [sentence(entry.meal), entry.time, entry.amount].filter(Boolean).join(', ');
  return (
    <View style={{ paddingVertical: space.m, borderTopWidth: first ? 0 : 1, borderColor: colors.line }}>
      <View accessible style={[ui.row, { gap: space.m }]}>
        <IconTile icon={icons.get(entry.meal) ?? Utensils} hue={hues.food} />
        <View style={[ui.row, { flex: 1, flexWrap: 'wrap', columnGap: space.m, rowGap: space.xs }]}>
          <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 140 }}>
            <Text style={type.strong} numberOfLines={8}>
              {name}
            </Text>
            {about ? (
              <Text style={type.dim} numberOfLines={3}>
                {about}
              </Text>
            ) : null}
          </View>
          {entry.kcal == null ? (
            <Text style={type.dim}>No calories</Text>
          ) : (
            <Text style={[type.strong, { fontVariant: ['tabular-nums'] }]}>
              {fmt(tidy('kcal', entry.kcal))}
              <Text style={type.dim}> kcal</Text>
            </Text>
          )}
        </View>
      </View>
      {waiting ? (
        <View style={[ui.row, { gap: space.m, paddingLeft: 32 + space.m }]}>
          <View style={{ flex: 1, paddingBottom: space.s }}>
            <Waiting count={1} error={waiting.error} />
          </View>
          <IconButton icon={Undo2} label={`Undo ${name}`} color={colors.dim} onPress={() => onUndo(waiting)} />
        </View>
      ) : null}
    </View>
  );
}
