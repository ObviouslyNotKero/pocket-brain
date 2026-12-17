import { fmtKg } from './logic';
import { Kind, PlanExercise, PlanSet, Routine, SetType } from './types';

export const routineHeader = ['routine', 'exercise', 'kind', 'sets', 'rep_min', 'rep_max', 'rest_s', 'superset', 'step_kg', 'note'];

const prefix: Record<SetType, string> = { normal: '', warmup: 'W', failure: 'F', dropset: 'D' };
const fromPrefix: Record<string, SetType> = { W: 'warmup', F: 'failure', D: 'dropset' };

export const formatSet = (s: PlanSet, kind: Kind): string => {
  const p = prefix[s.type];
  if (kind === 'time') return `${p}${s.seconds ?? ''}s`;
  if (kind === 'carry') return `${p}${fmtKg(s.weight)}x${s.meters ?? ''}m`;
  if (s.weight == null && s.reps == null) return `${p}-`;
  if (s.reps == null) return `${p}${fmtKg(s.weight)}`;
  return `${p}${fmtKg(s.weight)}x${s.reps ?? ''}`;
};

const toNum = (s: string | undefined): number | undefined => {
  if (s == null || s.trim() === '') return undefined;
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

export const parseSet = (token: string, kind: Kind): PlanSet => {
  let t = token.trim().toUpperCase();
  let type: SetType = 'normal';
  if (fromPrefix[t[0]]) {
    type = fromPrefix[t[0]];
    t = t.slice(1).trim();
  }
  if (t === '-' || t === '') return { type };
  if (kind === 'time') return { type, seconds: toNum(t.replace(/S$/, '')) };
  const [a, b] = t.split('X');
  if (kind === 'carry') return { type, weight: toNum(a), meters: toNum((b ?? '').replace(/M$/, '')) };
  return { type, weight: toNum(a), reps: toNum(b) };
};

const kinds: Kind[] = ['weight', 'time', 'carry'];
const cell = (v: unknown) => String(v ?? '').trim();
const optNum = (v: unknown) => toNum(cell(v));

const named = (routines: Routine[]): Routine[] => {
  const taken = new Set(routines.map((r) => r.title.trim()));
  const used = new Set<string>();
  return routines.map((r) => {
    const base = r.title.trim() || 'Workout';
    let title = base;
    for (let n = 2; used.has(title) || (title !== r.title.trim() && taken.has(title)); n += 1) title = `${base} ${n}`;
    used.add(title);
    return { ...r, title };
  });
};

export const routinesToRows = (routines: Routine[]): (string | number)[][] =>
  named(routines).flatMap((r) =>
    r.exercises.map((e) => [
      r.title,
      e.name,
      e.kind,
      e.sets.map((s) => formatSet(s, e.kind)).join(', '),
      e.repMin ?? '',
      e.repMax ?? '',
      e.rest,
      e.superset ?? '',
      e.step ?? '',
      e.note ?? '',
    ]),
  );

export const rowsToRoutines = (rows: unknown[][], previous: Routine[]): Routine[] => {
  const order: string[] = [];
  const byTitle = new Map<string, PlanExercise[]>();
  for (const row of rows) {
    const title = cell(row[0]);
    const name = cell(row[1]);
    if (!title || !name) continue;
    const kindRaw = cell(row[2]).toLowerCase() as Kind;
    const kind: Kind = kinds.includes(kindRaw) ? kindRaw : 'weight';
    const sets = cell(row[3])
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => parseSet(x, kind));
    const ex: PlanExercise = {
      name,
      kind,
      sets: sets.length > 0 ? sets : [{ type: 'normal' }],
      repMin: optNum(row[4]),
      repMax: optNum(row[5]),
      rest: optNum(row[6]) ?? 90,
      superset: optNum(row[7]),
      step: optNum(row[8]),
      note: cell(row[9]) || undefined,
    };
    if (!byTitle.has(title)) {
      byTitle.set(title, []);
      order.push(title);
    }
    byTitle.get(title)!.push(ex);
  }
  return order.map((title) => ({
    id: previous.find((p) => p.title.trim() === title)?.id ?? `sheet-${title}`,
    title,
    exercises: byTitle.get(title)!,
  }));
};

type Placed = { from?: number; cells?: (string | number)[] };

export const mergeRoutines = (rows: unknown[][], routines: Routine[], synced: Routine[]): Placed[] => {
  const local = named(routines);
  const base = named(synced);
  const text = (list: Routine[]) => JSON.stringify(routinesToRows(list));
  const unchanged = (r: Routine) => base.some((b) => b.id === r.id && text([b]) === text([r]));
  const titles = rows.map((row) => (cell(row[1]) ? cell(row[0]) : ''));
  const owners = titles.map((title) =>
    title ? (local.find((r) => r.title === title) ?? local.find((r) => base.some((b) => b.id === r.id && b.title === title))) : undefined,
  );
  const place = (r: Routine): Placed[] => {
    const free = rows.map((_, i) => i).filter((i) => owners[i] === r);
    return routinesToRows([r]).map((cells) => {
      const at = free.findIndex((i) => cell(rows[i][1]) === cells[1]);
      if (at < 0) return { cells };
      const [from] = free.splice(at, 1);
      return text(rowsToRoutines([rows[from]], [])) === JSON.stringify([cells]) ? { from } : { from, cells };
    });
  };
  const out: Placed[] = [];
  const placed = new Set<Routine>();
  rows.forEach((_, from) => {
    const r = owners[from];
    if (!r || unchanged(r)) out.push({ from });
    else if (!placed.has(r)) {
      placed.add(r);
      out.push(...place(r));
    }
  });
  const started = titles.some(Boolean);
  for (const r of local) if (!placed.has(r) && !(started && unchanged(r))) out.push(...place(r));
  return out;
};
