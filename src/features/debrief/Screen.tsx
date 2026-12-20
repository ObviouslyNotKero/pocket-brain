import * as Haptics from 'expo-haptics';
import { BookOpen, Moon, Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { Section } from '../../components/Tiles';
import { addDays, ymd } from '../../dates';
import { describe } from '../../lib/api';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { colors, hues, space, type } from '../../theme';
import { useNow } from '../../useNow';
import { BriefEntry } from './BriefCards';
import { withBriefs } from './briefs';
import { EntryBody, EntryCard, UndoButton } from './EntryCard';
import { DebriefForm } from './Form';
import { canSave, dayName, debriefDay, Entry, eveningsOn, hasDebrief, isTouched, Kind, toDebrief, undoFor } from './logic';
import { MoodStrip } from './MoodStrip';
import { useBriefs } from './useBriefs';
import { useDraft } from './useDraft';
import { useJournal } from './useJournal';

const page = 10;
const settle = 1000;

const emptyText = {
  morning: 'No morning briefs yet. The app looks for headings with "morning" or "brief" in them, such as "Morning brief, Thu 17 Dec".',
  evening: 'No evening debriefs yet. The app looks for headings that start with a date, such as "Thu 17 Dec", usually under a heading called "Entries".',
  linkedMorning: 'No morning briefs yet. Each day in your Briefs doc starts with a line like "=== 2026-12-20 ===".',
  all: 'Nothing here yet. The app looks for headings that start with a date, such as "Thu 17 Dec", and headings with "morning" or "brief" in them.',
};

function keyed(entries: Entry[]): { key: string; entry: Entry }[] {
  const seen = new Map<string, number>();
  return [...entries]
    .reverse()
    .map((entry) => {
      const base = `${entry.date}|${entry.kind}|${entry.title}`;
      const n = seen.get(base) ?? 0;
      seen.set(base, n + 1);
      return { key: `${base}|${n}`, entry };
    })
    .reverse();
}

export function DebriefScreen() {
  const { source, remote, pending, journal } = useJournal();
  const briefs = useBriefs();
  const { setMessage } = useApp();
  const { draft, change, clear } = useDraft();
  const now = new Date(useNow());
  const [picked, setPicked] = useState<{ day: string; on: string } | null>(null);
  const [another, setAnother] = useState<string | null>(null);
  const [filter, setFilter] = useState<Kind | null>(null);
  const [limit, setLimit] = useState(page);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const savedAt = useRef(0);

  const today = ymd(now);
  const yesterday = ymd(addDays(now, -1));
  const due = debriefDay(now);
  const started = draft && isTouched(draft) ? draft.date : null;
  const day = started ?? (picked?.on === due ? picked.day : due);
  const days = [...new Set([day, yesterday, today])].sort();
  const existing = eveningsOn(journal, day);
  const unsaved = !!draft && isTouched(draft) && !hasDebrief(existing, toDebrief(draft, day));
  const showForm = existing.length === 0 || another === day || unsaved;
  const error = pending.find((p) => p.error)?.error;
  const ready = source.status === 'ready';

  const pickDay = (d: string) => {
    setPicked({ day: d, on: due });
    if (unsaved) change({ date: d });
    else clear();
  };

  const refresh = async () => {
    setRefreshing(true);
    await outbox.flush();
    await Promise.all([remote.refresh(), briefs.remote.refresh()]);
    setRefreshing(false);
  };

  const save = async () => {
    if (!draft || busy.current || !canSave(draft)) return;
    busy.current = true;
    setSaving(true);
    try {
      await outbox.add('debrief', toDebrief(draft, day));
      savedAt.current = Date.now();
      setPicked({ day, on: due });
      setAnother(null);
      clear();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    } catch (e) {
      setMessage(`Couldn't save: ${describe(e)}. Your text is still here.`);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const undo = async (id: string) => {
    try {
      setMessage((await outbox.remove(id)) ? 'Removed that debrief' : 'That debrief is already on its way');
    } catch {
      setMessage("Couldn't undo that on your phone. Try again.");
    }
  };
  const undoOf = (entry: Entry) => {
    const id = undoFor(pending, entry);
    return id ? () => undo(id) : undefined;
  };

  const addAnother = () => {
    if (Date.now() - savedAt.current < settle) return;
    setPicked({ day, on: due });
    setAnother(day);
    clear();
  };

  const shownOnTop = ready && !showForm ? existing : [];
  const entries = withBriefs(journal.entries, briefs.list);
  const listed = entries.filter((e) => !shownOnTop.includes(e));
  const list = keyed(listed.filter((e) => !filter || e.kind === filter));
  const known = !!remote.data || entries.length > 0;
  const empty = filter === 'morning' && briefs.list ? emptyText.linkedMorning : emptyText[filter ?? 'all'];
  const pickFilter = (kind: Kind | 'all') => {
    setFilter(kind === 'all' ? null : kind);
    setLimit(page);
  };

  return (
    <Screen title="Journal" tab refreshing={refreshing} onRefresh={ready ? refresh : undefined}>
      {ready ? null : (
        <Card title="Connect your journal" icon={BookOpen} hue={hues.journal}>
          <ConnectPrompt source={source} link="journal" what="read your briefs and fill the evening debrief" />
        </Card>
      )}
      {ready && draft && showForm ? <DebriefForm draft={draft} day={day} days={days} now={now} saving={saving} onDay={pickDay} onChange={change} onSave={save} /> : null}
      {shownOnTop.length > 0 ? (
        <Card title="Evening debrief" icon={Moon} hue={hues.journal}>
          <View style={{ marginBottom: space.m }}>
            <Segmented label="Day" options={days.map((d) => ({ value: d, label: dayName(d, now) }))} value={day} onChange={pickDay} />
          </View>
          {shownOnTop.map((entry, i) => (
            <View key={i} style={[{ marginBottom: space.m }, i > 0 ? { paddingTop: space.m, borderTopWidth: 1, borderColor: colors.line } : null]}>
              <EntryBody entry={entry} />
              <Waiting count={entry.waiting ? 1 : 0} error={error} />
              <UndoButton onUndo={undoOf(entry)} />
            </View>
          ))}
          <Button title="Add another" icon={Plus} kind="ghost" onPress={addAnother} />
        </Card>
      ) : null}
      {known ? <MoodStrip moods={journal.moods} now={now} /> : null}
      {ready || known ? (
        <>
          <Section title="Entries" />
          <Segmented<Kind | 'all'>
            label="Show"
            options={[
              { value: 'all', label: 'All' },
              { value: 'morning', label: 'Morning' },
              { value: 'evening', label: 'Evening' },
            ]}
            value={filter ?? 'all'}
            onChange={pickFilter}
          />
        </>
      ) : null}
      <Problem text={remote.error} />
      <Problem text={briefs.remote.error && `Briefs doc, ${briefs.remote.error}`} />
      {!known && remote.loading ? <Text style={type.dim}>Loading your journal...</Text> : null}
      {known && list.length === 0 ? <Text style={[type.dim, { marginTop: space.m }]}>{shownOnTop.length > 0 && filter !== 'morning' ? 'Earlier entries show up here.' : empty}</Text> : null}
      <View style={{ marginTop: space.m }}>
        {list.slice(0, limit).map(({ key, entry }, i) => (
          entry.brief ? <BriefEntry key={key} entry={entry} now={now} newest={i === 0} /> : <EntryCard key={key} entry={entry} now={now} newest={i === 0} error={error} onUndo={undoOf(entry)} />
        ))}
      </View>
      {list.length > limit ? <Button title="Show more" kind="ghost" onPress={() => setLimit(limit + page)} /> : null}
    </Screen>
  );
}
