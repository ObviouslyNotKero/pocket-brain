import { OutboxItem, Send } from '../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../lib/remote';
import { appendRecord, ensureTab, readRows } from '../../lib/table';
import { tally } from '../../lib/tally';
import { DayLogPayload, defaultHeader, Entry, latest, parseTable, preferred, required, rowFor, sameEntry } from './logic';
import { dayLogKey, loadDayLog } from './sheet';

export const sendDayLog: Send = async (item: OutboxItem<DayLogPayload>, settings) => {
  const sheetId = settings.links.dayLog;
  if (!sheetId) throw new Error('add your day log link in Settings');
  const at = await ensureTab(sheetId, required, preferred, defaultHeader);
  const row = rowFor(at.header, item.payload);
  const [entry] = parseTable({ ...at, rows: [row] });
  const existing = parseTable(await readRows(sheetId, at));
  const count = existing.filter((e) => sameEntry(e, entry)).length;
  const seen = await tally(item, sheetId);
  const landed = seen.landed(count);
  if (!landed) {
    await seen.keep(count);
    await appendRecord(sheetId, at, row);
  }

  let cached = false;
  await mutateRemote<Entry[]>(dayLogKey(sheetId), () => {
    cached = true;
    return latest(landed ? existing : [...existing, entry]);
  });
  if (!cached) await refreshRemote(dayLogKey(sheetId), () => loadDayLog(sheetId));
};
