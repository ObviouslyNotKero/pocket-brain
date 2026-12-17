import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { tally } from '../../lib/tally';
import { Capture, copiesOf, planCapture } from './logic';

export const sendCapture: Send = async (item: OutboxItem<Capture>, settings) => {
  const id = settings.links.hub;
  if (!id) throw new Error('link a doc in Settings');
  const seen = await tally(item, id);
  await editDoc(id, async (doc) => {
    const copies = copiesOf(doc, item.payload);
    const before = seen.before();
    if (before != null && copies > before) return [];
    await seen.keep(copies);
    return planCapture(doc, item.payload);
  });
};
