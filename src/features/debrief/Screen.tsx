import * as Haptics from 'expo-haptics';
import { BookOpen, Plus } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Button, Chip } from '../../components/Button';
import { Card, Problem, Waiting } from '../../components/Card';
import { Screen } from '../../components/Screen';
import { addDays, ymd } from '../../dates';
import { describe } from '../../lib/api';
import { outbox } from '../../lib/queue';
import { ConnectPrompt } from '../../source';
import { useApp } from '../../state';
import { hues, space, type, ui } from '../../theme';
import { useNow } from '../../useNow';
import { EntryBody, EntryCard } from './EntryCard';
import { DebriefForm } from './Form';
import { canSave, dayName, debriefDay, Entry, eveningsOn, hasDebrief, isTouched, Kind, toDebrief } from './logic';
import { MoodStrip } from './MoodStrip';
import { useDraft } from './useDraft';
import { useJournal } from './useJournal';

const page = 10;

const emptyText = {
  morning: 'No morning briefs yet. The app looks for headings with "morning" or "brief" in them, such as "Morning brief, Thu 17 Dec".',
  evening: 'No evening debriefs yet. The app looks for headings that start with a date, such as "Thu 17 Dec", usually under a heading called "Entries".',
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
    await remote.refresh();
    setRefreshing(false);
  };

  const save = async () => {
    if (!draft || busy.current || !canSave(draft)) return;
    busy.current = true;
    setSaving(true);
    try {
      await outbox.add('debrief', toDebrief(draft, day));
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

  const addAnother = () => {
    setPicked({ day, on: due });
    setAnother(day);
    clear();
  };

  const shownOnTop = ready && !showForm ? existing : [];
  const listed = journal.entries.filter((e) => !shownOnTop.includes(e));
  const list = keyed(listed.filter((e) => !filter || e.kind === filter));
  const known = !!remote.data || journal.entries.length > 0;
  const toggle = (kind: Kind) => {
    setFilter(filter === kind ? null : kind);
    setLimit(page);
  };

  return (
    <Screen title="Journal" tab refreshing={refreshing} onRefresh={ready ? refresh : undefined}>
      {ready ? null : (
        <Card title="Journal" icon={BookOpen} hue={hues.journal}>
          <ConnectPrompt source={source} link="journal" what="read your briefs and fill the evening debrief" />
        </Card>
      )}
      {ready && draft && showForm ? <DebriefForm draft={draft} day={day} days={days} now={now} saving={saving} onDay={pickDay} onChange={change} onSave={save} /> : null}
      {shownOnTop.length > 0 ? (
        <Card title="Evening debrief" icon={BookOpen} hue={hues.journal}>
          <View style={[ui.wrap, { marginBottom: space.l }]}>
            {days.map((d) => (
              <Chip key={d} label={dayName(d, now)} selected={d === day} onPress={() => pickDay(d)} />
            ))}
          </View>
          {shownOnTop.map((entry, i) => (
            <View key={i} style={{ marginBottom: space.l }}>
              <EntryBody entry={entry} />
              <Waiting count={entry.waiting ? 1 : 0} error={error} />
            </View>
          ))}
          <Button title="Add another" icon={Plus} kind="ghost" onPress={addAnother} />
        </Card>
      ) : null}
      {known ? <MoodStrip moods={journal.moods} now={now} /> : null}
      {ready || known ? (
        <View style={[ui.between, { marginVertical: space.s }]}>
          <Text style={type.h2}>Entries</Text>
          <View style={[ui.row, { gap: space.s }]}>
            <Chip label="Morning" selected={filter === 'morning'} onPress={() => toggle('morning')} />
            <Chip label="Evening" selected={filter === 'evening'} onPress={() => toggle('evening')} />
          </View>
        </View>
      ) : null}
      <Problem text={remote.error} />
      {!known && remote.loading ? <Text style={type.dim}>Loading your journal...</Text> : null}
      {known && list.length === 0 ? <Text style={type.dim}>{shownOnTop.length > 0 && filter !== 'morning' ? 'Earlier entries show up here.' : emptyText[filter ?? 'all']}</Text> : null}
      <View style={{ marginTop: space.s }}>
        {list.slice(0, limit).map(({ key, entry }, i) => (
          <EntryCard key={key} entry={entry} now={now} newest={i === 0} error={error} />
        ))}
      </View>
      {list.length > limit ? <Button title="Show more" kind="ghost" onPress={() => setLimit(limit + page)} /> : null}
    </Screen>
  );
}
