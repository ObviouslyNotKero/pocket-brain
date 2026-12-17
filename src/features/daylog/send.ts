import AsyncStorage from '@react-native-async-storage/async-storage';
import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { appendRecord, ensureTab, readRows } from '../../lib/table';
import { DayLogPayload, defaultHeader, Entry, latest, parseTable, preferred, required, rowFor, sameEntry } from './logic';
import { dayLogKey, loadDayLog } from './sheet';

const beforeKey = 'pb.dayLog.before';

type Before = { id: string; counts: Record<string, number> };

async function countsBefore(id: string): Promise<Record<string, number>> {
  const raw = await AsyncStorage.getItem(beforeKey);
  if (!raw) return {};
  const saved: Before = JSON.parse(raw);
  return saved.id === id ? saved.counts : {};
}

export const sendDayLog: Send = async (item: OutboxItem<DayLogPayload>, settings) => {
  const sheetId = settings.links.dayLog;
  if (!sheetId) throw new Error('add your day log link in Settings');
  const at = await ensureTab(sheetId, required, preferred, defaultHeader);
  const row = rowFor(at.header, item.payload);
  const [entry] = parseTable({ ...at, rows: [row] });
  const existing = parseTable(await readRows(sheetId, at));
  const count = existing.filter((e) => sameEntry(e, entry)).length;
  const counts = item.attempts > 0 ? await countsBefore(item.id) : {};
  const landed = sheetId in counts && count > counts[sheetId];
  if (!landed) {
    const before: Before = { id: item.id, counts: { ...counts, [sheetId]: count } };
    await AsyncStorage.setItem(beforeKey, JSON.stringify(before));
    await appendRecord(sheetId, at, row);
  }

  let cached = false;
  await mutateRemote<Entry[]>(dayLogKey(sheetId), () => {
    cached = true;
    return latest(landed ? existing : [...existing, entry]);
  });
  if (!cached) await refreshRemote(dayLogKey(sheetId), () => loadDayLog(sheetId));
};
