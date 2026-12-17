import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { appendRecord, ensureTab, readRows } from '../../lib/table';
import { DayLogPayload, defaultHeader, Entry, hasLanded, parseTable, preferred, required, rowFor } from './logic';
import { dayLogKey, loadDayLog } from './sheet';

export const sendDayLog: Send = async (item: OutboxItem<DayLogPayload>, settings) => {
  const sheetId = settings.links.dayLog;
  if (!sheetId) throw new Error('add your day log link in Settings');
  const at = await ensureTab(sheetId, required, preferred, defaultHeader);
  const row = rowFor(at.header, item.payload);
  const [entry] = parseTable({ ...at, rows: [row] });
  const landed = item.attempts > 0 && hasLanded(parseTable(await readRows(sheetId, at)), entry, item.payload.twins);
  if (!landed) await appendRecord(sheetId, at, row);

  let cached = false;
  await mutateRemote<Entry[]>(dayLogKey(sheetId), (entries) => {
    cached = true;
    return landed && hasLanded(entries, entry, item.payload.twins) ? entries : [...entries, entry];
  });
  if (!cached) await refreshRemote(dayLogKey(sheetId), () => loadDayLog(sheetId));
};
