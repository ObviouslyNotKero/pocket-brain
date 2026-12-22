import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Waiting } from '../../components/Card';
import { colors, space, touch, type, ui } from '../../theme';
import { dayName, Entry } from './logic';

const names = {
  morning: 'Morning brief',
  evening: 'Evening debrief',
};

export function EntryBody({ entry }: { entry: Entry }) {
  return (
    <View style={{ gap: space.m }}>
      {entry.fields.map((f, i) => (
        <View key={i} style={{ gap: space.xs }}>
          {f.label ? <Text style={type.label}>{f.label}</Text> : null}
          {f.text ? (
            <Text selectable style={type.body}>
              {f.text}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function UndoButton({ onUndo }: { onUndo?: () => void }) {
  return onUndo ? <Button title="Undo" kind="ghost" onPress={onUndo} style={{ marginTop: space.m, alignSelf: 'flex-start' }} /> : null;
}

type HeaderProps = { title: string; name: string; summary?: string; open: boolean; onToggle: () => void };

export function EntryHeader({ title, name, summary, open, onToggle }: HeaderProps) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${name}`}
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      style={({ pressed }) => [ui.row, { gap: space.m, minHeight: touch, paddingVertical: space.s, opacity: pressed ? 0.7 : 1 }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={type.strong}>{title}</Text>
        <Text style={type.caption} numberOfLines={1}>
          {open || !summary ? name : `${name}. ${summary}`}
        </Text>
      </View>
      <Chevron size={20} color={colors.dim} />
    </Pressable>
  );
}

type CardProps = { entry: Entry; now: Date; newest: boolean; error?: string | null; onUndo?: () => void };

export function EntryCard({ entry, now, newest, error, onUndo }: CardProps) {
  const [picked, setPicked] = useState<boolean | null>(null);
  const open = picked ?? newest;
  const title = entry.date ? dayName(entry.date, now) : entry.title;
  const more = open || !!entry.waiting || !!onUndo;
  return (
    <View style={{ paddingBottom: more ? space.m : 0 }}>
      <EntryHeader title={title} name={names[entry.kind]} summary={entry.lines[0]} open={open} onToggle={() => setPicked(!open)} />
      {open ? (
        <View style={{ marginTop: space.s }}>
          <EntryBody entry={entry} />
        </View>
      ) : null}
      <Waiting count={entry.waiting ? 1 : 0} error={error} />
      <UndoButton onUndo={onUndo} />
    </View>
  );
}
