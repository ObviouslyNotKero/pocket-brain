import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote } from '../../lib/remote';
import { debriefRequests } from './insert';
import { absorb, Debrief, Journal, parseJournal, refLine } from './logic';

export const journalKey = (id: string) => `journal:${id}`;

export const sendDebrief: Send = async (item: OutboxItem<Debrief>, settings) => {
  const id = settings.links.journal;
  if (!id) throw new Error('add your Journal link in Settings');
  const ref = refLine(item.id);
  let found = null as Journal | null;
  await editDoc(id, (doc) => {
    const now = new Date();
    if (doc.paras.some((p) => p.text.trim() === ref)) {
      found = parseJournal(doc, now);
      return [];
    }
    return debriefRequests(doc, item.payload, now, ref);
  });
  await mutateRemote<Journal>(journalKey(id), (journal) => found ?? absorb(journal, item.payload));
};
