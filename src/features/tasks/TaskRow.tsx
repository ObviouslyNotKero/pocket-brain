import { Check, Undo2 } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { colors, hues, radius, space, type, ui } from '../../theme';
import { Task, whenLabel } from './logic';

type RowProps = { task: Task; now: Date; late?: boolean; onTick: () => void };

export function TaskRow({ task, now, late, onTick }: RowProps) {
  const when = whenLabel(task, now);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: task.done }}
      accessibilityLabel={when ? `${task.title}, ${when}` : task.title}
      onPress={onTick}
      style={({ pressed }) => [ui.row, { gap: space.m, minHeight: 48, paddingVertical: 6, alignItems: 'flex-start', opacity: pressed ? 0.7 : 1 }]}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: radius.cell,
          borderWidth: task.done ? 0 : 2,
          borderColor: colors.faint,
          backgroundColor: task.done ? hues.tasks : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {task.done ? <Check size={16} color={colors.accentInk} strokeWidth={3} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[type.body, task.done ? { color: colors.dim, textDecorationLine: 'line-through' } : null]}>{task.title}</Text>
        {when ? <Text style={[type.dim, late ? { color: colors.danger } : null]}>{when}</Text> : null}
      </View>
    </Pressable>
  );
}

export function UndoBar({ undo }: { undo: { title: string; run: () => void } | null }) {
  if (!undo) return null;
  return (
    <View style={[ui.row, { gap: space.m, marginVertical: space.s }]}>
      <Text style={[type.dim, { flex: 1 }]} numberOfLines={1}>
        Ticked: {undo.title}
      </Text>
      <Button title="Undo" icon={Undo2} kind="ghost" onPress={undo.run} />
    </View>
  );
}
