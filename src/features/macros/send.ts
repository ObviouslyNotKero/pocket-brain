import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote } from '../../lib/remote';
import { appendRecord, ensureTab, readRows } from '../../lib/table';
import { macrosKey } from './data';
import { addOnce, alreadyIn, FoodLog, logHeader, MealPayload, rowFor } from './logic';

export const sendMeal: Send = async (item: OutboxItem<MealPayload>, settings) => {
  const sheetId = settings.links.macros;
  if (!sheetId) throw new Error('add your food sheet link in Settings');
  const meal = item.payload;
  const at = await ensureTab(sheetId, [['date'], ['kcal'], ['food']], ['log'], logHeader);
  const landed = item.attempts > 0 && alreadyIn(await readRows(sheetId, at), meal);
  if (!landed) await appendRecord(sheetId, at, rowFor(at.header, meal));
  await mutateRemote<FoodLog>(macrosKey(sheetId), (d) => ({ ...d, log: addOnce(d.log, meal) }));
};
