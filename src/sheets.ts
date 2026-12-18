import { stamp } from './dates';
import { normal } from './lib/table';
import { addTabs, append, asDate, asNum, batchGet, tabTitles, update } from './lib/values';
import { betterPr, byDate, e1rm, emptyBrain } from './logic';
import { mergeRoutines, routineHeader, rowsToRoutines } from './routineSheet';
import { store } from './storage';
import { Brain, FinishedWorkout, HistSet, Point, Pr, Routine, SetType } from './types';

const types: SetType[] = ['normal', 'warmup', 'failure', 'dropset'];
const asType = (v: unknown): SetType => types.find((t) => t === normal(v).replace(/_/g, '')) ?? 'normal';

const headers: Record<string, string[]> = {
  sessions: ['date', 'start', 'end', 'mins', 'title', 'exercises', 'sets', 'volume_kg', 'source', 'workout_id', 'notes', 'synced_at', 'tz'],
  sets: ['date', 'workout_id', 'exercise', 'set_no', 'set_type', 'weight_kg', 'reps', 'distance_m', 'duration_s', 'rpe', 'e1rm_kg', 'source'],
  prs: ['exercise', 'best_weight_kg', 'reps_at_best', 'best_e1rm_kg', 'e1rm_set', 'date', 'workout_id', 'updated_at'],
  routines: routineHeader,
};

const layout = (tab: string, head: unknown[] = []): number[] => {
  const have = head.map(normal);
  return headers[tab].map((name, i) => {
    const at = have.indexOf(name);
    return at >= 0 ? at : headers[tab].includes(have[i]) ? -1 : i;
  });
};

const pick = (row: unknown[], at: number[]) => at.map((i) => (i < 0 ? undefined : row[i]));

const spread = (cells: unknown[], at: number[], rest: unknown[] = []): unknown[] => {
  const out: unknown[] = Array.from({ length: Math.max(rest.length, ...at.map((i) => i + 1)) }, (_, i) => rest[i] ?? null);
  at.forEach((i, k) => {
    if (i >= 0) out[i] = cells[k];
  });
  return out;
};

const letters = (i: number): string => (i < 26 ? '' : letters(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

const need = (tab: string, at: number[], names: string[]) => {
  const lost = names.find((n) => at[headers[tab].indexOf(n)] < 0);
  if (lost) throw new Error(`the ${tab} tab has no ${lost} column, so add it to your sheet`);
};

const checked = new Set<string>();

export async function ensureTabs(sheetId: string) {
  if (checked.has(sheetId)) return;
  const have = new Set(await tabTitles(sheetId));
  const tabs = Object.keys(headers);
  const missing = tabs.filter((t) => !have.has(t));
  if (missing.length > 0) await addTabs(sheetId, missing);
  const tops = await batchGet(
    sheetId,
    tabs.map((t) => `${t}!1:1`),
  );
  await update(
    sheetId,
    tabs.filter((_, i) => !tops[i]?.[0]?.some((c) => c !== '' && c != null)).map((t) => ({ range: `${t}!A1`, values: [headers[t]] })),
  );
  checked.add(sheetId);
}

const toPr = (row: unknown[]): Pr => ({
  exercise: String(row[0] ?? '').trim(),
  weight: asNum(row[1]) ?? 0,
  reps: asNum(row[2]) ?? 0,
  e1rm: asNum(row[3]) ?? 0,
  e1rmSet: String(row[4] ?? ''),
  date: asDate(row[5]),
  workoutId: String(row[6] ?? ''),
});

export async function pull(sheetId: string): Promise<Brain> {
  const tabs = ['sets', 'prs', 'sessions'];
  const read = await batchGet(
    sheetId,
    tabs.map((t) => `${t}!A1:ZZ`),
  );
  const [sets, prs, sessions] = read.map((rows, i) => {
    const at = layout(tabs[i], rows[0]);
    return rows.slice(1).map((r) => pick(r, at));
  });
  const brain = emptyBrain();
  const best: Record<string, Map<string, Point>> = {};
  for (const row of sets) {
    const day = asDate(row[0]);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '';
    const key = `${day}|${row[1] ?? ''}`;
    const name = String(row[2] ?? '').trim();
    if (!day || !name) continue;
    const s: HistSet = {
      type: asType(row[4]),
      weight: asNum(row[5]),
      reps: asNum(row[6]),
      meters: asNum(row[7]),
      seconds: asNum(row[8]),
    };
    const cur = brain.last[name];
    if (cur && cur.key === key) cur.sets.push(s);
    else if (!cur || date >= cur.date) brain.last[name] = { date, key, sets: [s] };
    if (s.type !== 'warmup' && date) {
      const est = asNum(row[10]) ?? e1rm(s.weight, s.reps);
      if (est) {
        const m = (best[name] ??= new Map());
        const p = m.get(key);
        if (!p || est > p.value) m.set(key, { date, value: est });
      }
    }
  }
  for (const [name, m] of Object.entries(best)) brain.series[name] = [...m.values()].sort(byDate).slice(-24);
  for (const row of prs) {
    const p = toPr(row);
    if (p.exercise) brain.prs[p.exercise] = p;
  }
  brain.sessionDates = Array.from(new Set(sessions.map((r) => asDate(r[0])).filter(Boolean)));
  brain.pulledAt = Date.now();
  return brain;
}

const blank = (v: number | null | undefined) => (v == null ? '' : v);

export async function push(sheetId: string, f: FinishedWorkout) {
  await ensureTabs(sheetId);
  const [sessionTop, setTop] = await batchGet(sheetId, ['sessions!1:1', 'sets!1:1']);
  const sessionAt = layout('sessions', sessionTop[0]);
  const setAt = layout('sets', setTop[0]);
  const setRows = f.sets.map((s) => [
    f.date,
    f.id,
    s.exercise,
    s.setNo,
    s.type,
    blank(s.weight),
    blank(s.reps),
    blank(s.meters),
    blank(s.seconds),
    '',
    blank(s.e1rm),
    'app',
  ]);
  need('sessions', sessionAt, ['date', 'workout_id']);
  need('sets', setAt, ['date', 'workout_id', 'exercise', ...headers.sets.slice(5, 9).filter((_, i) => setRows.some((r) => r[i + 5] !== ''))]);
  const idColumn = (tab: string, at: number[]) => {
    const c = letters(at[headers[tab].indexOf('workout_id')]);
    return `${tab}!${c}1:${c}`;
  };
  const [sessionIds, setIds] = await batchGet(sheetId, [idColumn('sessions', sessionAt), idColumn('sets', setAt)]);
  const has = (ids: unknown[][]) => ids.some((r) => String(r[0] ?? '') === f.id);
  const now = stamp(new Date());
  if (!has(sessionIds)) {
    const session = [f.date, f.start, f.end, f.mins || '', f.title, f.exercises, f.workSets, f.volume, 'app', f.id, f.notes, now, f.tz];
    await append(sheetId, 'sessions!A1', [spread(session, sessionAt)]);
  }
  if (!has(setIds)) {
    await append(
      sheetId,
      'sets!A1',
      setRows.map((r) => spread(r, setAt)),
    );
  }
  if (f.prRecords.length === 0) return;
  const [rows] = await batchGet(sheetId, ['prs!A1:ZZ']);
  const prAt = layout('prs', rows[0]);
  need('prs', prAt, ['exercise', 'best_weight_kg', 'best_e1rm_kg']);
  const rowOf = new Map<string, { row: number; pr: Pr }>();
  rows.slice(1).forEach((r, i) => {
    const pr = toPr(pick(r, prAt));
    rowOf.set(pr.exercise, { row: i + 2, pr });
  });
  const updates: { range: string; values: unknown[][] }[] = [];
  const fresh: unknown[][] = [];
  for (const record of f.prRecords) {
    const cur = rowOf.get(record.exercise);
    const p = betterPr(cur?.pr, record);
    if (p === cur?.pr) continue;
    const values = spread([p.exercise, p.weight, p.reps, p.e1rm, p.e1rmSet, p.date, p.workoutId, now], prAt);
    if (cur) updates.push({ range: `prs!A${cur.row}`, values: [values] });
    else fresh.push(values);
  }
  await update(sheetId, updates);
  await append(sheetId, 'prs!A1', fresh);
}

export async function pullRoutines(sheetId: string, previous: Routine[]): Promise<Routine[] | null> {
  let rows: unknown[][];
  try {
    [rows] = await batchGet(sheetId, ['routines!A1:ZZ']);
  } catch (e) {
    if (String(e).includes('Unable to parse range')) return null;
    throw e;
  }
  const at = layout('routines', rows[0]);
  const list = rowsToRoutines(
    rows.slice(1).map((r) => pick(r, at)),
    previous,
  );
  if (list.length === 0) return null;
  await store.saveSyncedRoutines(sheetId, list);
  return list;
}

export async function pushRoutines(sheetId: string, routines: Routine[]) {
  await ensureTabs(sheetId);
  const [[top = [], ...rows]] = await batchGet(sheetId, ['routines!A1:ZZ']);
  const at = layout('routines', top);
  need('routines', at, routineHeader);
  const merged = mergeRoutines(
    rows.map((r) => pick(r, at)),
    routines,
    await store.loadSyncedRoutines(sheetId),
  );
  const width = Math.max(...at.map((i) => i + 1), ...rows.map((r) => r.length));
  const updates: { range: string; values: unknown[][] }[] = [];
  for (let i = 0; i < Math.max(merged.length, rows.length); i += 1) {
    const { from, cells } = merged[i] ?? {};
    if (from === i && !cells) continue;
    const old = from == null ? [] : rows[from];
    const row = cells ? spread(cells, at, from === i ? [] : old) : old;
    updates.push({ range: `routines!A${i + 2}`, values: [Array.from({ length: width }, (_, k) => row[k] ?? (from === i ? null : ''))] });
  }
  await update(sheetId, updates);
  await store.saveSyncedRoutines(sheetId, routines);
}
