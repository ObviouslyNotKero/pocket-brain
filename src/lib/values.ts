import { googleApi, post } from './api';

const base = 'https://sheets.googleapis.com/v4/spreadsheets';
const enc = encodeURIComponent;

export type Cell = string | number | null;

export async function batchGet(sheetId: string, ranges: string[]): Promise<any[][][]> {
  const q = ranges.map((r) => `ranges=${enc(r)}`).join('&');
  const r = await googleApi(`${base}/${sheetId}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE`);
  return (r.valueRanges ?? []).map((v: any) => v.values ?? []);
}

export async function append(sheetId: string, range: string, rows: unknown[][]) {
  if (rows.length === 0) return;
  await post(`${base}/${sheetId}/values/${enc(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, { values: rows });
}

export async function update(sheetId: string, data: { range: string; values: unknown[][] }[]) {
  if (data.length === 0) return;
  await post(`${base}/${sheetId}/values:batchUpdate`, { valueInputOption: 'RAW', data });
}

export const clear = (sheetId: string, range: string) => post(`${base}/${sheetId}/values/${enc(range)}:clear`, {});

export async function tabTitles(sheetId: string): Promise<string[]> {
  const r = await googleApi(`${base}/${sheetId}?fields=${enc('sheets.properties(title,sheetType)')}`);
  return (r.sheets ?? []).filter((x: any) => x.properties?.sheetType !== 'OBJECT').map((x: any) => String(x.properties?.title ?? ''));
}

export const addTabs = (sheetId: string, titles: string[]) =>
  post(`${base}/${sheetId}:batchUpdate`, { requests: titles.map((title) => ({ addSheet: { properties: { title } } })) });

const pad = (n: number) => String(n).padStart(2, '0');

export const asDate = (v: unknown): string => {
  if (typeof v === 'number') {
    const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 86400000);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  }
  return String(v ?? '').trim().slice(0, 10);
};

export const asTime = (v: unknown): string => {
  if (typeof v === 'number') {
    const mins = Math.round((v % 1) * 1440) % 1440;
    return `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;
  }
  const m = String(v ?? '').match(/(\d{1,2}):(\d{2})/);
  return m ? `${pad(Number(m[1]))}:${m[2]}` : '';
};

export const asNum = (v: unknown): number | null => {
  if (v === '' || v == null) return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/,/g, ''));
  return Number.isFinite(n) ? n : null;
};
