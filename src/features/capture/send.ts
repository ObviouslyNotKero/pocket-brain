import { editDoc } from '../../lib/docs';
import { OutboxItem, Send } from '../../lib/outbox';
import { Capture, planCapture } from './logic';

export const sendCapture: Send = async ({ payload, attempts }: OutboxItem<Capture>, settings) => {
  const id = settings.links.hub;
  if (!id) throw new Error('link a doc in Settings');
  await editDoc(id, (doc) => planCapture(doc, payload, attempts > 0));
};
