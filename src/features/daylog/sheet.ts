import { findTab, quote, readRows } from '../../lib/table';
import { batchGet, tabTitles } from '../../lib/values';
import { Entry, latest, parseTable, preferred, required } from './logic';

export const dayLogKey = (sheetId: string) => `dayLog.${sheetId}`;

export async function loadDayLog(sheetId: string): Promise<Entry[]> {
  const at = await findTab(sheetId, required, preferred);
  if (at) return latest(parseTable(await readRows(sheetId, at)));
  const [first] = await tabTitles(sheetId);
  const [cells] = await batchGet(sheetId, [`${quote(first)}!A1:Z2`]);
  if (cells.length === 0) return [];
  throw new Error(`no tab in that sheet has the columns ${required.map((names) => names[0]).join(', ')}`);
}
