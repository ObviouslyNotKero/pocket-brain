import { append, batchGet, Cell, tabTitles, update } from './values';

export type Table = { tab: string; header: string[]; rows: unknown[][] };

export const normal = (h: unknown) =>
  String(h ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

export const quote = (tab: string) => `'${tab.replace(/'/g, "''")}'`;

export const col = (t: Table, ...names: string[]): number => {
  for (const n of names) {
    const i = t.header.indexOf(n);
    if (i >= 0) return i;
  }
  return -1;
};

export const cellOf = (t: Table, row: unknown[], ...names: string[]): unknown => {
  const i = col(t, ...names);
  return i < 0 ? undefined : row[i];
};

export async function findTab(sheetId: string, required: string[][], preferred: string[] = []): Promise<{ tab: string; header: string[] } | null> {
  const titles = await tabTitles(sheetId);
  const order = [...titles].sort((a, b) => Number(preferred.includes(normal(b))) - Number(preferred.includes(normal(a))));
  const heads = await batchGet(
    sheetId,
    order.map((t) => `${quote(t)}!1:1`),
  );
  for (let i = 0; i < order.length; i += 1) {
    const header = (heads[i]?.[0] ?? []).map(normal);
    if (required.every((names) => names.some((n) => header.includes(n)))) return { tab: order[i], header };
  }
  return null;
}

export async function ensureTab(sheetId: string, required: string[][], preferred: string[], fallback: string[]): Promise<{ tab: string; header: string[] }> {
  const found = await findTab(sheetId, required, preferred);
  if (found) return found;
  const [first] = await tabTitles(sheetId);
  const [existing] = await batchGet(sheetId, [`${quote(first)}!A1:Z2`]);
  if (existing.some((r) => r.some((c) => c !== '' && c != null))) {
    throw new Error(`no tab in that sheet has the columns ${required.map((r) => r[0]).join(', ')}`);
  }
  await update(sheetId, [{ range: `${quote(first)}!A1`, values: [fallback] }]);
  return { tab: first, header: fallback };
}

export async function readRows(sheetId: string, at: { tab: string; header: string[] }): Promise<Table> {
  const [rows] = await batchGet(sheetId, [`${quote(at.tab)}!A2:ZZ`]);
  return { ...at, rows };
}

export const toRow = (header: string[], record: Record<string, Cell>, aliases: Record<string, string> = {}): Cell[] =>
  header.map((h) => record[h] ?? record[aliases[h]] ?? '');

export const appendRecord = (sheetId: string, at: { tab: string; header: string[] }, row: Cell[]) => append(sheetId, `${quote(at.tab)}!A1`, [row]);
