import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { appendRecord, ensureTab, readRows } from '../../lib/table';
import { DayLogPayload, defaultHeader, Entry, parseTable, preferred, required, rowFor, sameEntry } from './logic';
import { dayLogKey, loadDayLog } from './sheet';

export const sendDayLog: Send = async (item: OutboxItem<DayLogPayload>, settings) => {
  const sheetId = settings.links.dayLog;
  if (!sheetId) throw new Error('add your day log link in Settings');
  const at = await ensureTab(sheetId, required, preferred, defaultHeader);
  const row = rowFor(at.header, item.payload);
  const [entry] = parseTable({ ...at, rows: [row] });
  const holds = (entries: Entry[]) => entries.some((e) => sameEntry(e, entry));
  const landed = item.attempts > 0 && holds(parseTable(await readRows(sheetId, at)));
  if (!landed) await appendRecord(sheetId, at, row);

  let cached = false;
  await mutateRemote<Entry[]>(dayLogKey(sheetId), (entries) => {
    cached = true;
    return landed && holds(entries) ? entries : [...entries, entry];
  });
  if (!cached) await refreshRemote(dayLogKey(sheetId), () => loadDayLog(sheetId));
};
