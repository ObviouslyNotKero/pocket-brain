import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { tally } from '../../lib/tally';
import { Capture, copiesOf, planCapture } from './logic';

export const sendCapture: Send = async (item: OutboxItem<Capture>, settings) => {
  const id = settings.links.hub;
  if (!id) throw new Error('add your Tasks doc link in Settings');
  const seen = await tally(item, id);
  await editDoc(id, async (doc) => {
    const copies = copiesOf(doc, item.payload);
    if (seen.landed(copies)) return [];
    await seen.keep(copies);
    return planCapture(doc, item.payload);
  });
};
