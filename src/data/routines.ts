import { PlanSet, Routine } from '../types';

const w = (weight: number | undefined, reps?: number): PlanSet => ({ type: 'normal', weight, reps });
const wu = (weight: number | undefined, reps?: number): PlanSet => ({ type: 'warmup', weight, reps });
const times = (n: number, s: PlanSet): PlanSet[] => Array.from({ length: n }, () => ({ ...s }));

export const seedRoutines: Routine[] = [
  {
    id: 'starter-full-body',
    title: 'Full body',
    exercises: [
      { name: 'Squat (Barbell)', kind: 'weight', sets: [wu(20, 8), ...times(3, w(undefined))], repMin: 5, repMax: 8, rest: 150, step: 2.5 },
      { name: 'Bench Press (Barbell)', kind: 'weight', sets: [wu(20, 8), ...times(3, w(undefined))], repMin: 5, repMax: 8, rest: 120, step: 2.5 },
      { name: 'Bent Over Row (Barbell)', kind: 'weight', sets: times(3, w(undefined)), repMin: 8, repMax: 12, rest: 90, step: 2.5 },
    ],
  },
];
