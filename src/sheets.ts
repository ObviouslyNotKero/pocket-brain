import { stamp } from './dates';
import { addTabs, append, asDate, asNum, batchGet, clear, tabTitles, update } from './lib/values';
import { e1rm, emptyBrain } from './logic';
import { routineHeader, routinesToRows, rowsToRoutines } from './routineSheet';
import { Brain, FinishedWorkout, HistSet, Point, Routine, SetType } from './types';

const types: SetType[] = ['normal', 'warmup', 'failure', 'dropset'];
const asType = (v: unknown): SetType => (types.includes(v as SetType) ? (v as SetType) : 'normal');

const headers: Record<string, string[]> = {
  sessions: ['date', 'start', 'end', 'mins', 'title', 'exercises', 'sets', 'volume_kg', 'source', 'workout_id', 'notes', 'synced_at', 'tz'],
  sets: ['date', 'workout_id', 'exercise', 'set_no', 'set_type', 'weight_kg', 'reps', 'distance_m', 'duration_s', 'rpe', 'e1rm_kg', 'source'],
  prs: ['exercise', 'best_weight_kg', 'reps_at_best', 'best_e1rm_kg', 'e1rm_set', 'date', 'workout_id', 'updated_at'],
  routines: routineHeader,
};

const checked = new Set<string>();

export async function ensureTabs(sheetId: string) {
  if (checked.has(sheetId)) return;
  const have = new Set(await tabTitles(sheetId));
  const missing = Object.keys(headers).filter((t) => !have.has(t));
  if (missing.length > 0) {
    await addTabs(sheetId, missing);
    await update(
      sheetId,
      missing.map((t) => ({ range: `${t}!A1`, values: [headers[t]] })),
    );
  }
  checked.add(sheetId);
}

export async function pull(sheetId: string): Promise<Brain> {
  const [sets, prs, sessions] = await batchGet(sheetId, ['sets!A2:L', 'prs!A2:H', 'sessions!A2:A']);
  const brain = emptyBrain();
  const best: Record<string, Map<string, Point>> = {};
  for (const row of sets) {
    const date = asDate(row[0]);
    const key = `${date}|${row[1] ?? ''}`;
    const name = String(row[2] ?? '').trim();
    if (!date || !name) continue;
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
    if (s.type !== 'warmup') {
      const est = asNum(row[10]) ?? e1rm(s.weight, s.reps);
      if (est) {
        const m = (best[name] ??= new Map());
        const p = m.get(key);
        if (!p || est > p.value) m.set(key, { date, value: est });
      }
    }
  }
  for (const [name, m] of Object.entries(best)) {
    brain.series[name] = [...m.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)).slice(-24);
  }
  for (const row of prs) {
    const name = String(row[0] ?? '').trim();
    if (!name) continue;
    brain.prs[name] = {
      exercise: name,
      weight: asNum(row[1]) ?? 0,
      reps: asNum(row[2]) ?? 0,
      e1rm: asNum(row[3]) ?? 0,
      e1rmSet: String(row[4] ?? ''),
      date: asDate(row[5]),
      workoutId: String(row[6] ?? ''),
    };
  }
  brain.sessionDates = Array.from(new Set(sessions.map((r) => asDate(r[0])).filter(Boolean)));
  brain.pulledAt = Date.now();
  return brain;
}

const blank = (v: number | null | undefined) => (v == null ? '' : v);

export async function push(sheetId: string, f: FinishedWorkout) {
  const [sessionIds, setIds] = await batchGet(sheetId, ['sessions!J2:J', 'sets!B2:B']);
  const has = (ids: unknown[][]) => ids.some((r) => String(r[0] ?? '') === f.id);
  const now = stamp(new Date());
  if (!has(sessionIds)) {
    await append(sheetId, 'sessions!A1', [
      [f.date, f.start, f.end, f.mins || '', f.title, f.exercises, f.workSets, f.volume, 'app', f.id, f.notes, now, f.tz],
    ]);
  }
  if (!has(setIds)) {
    await append(
      sheetId,
      'sets!A1',
      f.sets.map((s) => [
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
      ]),
    );
  }
  if (f.prRecords.length === 0) return;
  const [rows] = await batchGet(sheetId, ['prs!A2:D']);
  const rowOf = new Map<string, { row: number; weight: number; e1rm: number }>();
  rows.forEach((r, i) => rowOf.set(String(r[0] ?? '').trim(), { row: i + 2, weight: asNum(r[1]) ?? 0, e1rm: asNum(r[3]) ?? 0 }));
  const updates: { range: string; values: unknown[][] }[] = [];
  const fresh: unknown[][] = [];
  for (const p of f.prRecords) {
    const cur = rowOf.get(p.exercise);
    if (cur && p.weight <= cur.weight && p.e1rm <= cur.e1rm) continue;
    const values = [p.exercise, p.weight, p.reps, p.e1rm, p.e1rmSet, p.date, p.workoutId, now];
    if (cur) updates.push({ range: `prs!A${cur.row}:H${cur.row}`, values: [values] });
    else fresh.push(values);
  }
  await update(sheetId, updates);
  await append(sheetId, 'prs!A1', fresh);
}

export async function pullRoutines(sheetId: string, previous: Routine[]): Promise<Routine[] | null> {
  let rows: unknown[][];
  try {
    [rows] = await batchGet(sheetId, ['routines!A2:J']);
  } catch (e) {
    if (String(e).includes('Unable to parse range')) return null;
    throw e;
  }
  const list = rowsToRoutines(rows, previous);
  return list.length > 0 ? list : null;
}

export async function pushRoutines(sheetId: string, routines: Routine[]) {
  await clear(sheetId, 'routines!A2:J');
  await update(sheetId, [
    { range: 'routines!A1:J1', values: [routineHeader] },
    { range: `routines!A2:J${routinesToRows(routines).length + 1}`, values: routinesToRows(routines) },
  ]);
}
