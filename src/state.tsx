import { AppState } from 'react-native';
import { createContext, ReactNode, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Access, noAccess } from './access';
import * as google from './google';
import { describe } from './lib/api';
import { setHaptics } from './lib/haptics';
import { outbox } from './lib/queue';
import { adopt, claim, isMine, offer, routinesEdited, routinesMine } from './owner';
import { absorbWorkout, emptyBrain, finishWorkout, routineOf, startWorkout } from './logic';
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
  syncQuietly: () => Promise<void>;
  offerOthers: () => Promise<void>;
  refresh: () => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  setSettings: (s: Settings) => void;
};

const C = createContext<Ctx | null>(null);

type Context = { generation: number; email: string | undefined; sheetId: string };

const contextOf = (generation: number, now: { account: google.Account; settings: Settings }): Context => ({
  generation,
  email: now.account?.email,
  sheetId: now.settings.sheetId,
});

const sameContext = (a: Context, b: Context) => a.generation === b.generation && a.email === b.email && a.sheetId === b.sheetId;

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
    haptics: true,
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
  const syncAgain = useRef(false);
  const routineSync = useRef({ running: false, again: false, saves: 0, pending: false });
  const generation = useRef(0);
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
      if (acc) await claim(acc.email);
      setAccess(google.granted());
      setAccount(acc);
    })();
  }, []);

  useEffect(() => google.onAccess(() => setAccess(google.granted())), []);

  useEffect(() => setHaptics(settings.haptics), [settings.haptics]);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    const save = () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = null;
      store.saveActive(active);
    };
    saveTimer.current = setTimeout(save, 300);
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active' && saveTimer.current) save();
    });
    return () => sub.remove();
  }, [active, ready]);

  const live = (op: Context) => sameContext(op, contextOf(generation.current, latest.current));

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

  const syncQuietly = useCallback(async () => {
    if (syncing.current) {
      syncAgain.current = true;
      return;
    }
    syncing.current = true;
    let sent = 0;
    let shown = false;
    let failed: unknown = null;
    let failures = 0;
    try {
      do {
        syncAgain.current = false;
        const { finished: list, settings: s, account: acc } = latest.current;
        if (!s.writeToSheet || !acc || !s.sheetId || !google.granted().sheets) break;
        const op = contextOf(generation.current, latest.current);
        const current = () => live(op) && latest.current.settings.writeToSheet;
        const waiting = list.filter((f) => !f.synced && !f.trial && isMine(f.endedAt, acc.email));
        if (waiting.length > 0 && !shown) {
          shown = true;
          setBusy('Sending to your sheet');
        }
        failed = null;
        try {
          for (const f of waiting) {
            if (current()) await push(s.sheetId, f);
            if (!current()) {
              syncAgain.current = true;
              break;
            }
            putFinished(latest.current.finished.map((x) => (x.id === f.id ? { ...x, synced: true } : x)));
            sent += 1;
          }
        } catch (e) {
          failed = e;
          failures += 1;
        }
      } while (syncAgain.current && failures < 2);
      if (failed) setMessage(`Couldn't send yet: ${describe(failed)}. Workouts stay on this phone and send when they can.`);
      else if (sent > 0) setMessage(sent === 1 ? 'Sent to your sheet' : `Sent ${sent} workouts to your sheet`);
    } finally {
      syncing.current = false;
      if (shown) setBusy(null);
    }
  }, []);

  const offerOthers = useCallback(async () => {
    const email = latest.current.account?.email;
    if (!email) return;
    await outbox.ready();
    const entries = outbox.items().filter((x) => !isMine(x.createdAt, email)).length;
    const workouts = latest.current.finished.filter((f) => !f.synced && !f.trial && !isMine(f.endedAt, email)).length;
    const routinesWait = (await store.loadRoutinesDirty()) && !(await routinesMine(email));
    const count = entries + workouts + Number(routinesWait);
    if (count === 0 || !(await offer(count, email)) || latest.current.account?.email !== email) return;
    await adopt(email);
    outbox.flush();
    await syncQuietly();
  }, [syncQuietly]);

  const syncAll = async () => {
    const { settings: s, account: acc } = latest.current;
    if (acc && s.writeToSheet && s.sheetId && !google.granted().sheets && !(await allow('sheets'))) return;
    await offerOthers();
    await syncQuietly();
  };

  const finish = () => {
    if (!active) return null;
    const { brain: b, settings: s } = latest.current;
    const { done, prs } = finishWorkout(active, b, !s.writeToSheet);
    putBrain(absorbWorkout(b, done, prs));
    putFinished([...latest.current.finished, done]);
    setActive(null);
    store.saveActive(null);
    setTimeout(() => syncQuietly(), 500);
    return done;
  };

  const saveAsRoutine = (w: Workout) => {
    const r = routineOf(w);
    const list = routines.some((x) => x.id === r.id) ? routines.map((x) => (x.id === r.id ? r : x)) : [...routines, r];
    setRoutines(list);
    latest.current.routines = list;
    store.saveRoutines(list);
    routineSync.current.saves += 1;
    routineSync.current.pending = true;
    setMessage(`Saved ${r.title}`);
    sendRoutines();
  };

  const sendRoutines = async () => {
    if (!(await store.loadRoutinesDirty())) await routinesEdited();
    await store.saveRoutinesDirty(true);
    await syncRoutines();
  };

  const syncRoutines = async () => {
    const lock = routineSync.current;
    if (lock.running) {
      lock.again = true;
      return;
    }
    lock.running = true;
    try {
      do {
        lock.again = false;
        const { settings: s, account: acc, routines: list } = latest.current;
        if (!acc || !s.sheetId || !google.granted().sheets) break;
        const op = contextOf(generation.current, latest.current);
        const saves = lock.saves;
        const current = () => {
          const same = sameContext(op, contextOf(generation.current, latest.current)) && lock.saves === saves;
          if (!same) lock.again = true;
          return same;
        };
        try {
          if (lock.pending || (await store.loadRoutinesDirty())) {
            if (!(await routinesMine(acc.email))) continue;
            await pushRoutines(s.sheetId, list);
            if (current()) {
              lock.pending = false;
              await store.saveRoutinesDirty(false);
            }
            continue;
          }
          const fresh = await pullRoutines(s.sheetId, list);
          if (fresh && current()) {
            setRoutines(fresh);
            latest.current.routines = fresh;
            store.saveRoutines(fresh);
          }
        } catch (e) {
          setMessage(`Couldn't update your routines: ${describe(e)}`);
        }
      } while (lock.again);
    } finally {
      lock.running = false;
    }
  };

  const load = useCallback(async (announce: boolean) => {
    const { settings: s, account: acc, finished: list } = latest.current;
    if (!acc) {
      setMessage('Sign in with Google to load your history');
      return;
    }
    if (!s.sheetId) {
      setMessage('Add your Gym log link in Settings to load your history');
      return;
    }
    if (!google.granted().sheets) {
      setMessage('Tap Allow access under Gym log in Settings to load your history');
      return;
    }
    const op = contextOf(generation.current, latest.current);
    const sent = new Set(list.filter((x) => x.synced).map((x) => x.id));
    if (announce) setBusy('Loading your history');
    try {
      await ensureTabs(s.sheetId);
      let b = await pull(s.sheetId);
      if (!live(op)) return;
      for (const f of latest.current.finished.filter((x) => !sent.has(x.id)).sort((a, z) => a.startedAt - z.startedAt)) {
        b = absorbWorkout(b, f, Object.fromEntries(f.prRecords.map((p) => [p.exercise, p])));
      }
      putBrain(b);
      await syncRoutines();
      const n = Object.keys(b.last).length;
      if (announce) setMessage(`Loaded ${n} ${n === 1 ? 'exercise' : 'exercises'} from your sheet`);
    } catch (e) {
      setMessage(`Couldn't load history: ${describe(e)}`);
    } finally {
      if (announce) setBusy(null);
    }
    await syncQuietly();
  }, [syncQuietly]);

  const refresh = useCallback(() => load(true), [load]);

  const signIn = async () => {
    try {
      const acc = await google.signIn();
      if (acc) await claim(acc.email);
      setAccess(google.granted());
      setAccount(acc);
      if (acc?.email !== latest.current.account?.email) generation.current += 1;
      latest.current.account = acc;
      if (acc && latest.current.brain.pulledAt) await refresh();
    } catch (e) {
      setMessage(`Google sign-in failed: ${describe(e)}`);
    }
  };

  const signOut = async () => {
    await google.signOut();
    generation.current += 1;
    latest.current.account = null;
    setAccess(noAccess);
    setAccount(null);
  };

  const allow = async (a: Access) => {
    if (latest.current.account && !google.hasAccount()) await signIn();
    const ok = await google.askFor(a);
    setAccess(google.granted());
    if (!ok) setMessage("You didn't allow Google access, so this stays off");
    return ok;
  };

  const setSettings = (s: Settings) => {
    const prev = latest.current.settings;
    setSettingsState(s);
    latest.current.settings = s;
    store.saveSettings(s);
    if (s.sheetId !== prev.sheetId) generation.current += 1;
    if (s.sheetId && s.sheetId !== prev.sheetId) {
      putBrain(emptyBrain());
    } else if (s.writeToSheet && !prev.writeToSheet) syncAll();
    else syncQuietly();
  };

  useEffect(() => {
    if (!ready || !account || !access.sheets || !settings.sheetId || brain.pulledAt) return;
    const soon = setTimeout(() => load(false), 0);
    return () => clearTimeout(soon);
  }, [ready, account, access.sheets, settings.sheetId, brain.pulledAt, load]);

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
        syncQuietly,
        offerOthers,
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
