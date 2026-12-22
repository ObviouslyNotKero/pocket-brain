import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from './config';
import { seedRoutines } from './data/routines';
import { emptyBrain } from './logic';
import { Brain, FinishedWorkout, Routine, Settings, Workout } from './types';

const keys = {
  active: 'pb.active',
  finished: 'pb.finished',
  brain: 'pb.brain',
  routines: 'pb.routines',
  settings: 'pb.settings',
  routinesDirty: 'pb.routinesDirty',
  routinesSynced: 'pb.routinesSynced',
};

async function load<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    await AsyncStorage.setItem(`${key}.broken`, raw).catch(() => {});
    return fallback;
  }
}

async function read<T>(key: string, fallback: T, missed?: () => void): Promise<T> {
  try {
    return await load(key, fallback);
  } catch {
    missed?.();
    return fallback;
  }
}

const write = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value));

let unseen: FinishedWorkout[] | null = [];
let activeMissed = false;
let activeTurn = 0;
let finishing: Promise<void> = Promise.resolve();

const sentKept = 30;
const phoneKept = 60;

const inSheet = (f: FinishedWorkout) => f.synced && !f.trial;

const newest = (list: FinishedWorkout[], keep: number) =>
  new Set(
    [...list]
      .reverse()
      .sort((a, b) => b.endedAt - a.endedAt)
      .slice(0, keep),
  );

function prune(all: FinishedWorkout[]): FinishedWorkout[] {
  const sent = newest(all.filter(inSheet), sentKept);
  const phone = newest(all.filter((f) => f.trial), phoneKept);
  return all.filter((f) => (inSheet(f) ? sent.has(f) : f.trial ? phone.has(f) : true));
}

async function writeFinished(list: FinishedWorkout[]) {
  unseen ??= await load<FinishedWorkout[]>(keys.finished, []);
  const ids = new Set(list.map((f) => f.id));
  await write(keys.finished, prune([...unseen.filter((f) => !ids.has(f.id)), ...list]));
}

export const store = {
  loadActive: async (): Promise<Workout | null> => {
    const w = await read<Workout | null>(keys.active, null, () => {
      activeMissed = true;
    });
    if (!w) return null;
    const finished = await read<FinishedWorkout[]>(keys.finished, []);
    return finished.some((f) => f.id === w.id) ? null : w;
  },
  saveActive: async (w: Workout | null) => {
    activeTurn += 1;
    const turn = activeTurn;
    const missed = activeMissed;
    activeMissed = false;
    if (w) return write(keys.active, w);
    if (missed) return;
    const saved = await finishing.then(
      () => true,
      () => false,
    );
    if (saved && turn === activeTurn) await AsyncStorage.removeItem(keys.active);
  },
  loadFinished: () => {
    unseen = [];
    return read<FinishedWorkout[]>(keys.finished, [], () => {
      unseen = null;
    });
  },
  saveFinished: (list: FinishedWorkout[]) => {
    finishing = writeFinished(list);
    return finishing;
  },
  loadBrain: () => read<Brain>(keys.brain, emptyBrain()),
  saveBrain: (b: Brain) => write(keys.brain, b),
  loadRoutines: () => read<Routine[]>(keys.routines, seedRoutines),
  saveRoutines: (r: Routine[]) => write(keys.routines, r),
  loadSyncedRoutines: async (sheetId: string): Promise<Routine[]> => {
    const saved = await read<{ sheetId: string; routines: Routine[] } | null>(keys.routinesSynced, null);
    return saved?.sheetId === sheetId ? saved.routines : [];
  },
  saveSyncedRoutines: (sheetId: string, routines: Routine[]) => write(keys.routinesSynced, { sheetId, routines }),
  loadRoutinesDirty: () => read<boolean>(keys.routinesDirty, false),
  saveRoutinesDirty: (v: boolean) => write(keys.routinesDirty, v),
  loadSettings: async (): Promise<Settings> => {
    const saved = await read<Partial<Settings>>(keys.settings, {});
    return {
      writeToSheet: saved.writeToSheet ?? false,
      sheetId: saved.sheetId || config.sheetId,
      links: {
        hub: saved.links?.hub || config.links.hub,
        journal: saved.links?.journal || config.links.journal,
        briefs: saved.links?.briefs || config.links.briefs,
        dayLog: saved.links?.dayLog || config.links.dayLog,
        macros: saved.links?.macros || config.links.macros,
      },
      taskDone: saved.taskDone ?? 'strike',
      calendar: saved.calendar ?? false,
      haptics: saved.haptics ?? true,
    };
  },
  saveSettings: (s: Settings) => write(keys.settings, s),
};
