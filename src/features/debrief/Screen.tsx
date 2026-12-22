import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Button } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { EmptyState } from '../../components/EmptyState';
import { List, Section } from '../../components/List';
import { addDays, ymd } from '../../dates';
import { describe } from '../../lib/api';
import { haptic } from '../../lib/haptics';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { space, type } from '../../theme';
import { useNow } from '../../useNow';
import { BriefEntry } from './BriefCards';
import { withBriefs } from './briefs';
import { EntryBody, EntryCard, UndoButton } from './EntryCard';
import { DebriefForm } from './Form';
import { canSave, dayName, debriefDay, Entry, eveningsOn, hasDebrief, isTouched, Kind, toDebrief, topBrief, undoFor } from './logic';
import { MoodStrip } from './MoodStrip';
import { useBriefs } from './useBriefs';
import { useDraft } from './useDraft';
import { useJournal } from './useJournal';

const page = 10;
const settle = 1000;
const clock = () => Date.now();

const emptyText = {
  morning: 'No briefs yet. Add your Briefs doc in Settings, or a heading like “Thu 17 Dec brief” to your Journal doc.',
  evening: 'No debriefs yet. Save one above, or add a dated heading like “Thu 17 Dec” under Entries.',
  linkedMorning: 'No briefs yet. Each day in your Briefs doc starts with a line like “=== 2026-12-20 ===”.',
  all: 'Nothing here yet. Save a debrief above, or add a dated heading like “Thu 17 Dec” to your Journal doc.',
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
  const { brief: asked } = useLocalSearchParams<{ brief?: string }>();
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
      savedAt.current = clock();
      setPicked({ day, on: due });
      setAnother(null);
      clear();
      haptic('success');
    } catch (e) {
      setMessage(`Couldn't save: ${describe(e)}. Your text is still here.`);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const undo = async (id: string) => {
    try {
      setMessage((await outbox.remove(id)) ? 'Removed that debrief' : 'Too late to undo. That debrief is already being sent.');
    } catch {
      setMessage("Couldn't undo that on this phone. Try again.");
    }
  };
  const undoOf = (entry: Entry) => {
    const id = undoFor(pending, entry);
    return id ? () => undo(id) : undefined;
  };

  const addAnother = () => {
    if (clock() - savedAt.current < settle) return;
    setPicked({ day, on: due });
    setAnother(day);
    clear();
  };

  const shownOnTop = ready && !showForm ? existing : [];
  const entries = withBriefs(journal.entries, briefs.list);
  const top = topBrief(entries, now, { drafting: unsaved, asked: asked === today });
  const listed = entries.filter((e) => !shownOnTop.includes(e) && e !== top);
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
        <Card title="Connect your journal">
          <ConnectPrompt source={source} link="journal" what="save and read your debriefs" />
        </Card>
      )}
      {top ? (
        <List style={{ marginBottom: space.l }}>
          <BriefEntry entry={top} now={now} newest />
        </List>
      ) : null}
      {ready && draft && showForm ? <DebriefForm draft={draft} day={day} days={days} now={now} saving={saving} onDay={pickDay} onChange={change} onSave={save} /> : null}
      {shownOnTop.length > 0 ? (
        <Card title="Evening debrief">
          <View style={{ marginBottom: space.m }}>
            <Segmented label="Day" options={days.map((d) => ({ value: d, label: dayName(d, now) }))} value={day} onChange={pickDay} />
          </View>
          <List>
            {shownOnTop.map((entry, i) => (
              <View key={i} style={[{ paddingBottom: space.m }, i > 0 ? { paddingTop: space.m } : null]}>
                <EntryBody entry={entry} />
                <Waiting count={entry.waiting ? 1 : 0} error={error} />
                <UndoButton onUndo={undoOf(entry)} />
              </View>
            ))}
          </List>
          <Button title="Add another debrief" kind="ghost" onPress={addAnother} />
        </Card>
      ) : null}
      {known ? <MoodStrip moods={journal.moods} now={now} /> : null}
      {ready || known ? (
        <>
          <Section title="Entries">
            <Segmented<Kind | 'all'>
              label="Show"
              options={[
                { value: 'all', label: 'All' },
                { value: 'morning', label: 'Briefs' },
                { value: 'evening', label: 'Debriefs' },
              ]}
              value={filter ?? 'all'}
              onChange={pickFilter}
            />
          </Section>
        </>
      ) : null}
      <Problem subject="your Journal doc" text={remote.error} />
      <Problem subject="your Briefs doc" text={briefs.remote.error} />
      {!known && remote.loading ? <Text style={[type.caption, { marginTop: space.m }]}>Loading your journal</Text> : null}
      {known && list.length === 0 ? <EmptyState text={shownOnTop.length > 0 && filter !== 'morning' ? 'Earlier entries show up here.' : empty} style={{ marginTop: space.s }} /> : null}
      <List style={{ marginTop: space.s }}>
        {list.slice(0, limit).map(({ key, entry }, i) => (
          entry.brief ? <BriefEntry key={key} entry={entry} now={now} newest={i === 0} /> : <EntryCard key={key} entry={entry} now={now} newest={i === 0} error={error} onUndo={undoOf(entry)} />
        ))}
      </List>
      {list.length > limit ? <Button title="Show more" kind="ghost" onPress={() => setLimit(limit + page)} style={{ marginTop: space.s }} /> : null}
    </Screen>
  );
}
