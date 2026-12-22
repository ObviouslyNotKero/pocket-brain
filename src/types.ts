export type SetType = 'normal' | 'warmup' | 'failure' | 'dropset';
export type Kind = 'weight' | 'time' | 'carry';

export interface PlanSet {
  type: SetType;
  weight?: number;
  reps?: number;
  seconds?: number;
  meters?: number;
}

export interface PlanExercise {
  name: string;
  kind: Kind;
  sets: PlanSet[];
  repMin?: number;
  repMax?: number;
  rest: number;
  superset?: number;
  step?: number;
  note?: string;
}

export interface Routine {
  id: string;
  title: string;
  exercises: PlanExercise[];
}

export interface LiveSet {
  id: string;
  type: SetType;
  weight: string;
  reps: string;
  seconds: string;
  meters: string;
  hintWeight?: number;
  hintReps?: number;
  hintSeconds?: number;
  hintMeters?: number;
  done: boolean;
}

export interface LiveExercise {
  id: string;
  name: string;
  kind: Kind;
  repMin?: number;
  repMax?: number;
  rest: number;
  superset?: number;
  step?: number;
  note?: string;
  sets: LiveSet[];
}

export interface Workout {
  id: string;
  title: string;
  routineId?: string;
  startedAt: number;
  exercises: LiveExercise[];
  notes: string;
}

export interface DoneSet {
  exercise: string;
  setNo: number;
  type: SetType;
  weight: number | null;
  reps: number | null;
  meters: number | null;
  seconds: number | null;
  e1rm: number | null;
}

export interface FinishedWorkout {
  id: string;
  title: string;
  date: string;
  start: string;
  end: string;
  mins: number;
  tz: string;
  startedAt: number;
  endedAt: number;
  exercises: number;
  workSets: number;
  volume: number;
  notes: string;
  sets: DoneSet[];
  newPrs: string[];
  prRecords: Pr[];
  trial: boolean;
  synced: boolean;
}

export interface HistSet {
  type: SetType;
  weight: number | null;
  reps: number | null;
  meters: number | null;
  seconds: number | null;
}

export interface LastSession {
  date: string;
  key: string;
  sets: HistSet[];
}

export interface Point {
  date: string;
  value: number;
}

export interface Pr {
  exercise: string;
  weight: number;
  reps: number;
  e1rm: number;
  e1rmSet: string;
  date: string;
  workoutId: string;
}

export interface Brain {
  last: Record<string, LastSession>;
  series: Record<string, Point[]>;
  prs: Record<string, Pr>;
  sessionDates: string[];
  pulledAt: number | null;
}

export type LinkKey = 'hub' | 'journal' | 'briefs' | 'dayLog' | 'macros';

export interface Settings {
  writeToSheet: boolean;
  sheetId: string;
  links: Record<LinkKey, string>;
  taskDone: 'strike' | 'delete';
  calendar: boolean;
  haptics: boolean;
}
