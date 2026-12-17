import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote } from '../../lib/remote';
import { debriefRequests } from './insert';
import { absorb, Debrief, Journal } from './logic';

export const journalKey = (id: string) => `journal:${id}`;

export const sendDebrief: Send = async (item: OutboxItem<Debrief>, settings) => {
  const id = settings.links.journal;
  if (!id) throw new Error('add your Journal link in Settings');
  await editDoc(id, (doc) => debriefRequests(doc, item.payload, new Date(), item.attempts > 0));
  await mutateRemote<Journal>(journalKey(id), (journal) => absorb(journal, item.payload));
};
