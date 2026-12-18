import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote } from '../../lib/remote';
import { tally } from '../../lib/tally';
import { debriefRequests } from './insert';
import { absorb, copiesOf, Debrief, hasDebrief, Journal, parseJournal } from './logic';

export const journalKey = (id: string) => `journal:${id}`;

export const sendDebrief: Send = async (item: OutboxItem<Debrief>, settings) => {
  const id = settings.links.journal;
  if (!id) throw new Error('add your Journal link in Settings');
  const seen = await tally(item, id);
  let found = null as Journal | null;
  await editDoc(id, async (doc) => {
    const now = new Date();
    const journal = parseJournal(doc, now);
    const copies = copiesOf(journal.entries, item.payload);
    const landed = seen.before() == null ? item.attempts > 0 && hasDebrief(journal.entries, item.payload) : seen.landed(copies);
    if (landed) {
      found = journal;
      return [];
    }
    await seen.keep(copies);
    return debriefRequests(doc, item.payload, now);
  });
  await mutateRemote<Journal>(journalKey(id), (journal) => found ?? absorb(journal, item.payload));
};
