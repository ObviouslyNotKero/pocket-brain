import { Check, X } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Button, IconButton } from '../../components/Button';
import { Waiting } from '../../components/Card';
import { OutboxItem } from '../../lib/outbox';
import { colors, radius, space, stroke, touch, type, ui } from '../../theme';
import { parseLine, Task, Tick, whenLabel } from './logic';

type RowProps = { task: Task; now: Date; late?: boolean; onTick: () => void };

const box = 24;

export function TaskRow({ task, now, late, onTick }: RowProps) {
  const when = whenLabel(task, now);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: task.done }}
      accessibilityLabel={when ? `${task.title}, ${when}` : task.title}
      onPress={onTick}
      style={({ pressed }) => [ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.s, alignItems: 'flex-start', opacity: pressed ? 0.7 : 1 }]}
    >
      <View
        style={{
          width: box,
          height: box,
          borderRadius: radius.cell,
          borderWidth: task.done ? 0 : stroke.focus,
          borderColor: colors.dim,
          backgroundColor: task.done ? colors.good : colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {task.done ? <Check size={16} color={colors.accentInk} strokeWidth={2.25} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[type.body, task.done ? { color: colors.dim, textDecorationLine: 'line-through' } : null]}>{task.title}</Text>
        {when ? <Text style={[type.caption, late ? { color: colors.danger } : null]}>{when}</Text> : null}
      </View>
    </Pressable>
  );
}

export function UndoBar({ undo }: { undo: { title: string; run: () => void } | null }) {
  if (!undo) return null;
  return (
    <View style={[ui.row, { gap: space.m, marginVertical: space.s }]}>
      <Text style={[type.caption, { flex: 1 }]} numberOfLines={1}>
        Ticked: {parseLine(undo.title, 'todo', false, new Date()).title}
      </Text>
      <Button title="Undo" kind="ghost" onPress={undo.run} />
    </View>
  );
}

export function FailedTicks({ pending, onRemove }: { pending: OutboxItem<Tick>[]; onRemove: (id: string) => void }) {
  const failed = pending.filter((p) => p.error);
  return (
    <>
      {failed.map((p) => {
        const title = parseLine(p.payload.text, p.payload.kind, false, new Date()).title;
        return (
          <View key={p.id} style={[ui.row, { gap: space.s, marginTop: space.s }]}>
            <Text style={[type.caption, { flex: 1 }]} numberOfLines={2}>
              {p.payload.done ? 'Ticked' : 'Unticked'}: {title}
            </Text>
            <IconButton icon={X} label={`Remove the change to ${title}`} color={colors.dim} onPress={() => onRemove(p.id)} />
          </View>
        );
      })}
      <Waiting count={failed.length} error={failed[0]?.error} />
    </>
  );
}
