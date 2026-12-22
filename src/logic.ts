import { randomUUID } from 'expo-crypto';
import { addDays, dayLabel, fromYmd, hm, pad, tz, ymd } from './dates';
import {
  Brain,
  DoneSet,
  FinishedWorkout,
  HistSet,
  LiveExercise,
  LiveSet,
  PlanExercise,
  Point,
  Pr,
  Routine,
  SetType,
  Workout,
} from './types';

export const id = () => randomUUID();

export const num = (s: string): number | null => {
  const v = parseFloat(s.replace(',', '.'));
  return Number.isFinite(v) ? v : null;
};

export const e1rm = (weight: number | null, reps: number | null): number | null => {
  if (!weight || !reps || weight <= 0 || reps < 1 || reps > 12) return null;
  return Math.round((weight * (30 + reps)) / 3) / 10;
};

export const fmtKg = (n: number | null | undefined) => (n == null ? '' : String(Math.round(n * 100) / 100));

export const fmtClock = (secs: number) => {
  const s = Math.max(0, Math.round(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
};

export const setWords = (weight: number | null, reps: number | null | undefined) => `${fmtKg(weight)} kg × ${reps ?? ''}`;

export const recordWords = (set: string) => {
  const m = set.match(/^(\d+(?:\.\d+)?)x(\d+)$/);
  return m ? setWords(Number(m[1]), Number(m[2])) : set;
};

export const fmtSet = (s: HistSet, kind: LiveExercise['kind']) => {
  if (kind === 'time') return s.seconds != null ? `${s.seconds}s` : '';
  if (kind === 'carry') return `${fmtKg(s.weight)} kg × ${s.meters ?? ''} m`;
  if (s.weight) return setWords(s.weight, s.reps);
  return s.reps != null ? `${s.reps} reps` : '';
};

export const setLabel = (sets: LiveSet[], index: number) => {
  const s = sets[index];
  if (s.type === 'warmup') return 'W';
  if (s.type === 'failure') return 'F';
  if (s.type === 'dropset') return 'D';
  return String(sets.slice(0, index + 1).filter((x) => x.type !== 'warmup').length);
};

const nextType: Record<SetType, SetType> = { normal: 'warmup', warmup: 'failure', failure: 'dropset', dropset: 'normal' };
export const cycleType = (t: SetType) => nextType[t];

const blankSet = (type: SetType = 'normal'): LiveSet => ({
  id: id(),
  type,
  weight: '',
  reps: '',
  seconds: '',
  meters: '',
  done: false,
});

const hintFromHistory = (set: LiveSet, prev: HistSet | undefined): LiveSet => {
  if (!prev) return set;
  return {
    ...set,
    hintWeight: prev.weight ?? set.hintWeight,
    hintReps: prev.reps ?? set.hintReps,
    hintSeconds: prev.seconds ?? set.hintSeconds,
    hintMeters: prev.meters ?? set.hintMeters,
  };
};

export const previousFor = (brain: Brain, name: string, sets: LiveSet[], index: number): HistSet | undefined => {
  const last = brain.last[name];
  if (!last) return undefined;
  const type = sets[index].type;
  const sameBefore = sets.slice(0, index).filter((s) => (s.type === 'warmup') === (type === 'warmup')).length;
  const pool = last.sets.filter((s) => (s.type === 'warmup') === (type === 'warmup'));
  return pool[sameBefore];
};

export const liveFromPlan = (p: PlanExercise, brain: Brain): LiveExercise => {
  const sets = p.sets.map((s) => ({
    ...blankSet(s.type),
    hintWeight: s.weight,
    hintReps: s.reps ?? p.repMax,
    hintSeconds: s.seconds,
    hintMeters: s.meters,
  }));
  return {
    id: id(),
    name: p.name,
    kind: p.kind,
    repMin: p.repMin,
    repMax: p.repMax,
    rest: p.rest,
    superset: p.superset,
    step: p.step,
    note: p.note,
    sets: sets.map((s, i) => hintFromHistory(s, previousFor(brain, p.name, sets, i))),
  };
};

export const startWorkout = (routine: Routine | null, brain: Brain): Workout => ({
  id: `app-${id()}`,
  title: routine ? routine.title : 'Workout',
  routineId: routine?.id,
  startedAt: Date.now(),
  exercises: routine ? routine.exercises.map((p) => liveFromPlan(p, brain)) : [],
  notes: '',
});

export const newExercise = (name: string, kind: LiveExercise['kind'], brain: Brain, template?: PlanExercise): LiveExercise => {
  if (template) return liveFromPlan(template, brain);
  const base: PlanExercise = { name, kind, sets: [{ type: 'normal' }, { type: 'normal' }, { type: 'normal' }], rest: 90, step: 2.5 };
  const last = brain.last[name];
  if (last) base.sets = last.sets.map((s) => ({ type: s.type }));
  return liveFromPlan(base, brain);
};

export const addSet = (ex: LiveExercise, brain: Brain): LiveExercise => {
  const last = ex.sets[ex.sets.length - 1];
  const s: LiveSet = {
    ...blankSet(last && last.type !== 'warmup' ? last.type : 'normal'),
    hintWeight: last ? num(last.weight) ?? last.hintWeight : undefined,
    hintReps: last ? num(last.reps) ?? last.hintReps : ex.repMax,
    hintSeconds: last ? num(last.seconds) ?? last.hintSeconds : undefined,
    hintMeters: last ? num(last.meters) ?? last.hintMeters : undefined,
  };
  const sets = [...ex.sets, s];
  return { ...ex, sets: sets.map((x, i) => (i === sets.length - 1 ? hintFromHistory(x, previousFor(brain, ex.name, sets, i)) : x)) };
};

export const fillFromHints = (s: LiveSet): LiveSet => ({
  ...s,
  weight: s.weight || (s.hintWeight != null ? String(s.hintWeight) : ''),
  reps: s.reps || (s.hintReps != null ? String(s.hintReps) : ''),
  seconds: s.seconds || (s.hintSeconds != null ? String(s.hintSeconds) : ''),
  meters: s.meters || (s.hintMeters != null ? String(s.hintMeters) : ''),
});

export const nudge = (ex: LiveExercise, brain: Brain): string | null => {
  if (ex.kind !== 'weight' || !ex.repMax) return null;
  const last = brain.last[ex.name];
  if (!last) return null;
  const work = last.sets.filter((s) => s.type !== 'warmup' && s.weight);
  if (work.length === 0) return null;
  if (work.every((s) => (s.reps ?? 0) >= (ex.repMax as number))) {
    const top = Math.max(...work.map((s) => s.weight ?? 0));
    return `You hit ${ex.repMax} on every set last time. Try ${fmtKg(top + (ex.step ?? 2.5))} kg.`;
  }
  return null;
};

export const restAfter = (w: Workout, exIndex: number): number => {
  const ex = w.exercises[exIndex];
  if (ex.superset != null) {
    const next = w.exercises[exIndex + 1];
    if (next && next.superset === ex.superset) return 0;
  }
  return ex.rest;
};

const doneSets = (w: Workout): DoneSet[] => {
  const out: DoneSet[] = [];
  const counts = new Map<string, number>();
  for (const ex of w.exercises) {
    for (const s of ex.sets) {
      if (!s.done) continue;
      const n = (counts.get(ex.name) ?? 0) + 1;
      counts.set(ex.name, n);
      const weight = ex.kind === 'time' ? null : num(s.weight);
      const reps = ex.kind === 'weight' ? num(s.reps) : null;
      out.push({
        exercise: ex.name,
        setNo: n,
        type: s.type,
        weight,
        reps,
        meters: ex.kind === 'carry' ? num(s.meters) : null,
        seconds: ex.kind === 'time' ? num(s.seconds) : null,
        e1rm: s.type === 'warmup' ? null : e1rm(weight, reps),
      });
    }
  }
  return out;
};

export const betterPr = (old: Pr | undefined, p: Pr): Pr => {
  if (!old) return p;
  const heavier = p.weight > old.weight;
  const stronger = p.e1rm > old.e1rm;
  if (!heavier && !stronger) return old;
  return {
    ...p,
    weight: heavier ? p.weight : old.weight,
    reps: heavier ? p.reps : old.reps,
    e1rm: stronger ? p.e1rm : old.e1rm,
    e1rmSet: stronger ? p.e1rmSet : old.e1rmSet,
  };
};

export const findPrs = (sets: DoneSet[], prs: Record<string, Pr>, date: string, workoutId: string) => {
  const updated: Record<string, Pr> = {};
  const lines: string[] = [];
  for (const s of sets) {
    if (s.type === 'warmup' || !s.weight || !s.reps) continue;
    const cur = updated[s.exercise] ?? prs[s.exercise];
    const next = betterPr(cur, {
      exercise: s.exercise,
      weight: s.weight,
      reps: s.reps,
      e1rm: s.e1rm ?? 0,
      e1rmSet: `${fmtKg(s.weight)}x${s.reps}`,
      date,
      workoutId,
    });
    if (next !== cur) updated[s.exercise] = next;
  }
  for (const name of Object.keys(updated)) {
    const old = prs[name];
    const p = updated[name];
    const shown = (x: Pr) => (old && p.e1rm === old.e1rm ? setWords(x.weight, x.reps) : recordWords(x.e1rmSet));
    lines.push(old ? `${name}: ${shown(old)} to ${shown(p)}` : `${name}: first record ${recordWords(p.e1rmSet)}`);
  }
  return { updated, lines };
};

export const finishWorkout = (w: Workout, brain: Brain, trial: boolean): { done: FinishedWorkout; prs: Record<string, Pr> } => {
  const startD = new Date(w.startedAt);
  const endedAt = Date.now();
  const endD = new Date(endedAt);
  const sets = doneSets(w);
  const work = sets.filter((s) => s.type !== 'warmup');
  const volume = Math.round(work.reduce((a, s) => a + (s.weight && s.reps ? s.weight * s.reps : 0), 0));
  const date = ymd(startD);
  const { updated, lines } = findPrs(sets, brain.prs, date, w.id);
  const mins = Math.round((endedAt - w.startedAt) / 60000);
  return {
    done: {
      id: w.id,
      title: w.title,
      date,
      start: hm(startD),
      end: mins > 240 ? '' : hm(endD),
      mins: mins > 240 ? 0 : mins,
      tz: tz(),
      startedAt: w.startedAt,
      endedAt,
      exercises: new Set(sets.map((s) => s.exercise)).size,
      workSets: work.length,
      volume,
      notes: w.notes.trim(),
      sets,
      newPrs: lines,
      prRecords: Object.values(updated),
      trial,
      synced: false,
    },
    prs: updated,
  };
};

export const byDate = (a: Point, b: Point) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

export const absorbWorkout = (brain: Brain, f: FinishedWorkout, prs: Record<string, Pr>): Brain => {
  const last = { ...brain.last };
  const series = { ...brain.series };
  const records = { ...brain.prs };
  for (const [name, p] of Object.entries(prs)) records[name] = betterPr(records[name], p);
  const key = `${f.date}|${f.id}`;
  const byEx = new Map<string, DoneSet[]>();
  for (const s of f.sets) byEx.set(s.exercise, [...(byEx.get(s.exercise) ?? []), s]);
  for (const [name, sets] of byEx) {
    const landed = last[name]?.key === key;
    if (!last[name] || f.date >= last[name].date)
      last[name] = { date: f.date, key, sets: sets.map(({ type, weight, reps, meters, seconds }) => ({ type, weight, reps, meters, seconds })) };
    const best = Math.max(0, ...sets.map((s) => s.e1rm ?? 0));
    if (best > 0 && !landed) series[name] = [...(series[name] ?? []), { date: f.date, value: best }].sort(byDate).slice(-24);
  }
  return {
    ...brain,
    last,
    series,
    prs: records,
    sessionDates: brain.sessionDates.includes(f.date) ? brain.sessionDates : [...brain.sessionDates, f.date],
  };
};

export const weekDays = (dates: string[], now = new Date()) => {
  const d = new Date(now);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  const monday = ymd(d);
  const today = ymd(now);
  return Array.from(new Set(dates.filter((x) => x >= monday && x <= today))).sort();
};

export const weekGoal = 3;

export const weekWords = (done: number) => {
  const left = weekGoal - done;
  return left > 0 ? `${left} left of ${weekGoal} workouts` : `Week goal done, ${done} workouts`;
};

export const dayWords = (date: string) => {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(date) ? fromYmd(date) : null;
  return d && ymd(d) === date ? dayLabel(d) : date;
};

export const compact = (n: number) => (n >= 9950 ? `${Math.round((n / 1000) * 10) / 10}k` : String(Math.round(n)));

export const recentDays = (dates: string[], count: number, now = new Date()) => {
  const hit = new Set(dates);
  return Array.from({ length: count }, (_, i) => {
    const date = ymd(addDays(now, i - count + 1));
    return { date, hit: hit.has(date) };
  });
};

export const weekSets = (finished: FinishedWorkout[], now = new Date()) => {
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const date = ymd(addDays(monday, i));
    return { date, sets: finished.filter((f) => f.date === date).reduce((a, f) => a + f.workSets, 0) };
  });
};

export const emptyBrain =(): Brain => ({ last: {}, series: {}, prs: {}, sessionDates: [], pulledAt: null });

export const trainedDates = (brain: Brain, finished: FinishedWorkout[]): string[] => [...brain.sessionDates, ...finished.map((f) => f.date)];

export const nextRoutine = (routines: Routine[], finished: FinishedWorkout[]): Routine | null => {
  const last = [...finished].reverse().find((f) => routines.some((r) => r.title === f.title));
  const at = last ? routines.findIndex((r) => r.title === last.title) : -1;
  return routines[(at + 1) % routines.length] ?? null;
};

export const routineOf = (w: Workout): Routine => ({
  id: w.routineId ?? w.id,
  title: w.title,
  exercises: w.exercises.map((e) => ({
    name: e.name,
    kind: e.kind,
    repMin: e.repMin,
    repMax: e.repMax,
    rest: e.rest,
    superset: e.superset,
    step: e.step,
    note: e.note,
    sets: e.sets.map((s) => ({
      type: s.type,
      weight: num(s.weight) || s.hintWeight,
      reps: num(s.reps) || s.hintReps,
      seconds: num(s.seconds) || s.hintSeconds,
      meters: num(s.meters) || s.hintMeters,
    })),
  })),
});
