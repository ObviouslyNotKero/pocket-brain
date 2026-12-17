import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { appendRecord, ensureTab, findTab, normal, readRows } from '../../lib/table';
import { tabTitles } from '../../lib/values';
import { loadMacros, macrosKey } from './data';
import { addOnce, alreadyIn, brokenLog, FoodLog, logColumns, logHeader, MealPayload, noLogTab, rowFor } from './logic';

async function logTab(sheetId: string) {
  const found = await findTab(sheetId, logColumns, ['log']);
  if (found && normal(found.tab) === 'log') return found;
  const titles = await tabTitles(sheetId);
  if (found && !brokenLog(titles, found.tab)) return found;
  if (found || (titles.length > 1 && normal(titles[0]) !== 'log')) throw noLogTab();
  return ensureTab(sheetId, logColumns, ['log'], logHeader);
}

export const sendMeal: Send = async (item: OutboxItem<MealPayload>, settings) => {
  const sheetId = settings.links.macros;
  if (!sheetId) throw new Error('add your food sheet link in Settings');
  const meal = item.payload;
  const at = await logTab(sheetId);
  const landed = item.attempts > 0 && alreadyIn(await readRows(sheetId, at), meal);
  if (!landed) await appendRecord(sheetId, at, rowFor(at.header, meal));
  let cached = false;
  await mutateRemote<FoodLog>(macrosKey(sheetId), (d) => {
    cached = true;
    return { ...d, header: at.header, log: addOnce(d.log, meal, at.header) };
  });
  if (!cached) await refreshRemote(macrosKey(sheetId), () => loadMacros(sheetId));
};
