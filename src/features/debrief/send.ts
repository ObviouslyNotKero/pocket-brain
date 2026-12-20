import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, trimStored } from '../../lib/remote';
import { tally } from '../../lib/tally';
import { debriefRequests } from './insert';
import { absorb, copiesOf, Debrief, Journal, parseJournal, refLine } from './logic';

export const journalKey = (id: string) => `journal:${id}`;

const newestFirst = <T extends { date: string }>(list: T[], count: number) => [...list].sort((a, b) => b.date.localeCompare(a.date)).slice(0, count);

trimStored<Journal>('journal', (journal) => ({ entries: newestFirst(journal.entries, 120), moods: newestFirst(journal.moods, 60) }));

export const sendDebrief: Send = async (item: OutboxItem<Debrief>, settings) => {
  const id = settings.links.journal;
  if (!id) throw new Error('add your Journal link in Settings');
  const ref = refLine(item.id);
  const legacy = (await tally(item, id)).before();
  let found = null as Journal | null;
  await editDoc(id, (doc) => {
    const now = new Date();
    const journal = parseJournal(doc, now);
    const olderBuildLanded = legacy != null && copiesOf(journal.entries, item.payload) > legacy;
    if (olderBuildLanded || doc.paras.some((p) => p.text.trim() === ref)) {
      found = journal;
      return [];
    }
    return debriefRequests(doc, item.payload, now, ref);
  });
  await mutateRemote<Journal>(journalKey(id), (journal) => found ?? absorb(journal, item.payload));
};
