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
};

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

const write = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value));

export const store = {
  loadActive: () => read<Workout | null>(keys.active, null),
  saveActive: (w: Workout | null) => (w ? write(keys.active, w) : AsyncStorage.removeItem(keys.active)),
  loadFinished: () => read<FinishedWorkout[]>(keys.finished, []),
  saveFinished: (list: FinishedWorkout[]) => write(keys.finished, list.slice(-200)),
  loadBrain: () => read<Brain>(keys.brain, emptyBrain()),
  saveBrain: (b: Brain) => write(keys.brain, b),
  loadRoutines: () => read<Routine[]>(keys.routines, seedRoutines),
  saveRoutines: (r: Routine[]) => write(keys.routines, r),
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
        dayLog: saved.links?.dayLog || config.links.dayLog,
        macros: saved.links?.macros || config.links.macros,
      },
      taskDone: saved.taskDone ?? 'strike',
      calendar: saved.calendar ?? false,
    };
  },
  saveSettings: (s: Settings) => write(keys.settings, s),
};
