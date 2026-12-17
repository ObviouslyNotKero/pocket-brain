import { createContext, ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Access, noAccess } from './access';
import * as google from './google';
import { describe } from './lib/api';
import { absorbWorkout, emptyBrain, finishWorkout, startWorkout } from './logic';
import { ensureTabs, pull, pullRoutines, push, pushRoutines } from './sheets';
import { store } from './storage';
import { Brain, FinishedWorkout, Routine, Settings, Workout } from './types';
import { seedRoutines } from './data/routines';
import { config } from './config';

type Ctx = {
  ready: boolean;
  brain: Brain;
  routines: Routine[];
  settings: Settings;
  active: Workout | null;
  finished: FinishedWorkout[];
  account: google.Account;
  access: Record<Access, boolean>;
  allow: (a: Access) => Promise<boolean>;
  busy: string | null;
  message: string | null;
  setMessage: (m: string | null) => void;
  start: (r: Routine | null) => void;
  edit: (fn: (w: Workout) => Workout) => void;
  discard: () => void;
  finish: () => FinishedWorkout | null;
  saveAsRoutine: (w: Workout) => void;
  syncAll: () => Promise<void>;
  refresh: () => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  setSettings: (s: Settings) => void;
};

const C = createContext<Ctx | null>(null);

export const useApp = () => {
  const v = useContext(C);
  if (!v) throw new Error('useApp outside provider');
  return v;
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [brain, setBrain] = useState<Brain>(emptyBrain());
  const [routines, setRoutines] = useState<Routine[]>(seedRoutines);
  const [settings, setSettingsState] = useState<Settings>({
    writeToSheet: false,
    sheetId: config.sheetId,
    links: config.links,
    taskDone: 'strike',
    calendar: false,
  });
  const [active, setActive] = useState<Workout | null>(null);
  const [finished, setFinished] = useState<FinishedWorkout[]>([]);
  const [account, setAccount] = useState<google.Account>(null);
  const [access, setAccess] = useState<Record<Access, boolean>>(noAccess);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef({ brain, finished, settings, account, routines });
  const syncing = useRef(false);
  useLayoutEffect(() => {
    latest.current = { brain, finished, settings, account, routines };
  });

  useEffect(() => {
    (async () => {
      const [b, r, s, a, f] = await Promise.all([
        store.loadBrain(),
        store.loadRoutines(),
        store.loadSettings(),
        store.loadActive(),
        store.loadFinished(),
      ]);
      setBrain(b);
      setRoutines(r);
      setSettingsState(s);
      setActive(a);
      setFinished(f);
      setReady(true);
      const acc = await google.restore();
      setAccess(google.granted());
      setAccount(acc);
    })();
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => store.saveActive(active), 300);
  }, [active, ready]);

  const putFinished = (list: FinishedWorkout[]) => {
    setFinished(list);
    latest.current.finished = list;
    store.saveFinished(list);
  };

  const putBrain = (b: Brain) => {
    setBrain(b);
    store.saveBrain(b);
  };

  const start = (r: Routine | null) => setActive(startWorkout(r, latest.current.brain));

  const edit = (fn: (w: Workout) => Workout) => setActive((w) => (w ? fn(w) : w));

  const discard = () => {
    setActive(null);
    store.saveActive(null);
  };

  const syncAll = useCallback(async () => {
    const { finished: list, settings: s, account: acc } = latest.current;
    if (!s.writeToSheet || !acc || !s.sheetId) return;
    const waiting = list.filter((f) => !f.synced && !f.trial);
    if (waiting.length === 0 || syncing.current) return;
    syncing.current = true;
    setBusy('Sending to your sheet');
    try {
      for (const f of waiting) {
        await push(s.sheetId, f);
        putFinished(latest.current.finished.map((x) => (x.id === f.id ? { ...x, synced: true } : x)));
      }
      setMessage(waiting.length === 1 ? 'Sent to your sheet' : `Sent ${waiting.length} workouts to your sheet`);
    } catch (e) {
      setMessage(`Couldn't send yet: ${describe(e)}. It's saved on your phone and will try again.`);
    } finally {
      syncing.current = false;
      setBusy(null);
    }
  }, []);

  const finish = () => {
    if (!active) return null;
    const { brain: b, settings: s } = latest.current;
    const { done, prs } = finishWorkout(active, b, !s.writeToSheet);
    putBrain(absorbWorkout(b, done, prs));
    putFinished([...latest.current.finished, done]);
    setActive(null);
    store.saveActive(null);
    setTimeout(() => syncAll(), 500);
    return done;
  };

  const saveAsRoutine = (w: Workout) => {
    const r: Routine = {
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
          weight: parseFloat(s.weight) || s.hintWeight,
          reps: parseFloat(s.reps) || s.hintReps,
          seconds: parseFloat(s.seconds) || s.hintSeconds,
          meters: parseFloat(s.meters) || s.hintMeters,
        })),
      })),
    };
    const list = routines.some((x) => x.id === r.id) ? routines.map((x) => (x.id === r.id ? r : x)) : [...routines, r];
    setRoutines(list);
    latest.current.routines = list;
    store.saveRoutines(list);
    store.saveRoutinesDirty(true);
    setMessage(`Saved ${r.title}`);
    syncRoutines();
  };

  const syncRoutines = async () => {
    const { settings: s, account: acc, routines: list } = latest.current;
    if (!acc || !s.sheetId) return;
    try {
      if (await store.loadRoutinesDirty()) {
        await pushRoutines(s.sheetId, list);
        await store.saveRoutinesDirty(false);
        return;
      }
      const fresh = await pullRoutines(s.sheetId, list);
      if (fresh) {
        setRoutines(fresh);
        latest.current.routines = fresh;
        store.saveRoutines(fresh);
      }
    } catch (e) {
      setMessage(`Couldn't sync routines: ${describe(e)}`);
    }
  };

  const refresh = useCallback(async () => {
    const { settings: s, account: acc, finished: list } = latest.current;
    if (!acc) {
      setMessage('Sign in with Google to load your history');
      return;
    }
    if (!s.sheetId) {
      setMessage('Add your Google Sheet link in Settings to load your history');
      return;
    }
    setBusy('Loading your history');
    try {
      await ensureTabs(s.sheetId);
      let b = await pull(s.sheetId);
      for (const f of list.filter((x) => !x.synced).sort((a, z) => a.startedAt - z.startedAt)) {
        b = absorbWorkout(b, f, Object.fromEntries(f.prRecords.map((p) => [p.exercise, p])));
      }
      putBrain(b);
      await syncRoutines();
      setMessage(`Loaded ${Object.keys(b.last).length} exercises from your sheet`);
    } catch (e) {
      setMessage(`Couldn't load history: ${describe(e)}`);
    } finally {
      setBusy(null);
    }
    await syncAll();
  }, [syncAll]);

  const signIn = async () => {
    try {
      const acc = await google.signIn();
      setAccess(google.granted());
      setAccount(acc);
      latest.current.account = acc;
      if (acc && latest.current.brain.pulledAt) await refresh();
    } catch (e) {
      setMessage(`Google sign-in failed: ${describe(e)}`);
    }
  };

  const signOut = async () => {
    await google.signOut();
    setAccess(noAccess);
    setAccount(null);
  };

  const allow = async (a: Access) => {
    const ok = await google.askFor(a);
    setAccess(google.granted());
    if (!ok) setMessage('Google permission was not given, so this stays off');
    return ok;
  };

  const setSettings = (s: Settings) => {
    const prev = latest.current.settings;
    setSettingsState(s);
    latest.current.settings = s;
    store.saveSettings(s);
    if (s.sheetId && s.sheetId !== prev.sheetId) {
      putBrain(emptyBrain());
    } else if (s.writeToSheet) syncAll();
  };

  useEffect(() => {
    if (ready && account && settings.sheetId && !brain.pulledAt) refresh();
  }, [ready, account, settings.sheetId, brain.pulledAt, refresh]);

  return (
    <C.Provider
      value={{
        ready,
        brain,
        routines,
        settings,
        active,
        finished,
        account,
        access,
        allow,
        busy,
        message,
        setMessage,
        start,
        edit,
        discard,
        finish,
        saveAsRoutine,
        syncAll,
        refresh,
        signIn,
        signOut,
        setSettings,
      }}
    >
      {children}
    </C.Provider>
  );
}
