import { ChevronDown, ChevronUp, LucideIcon, Moon, Sunrise, Undo2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Waiting } from '../../components/Card';
import { IconTile } from '../../components/Tiles';
import { colors, hues, space, type, ui } from '../../theme';
import { dayName, Entry } from './logic';

const kinds = {
  morning: { name: 'Morning brief', icon: Sunrise },
  evening: { name: 'Evening debrief', icon: Moon },
};

export function EntryBody({ entry }: { entry: Entry }) {
  return (
    <View style={{ gap: space.m }}>
      {entry.fields.map((f, i) => (
        <View key={i}>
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
  return onUndo ? <Button title="Undo" icon={Undo2} kind="ghost" onPress={onUndo} style={{ marginTop: space.m }} /> : null;
}

type HeaderProps = { title: string; name: string; icon: LucideIcon; summary?: string; open: boolean; onToggle: () => void };

export function EntryHeader({ title, name, icon, summary, open, onToggle }: HeaderProps) {
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${name}`}
      accessibilityState={{ expanded: open }}
      onPress={onToggle}
      style={({ pressed }) => [ui.row, { gap: space.m, minHeight: 44, opacity: pressed ? 0.7 : 1 }]}
    >
      <IconTile icon={icon} hue={hues.journal} />
      <View style={{ flex: 1 }}>
        <Text style={type.strong}>{title}</Text>
        <Text style={type.dim} numberOfLines={1}>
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
  const { name, icon } = kinds[entry.kind];
  const title = entry.date ? dayName(entry.date, now) : entry.title;
  return (
    <Card>
      <EntryHeader title={title} name={name} icon={icon} summary={entry.lines[0]} open={open} onToggle={() => setPicked(!open)} />
      {open ? (
        <View style={{ marginTop: space.m }}>
          <EntryBody entry={entry} />
        </View>
      ) : null}
      <Waiting count={entry.waiting ? 1 : 0} error={error} />
      <UndoButton onUndo={onUndo} />
    </Card>
  );
}
