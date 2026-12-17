import AsyncStorage from '@react-native-async-storage/async-storage';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { appendRecord, ensureTab, findTab, normal, readRows } from '../../lib/table';
import { tabTitles } from '../../lib/values';
import { loadMacros, macrosKey } from './data';
import { brokenLog, copiesIn, FoodLog, logColumns, logHeader, MealPayload, newest, noLogTab, parseEntries, rowFor } from './logic';

const beforeKey = 'pb.meal.before';

type Before = { id: string; counts: Record<string, number> };

async function countsBefore(id: string): Promise<Record<string, number>> {
  const raw = await AsyncStorage.getItem(beforeKey);
  if (!raw) return {};
  const saved: Before = JSON.parse(raw);
  return saved.id === id ? saved.counts : {};
}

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
  const existing = parseEntries(await readRows(sheetId, at));
  const count = copiesIn(existing, at.header, meal);
  const counts = item.attempts > 0 ? await countsBefore(item.id) : {};
  const landed = sheetId in counts && count > counts[sheetId];
  if (!landed) {
    const before: Before = { id: item.id, counts: { ...counts, [sheetId]: count } };
    await AsyncStorage.setItem(beforeKey, JSON.stringify(before));
    await appendRecord(sheetId, at, rowFor(at.header, meal));
  }

  let cached = false;
  await mutateRemote<FoodLog>(macrosKey(sheetId), (d) => {
    cached = true;
    return { ...d, log: newest(landed ? existing : [...existing, meal]) };
  });
  if (!cached) await refreshRemote(macrosKey(sheetId), () => loadMacros(sheetId));
};
