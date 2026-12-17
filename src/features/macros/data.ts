import { usePending } from '../../lib/queue';
import { useRemote } from '../../lib/remote';
import { normal, quote } from '../../lib/table';
import { batchGet, tabTitles } from '../../lib/values';
import { readyId, useSource } from '../../source';
import { brokenLog, FoodLog, logHeader, MealPayload, noAmounts, noLogTab, parseFoods, parseTargets, recentEntries } from './logic';

export const macrosKey = (sheetId: string) => `macros:${sheetId}`;

export async function loadMacros(sheetId: string): Promise<FoodLog> {
  const titles = await tabTitles(sheetId);
  const heads = await batchGet(
    sheetId,
    titles.map((t) => `${quote(t)}!1:1`),
  );
  const tabs = titles.map((tab, i) => ({ tab, header: (heads[i]?.[0] ?? []).map(normal) }));
  const pick = (name: string, has: string[], not: string[] = []) => {
    const fits = tabs.filter((t) => has.every((h) => t.header.includes(h)) && !not.some((h) => t.header.includes(h)));
    return fits.find((t) => normal(t.tab) === name) ?? fits[0];
  };
  const fit = pick('log', ['date', 'kcal', 'food']);
  const broken = brokenLog(titles, fit?.tab);
  if (broken && tabs.some((t) => normal(t.tab) === 'log' && t.header.some(Boolean))) throw noLogTab();
  const log = broken ? undefined : fit;
  const targets = pick('targets', ['key', 'value']);
  const foods = pick('foods', ['name', 'kcal'], ['date']);
  const found = [log, targets, foods].filter((t) => t !== undefined);
  const ranges = found.map((t) => `${quote(t.tab)}!A2:ZZ`);
  const rows = ranges.length > 0 ? await batchGet(sheetId, ranges) : [];
  const table = (t: (typeof tabs)[number]) => ({ ...t, rows: rows[found.indexOf(t)] ?? [] });
  return {
    header: log?.header ?? logHeader,
    log: log ? recentEntries(table(log)) : [],
    targets: targets ? parseTargets(table(targets)) : noAmounts,
    foods: foods ? parseFoods(table(foods)) : [],
  };
}

export function useMacros() {
  const source = useSource('macros');
  const id = readyId(source);
  const remote = useRemote<FoodLog>(id && macrosKey(id), () => loadMacros(id ?? ''));
  const pending = usePending<MealPayload>('meal');
  return { source, remote, pending };
}
