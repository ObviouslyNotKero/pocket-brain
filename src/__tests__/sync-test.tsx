import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, useLayoutEffect } from 'react';
import { Alert, AlertButton, AppState } from 'react-native';
import { createRoot } from 'test-renderer';
import { Access, allAccess as mockAccess } from '../access';
import { demo, seed } from '../demo/data';
import { demoIds } from '../demo/ids';
import { outbox } from '../lib/queue';
import { routineHeader } from '../routineSheet';
import { AppProvider, useApp } from '../state';
import { useSync } from '../sync';
import { store } from '../storage';
import { FinishedWorkout, Workout } from '../types';

const mockGoogle = {
  email: 'first@example.com' as string | null,
  next: 'first@example.com' as string | null,
  off: [] as Access[],
  tokens: 0,
  taps: 0,
  signIns: 0,
  tell: () => {},
};

jest.mock('../google', () => {
  const account = () => (mockGoogle.email ? { email: mockGoogle.email, name: null } : null);
  return {
    granted: () => mockAccess((a) => !!mockGoogle.email && !mockGoogle.off.includes(a)),
    onAccess: (l: () => void) => {
      mockGoogle.tell = l;
      return () => {};
    },
    recheck: async () => {},
    lose: () => {},
    hasAccount: () => !!mockGoogle.email,
    askFor: async (a: Access) => {
      mockGoogle.taps += 1;
      mockGoogle.off = mockGoogle.off.filter((x) => x !== a);
      return true;
    },
    restore: async () => account(),
    signIn: async () => {
      mockGoogle.signIns += 1;
      mockGoogle.email = mockGoogle.next;
      return account();
    },
    signOut: async () => {
      mockGoogle.email = null;
    },
    token: async () => {
      mockGoogle.tokens += 1;
      return 'demo';
    },
    dropToken: async () => {},
  };
});

const workout: FinishedWorkout = {
  id: 'app-1', title: 'Legs', date: '2026-01-02', start: '10:00', end: '11:00', mins: 60, tz: 'UTC', startedAt: 1, endedAt: 2,
  exercises: 0, workSets: 0, volume: 0, notes: '', sets: [], newPrs: [], prRecords: [], trial: false, synced: false,
};

let app: ReturnType<typeof useApp>;
let root: ReturnType<typeof createRoot> | null = null;
let wake: ((s: string) => void)[] = [];
let alerts: AlertButton[][] = [];

function Probe() {
  const now = useApp();
  useLayoutEffect(() => {
    app = now;
  });
  useSync();
  return null;
}

const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 60))));
const open = async () => {
  root = createRoot();
  await act(async () => root!.render(<AppProvider><Probe /></AppProvider>));
  await settle();
};
const run = async (fn: () => unknown) => {
  await act(async () => void (await fn()));
  await settle();
};
const capture = (text: string) => outbox.add('capture', { line: text });
const landed = (text: string) => demo.lines(demoIds.hub).some((l) => l.includes(text));
const sessions = () => demo.rows(demoIds.gym, 'sessions').filter((r) => r.includes('app-1')).length;
const press = (text: string) => run(() => alerts.pop()!.find((b) => b.text === text)!.onPress!());

beforeEach(async () => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  seed(demo);
  Object.assign(mockGoogle, { email: 'first@example.com', next: 'first@example.com', off: [], tokens: 0, taps: 0, signIns: 0 });
  wake = [];
  alerts = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, l: (s: string) => void) => {
    wake.push(l);
    return { remove: () => void (wake = wake.filter((x) => x !== l)) };
  }) as any);
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => void alerts.push(buttons ?? []));
  await AsyncStorage.clear();
});

afterEach(async () => {
  await act(async () => root?.unmount());
  for (const x of [...outbox.items()]) await outbox.remove(x.id);
  jest.restoreAllMocks();
});

const resume = () => run(() => wake.forEach((l) => l('active')));

test('an entry waits untouched while Docs is off, others are still tried, and it sends when access returns', async () => {
  mockGoogle.off = ['docs'];
  await open();
  await run(() => capture('buy milk'));
  await run(() => outbox.add('meal', {}));
  await resume();
  expect(outbox.items().map((x) => [x.kind, x.attempts > 0])).toEqual([['capture', false], ['meal', true]]);
  expect(mockGoogle.taps).toBe(0);
  await run(() => {
    mockGoogle.off = [];
    mockGoogle.tell();
  });
  expect(landed('buy milk')).toBe(true);
  expect(outbox.items().map((x) => x.kind)).toEqual(['meal']);
});

test('with all access gone, resume and refresh ask Google for nothing', async () => {
  await AsyncStorage.setItem('pb.finished', JSON.stringify([workout]));
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  mockGoogle.off = ['sheets', 'docs', 'calendar'];
  await open();
  await run(() => capture('buy milk'));
  await resume();
  await run(() => app.refresh());
  expect([mockGoogle.tokens, mockGoogle.taps]).toEqual([0, 0]);
  await run(() => app.syncAll());
  expect(mockGoogle.taps).toBe(1);
  expect(sessions()).toBe(1);
});

test('waiting workouts send by themselves when Sheets access returns', async () => {
  await AsyncStorage.setItem('pb.finished', JSON.stringify([workout]));
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  mockGoogle.off = ['sheets'];
  await open();
  expect(sessions()).toBe(0);
  await run(() => {
    mockGoogle.off = [];
    mockGoogle.tell();
  });
  expect(sessions()).toBe(1);
});

const switchAccount = async () => {
  await run(() => app.signOut());
  await run(() => capture('from the first account'));
  mockGoogle.next = 'second@example.com';
  await new Promise((r) => setTimeout(r, 5));
  await run(() => app.signIn());
};

test('another account does not send entries until the user agrees', async () => {
  await open();
  await switchAccount();
  await resume();
  expect(landed('from the first account')).toBe(false);
  await press('Keep waiting');
  await run(() => capture('from the second account'));
  expect([landed('from the first account'), landed('from the second account')]).toEqual([false, true]);
  await run(() => void app.offerOthers());
  await press('Send');
  expect(landed('from the first account')).toBe(true);
  expect(outbox.items()).toEqual([]);
});

test('waiting entries send when their own account comes back, without a question', async () => {
  await open();
  await switchAccount();
  await press('Keep waiting');
  mockGoogle.next = 'first@example.com';
  await run(() => app.signOut());
  await run(() => app.signIn());
  expect(landed('from the first account')).toBe(true);
  expect(alerts).toEqual([]);
});

test('another account does not send waiting workouts until the user agrees', async () => {
  await AsyncStorage.setItem('pb.finished', JSON.stringify([workout]));
  await AsyncStorage.setItem('pb.accounts', JSON.stringify([{ email: 'other@example.com', from: 0 }]));
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  expect(sessions()).toBe(0);
  await press('Send');
  expect(sessions()).toBe(1);
});

test('another account does not push or lose routine edits that are still waiting', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  const before = JSON.stringify(demo.rows(demoIds.gym, 'routines'));
  await run(() => app.signOut());
  await run(() => app.saveAsRoutine({ id: 'r-new', title: 'New one', startedAt: 1, notes: '', exercises: [{ id: 'e', name: 'Squat', kind: 'weight', rest: 60, sets: [{ id: 's', type: 'normal', weight: '50', reps: '5', seconds: '', meters: '', done: true }] }] }));
  mockGoogle.next = 'second@example.com';
  await new Promise((r) => setTimeout(r, 5));
  await run(() => app.signIn());
  await press('Keep waiting');
  await run(() => app.refresh());
  expect(JSON.stringify(demo.rows(demoIds.gym, 'routines'))).toBe(before);
  expect(app.routines.some((r) => r.title === 'New one')).toBe(true);
});

test('cancelling sign-in does not open it again', async () => {
  Object.assign(mockGoogle, { email: null, next: null });
  await open();
  await run(() => app.signIn());
  await run(() => app.allow('calendar'));
  expect(mockGoogle.signIns).toBe(1);
});

test('a tick reaches the phone when the app is sent to the background before the save delay', async () => {
  await open();
  await run(() => app.start(null));
  await act(async () => {
    app.edit((w) => ({ ...w, title: 'Ticked just now' }));
  });
  await act(async () => wake.forEach((l) => l('background')));
  await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
  expect((await store.loadActive())?.title).toBe('Ticked just now');
});

const hold = (match: (url: string, body: string) => boolean, when: 'request' | 'reply' = 'reply') => {
  let open = () => {};
  const gate = new Promise<void>((r) => (open = r));
  const real = demo.handle.bind(demo);
  const spy = jest.spyOn(demo, 'handle').mockImplementation(async (url, init) => {
    if (!match(url, String(init?.body ?? ''))) return real(url, init);
    spy.mockRestore();
    if (when === 'request') await gate;
    const res = await real(url, init);
    await gate;
    return res;
  });
  return () => run(open);
};

const routineRows = () => JSON.stringify(demo.rows(demoIds.gym, 'routines'));
const routineFrom = (id: string, title: string): Workout => ({
  id, title, startedAt: 1, notes: '',
  exercises: [{ id: 'e', name: 'Squat', kind: 'weight', rest: 60, sets: [{ id: 's', type: 'normal', weight: '50', reps: '5', seconds: '', meters: '', done: true }] }],
});

test('a routine saved while another routine push is held open still reaches the sheet', async () => {
  demo.books.get(demoIds.gym)!.set('routines', [routineHeader]);
  await open();
  const release = hold((url, body) => url.includes('values:batchUpdate') && body.includes('routines!'), 'request');
  await run(() => app.saveAsRoutine(routineFrom('r-one', 'First one')));
  await run(() => app.saveAsRoutine(routineFrom('r-two', 'Second one')));
  expect(routineRows().includes('Second one')).toBe(false);
  expect(await store.loadRoutinesDirty()).toBe(true);
  await release();
  await settle();
  expect([routineRows().includes('First one'), routineRows().includes('Second one')]).toEqual([true, true]);
  expect(await store.loadRoutinesDirty()).toBe(false);
});

test('a routine saved while the routines are being pulled is not replaced by the older sheet list', async () => {
  demo.books.get(demoIds.gym)!.set('routines', [routineHeader, ['Sheet one', 'Squat', 'weight', '50x5']]);
  const release = hold((url, body) => url.includes('routines') && body === '');
  await open();
  await run(() => app.saveAsRoutine(routineFrom('r-one', 'First one')));
  await release();
  await settle();
  expect(app.routines.some((r) => r.title === 'First one')).toBe(true);
  expect(routineRows().includes('First one')).toBe(true);
});

test('a routine saved during a pull is kept when its waiting flag is stored after the pull returns', async () => {
  demo.books.get(demoIds.gym)!.set('routines', [routineHeader, ['Sheet one', 'Squat', 'weight', '50x5']]);
  const release = hold((url, body) => url.includes('routines') && body === '');
  await open();
  let openDirty = () => {};
  const dirtyGate = new Promise<void>((r) => (openDirty = r));
  const realDirty = store.saveRoutinesDirty;
  const spy = jest.spyOn(store, 'saveRoutinesDirty').mockImplementation(async (v) => {
    if (v) {
      spy.mockRestore();
      await dirtyGate;
    }
    return realDirty(v);
  });
  await act(async () => {
    app.saveAsRoutine(routineFrom('r-one', 'First one'));
  });
  await release();
  await settle();
  openDirty();
  await settle();
  await settle();
  expect(app.routines.some((r) => r.title === 'First one')).toBe(true);
  expect(routineRows().includes('First one')).toBe(true);
  expect(await store.loadRoutinesDirty()).toBe(false);
});

const pulling = (url: string) => decodeURIComponent(url).includes('sessions!A1:ZZ');

test('the history loads at start without a message and a reload the user asks for says what loaded', async () => {
  await open();
  expect(app.brain.pulledAt).toBeTruthy();
  expect(app.message).toBeNull();
  await run(() => app.refresh());
  expect(app.message).toMatch(/^Loaded \d+ exercises? from your sheet$/);
});

test('the history loading at start shows no busy line while it loads', async () => {
  const release = hold(pulling);
  await open();
  expect(app.busy).toBeNull();
  await release();
  await settle();
  expect(app.brain.pulledAt).toBeTruthy();
});

test('a workout finished while the history is being pulled keeps its last-time sets and PRs', async () => {
  await open();
  const release = hold(pulling);
  await run(() => void app.refresh());
  await run(() => app.start(null));
  await act(async () => {
    app.edit((w) => ({ ...w, exercises: [{ id: 'e', name: 'Bench Press (Barbell)', kind: 'weight', rest: 60, sets: [{ id: 's', type: 'normal', weight: '80', reps: '5', seconds: '', meters: '', done: true }] }] }));
  });
  await run(() => app.finish());
  await release();
  await settle();
  expect(app.brain.last['Bench Press (Barbell)']?.sets[0].weight).toBe(80);
  expect(app.brain.prs['Bench Press (Barbell)']?.weight).toBe(80);
});

test('a workout sent to the sheet while the history is being pulled stays in the rebuilt history', async () => {
  const rowed: FinishedWorkout = {
    ...workout,
    sets: [{ exercise: 'Seated Row (Cable)', setNo: 1, type: 'normal', weight: 40, reps: 10, meters: null, seconds: null, e1rm: 53.3 }],
  };
  await AsyncStorage.setItem('pb.finished', JSON.stringify([rowed]));
  await open();
  const release = hold(pulling);
  await run(() => void app.refresh());
  await run(() => app.setSettings({ ...app.settings, writeToSheet: true }));
  expect(sessions()).toBe(1);
  await release();
  await settle();
  expect(app.finished[0].synced).toBe(true);
  expect(app.brain.last['Seated Row (Cable)']?.sets[0].weight).toBe(40);
});

const wait = (ms: number) => act(async () => void (await new Promise((r) => setTimeout(r, ms))));

test('a workout finished and sent while the history is being pulled stays in the rebuilt history', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  await settle();
  const release = hold(pulling);
  await run(() => void app.refresh());
  await run(() => app.start(null));
  await act(async () => {
    app.edit((w) => ({ ...w, exercises: [{ id: 'e', name: 'Bench Press (Barbell)', kind: 'weight', rest: 60, sets: [{ id: 's', type: 'normal', weight: '80', reps: '5', seconds: '', meters: '', done: true }] }] }));
  });
  await run(() => app.finish());
  await wait(700);
  expect(app.finished.map((f) => f.synced)).toEqual([true]);
  await release();
  await settle();
  expect(app.brain.last['Bench Press (Barbell)']?.sets[0].weight).toBe(80);
  expect(app.brain.prs['Bench Press (Barbell)']?.weight).toBe(80);
  expect(app.brain.series['Bench Press (Barbell)'].filter((p) => p.date === app.finished[0].date)).toHaveLength(1);
});

const finishNamed = async (title: string) => {
  await run(() => app.start(null));
  await act(async () => app.edit((w) => ({ ...w, title })));
  await run(() => app.finish());
  await wait(600);
};
const sentTitles = () => demo.rows(demoIds.gym, 'sessions').map((r) => r[4]).filter((t) => String(t).endsWith('workout'));

test('a workout finished while another is being sent reaches the sheet with no further action', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  const release = hold((url) => decodeURIComponent(url).includes('sessions!A1:append'));
  await finishNamed('First workout');
  await finishNamed('Second workout');
  await release();
  await settle();
  expect(sentTitles()).toEqual(['First workout', 'Second workout']);
  expect(app.finished.map((f) => f.synced)).toEqual([true, true]);
});

const failSends = (times: number) => {
  let open = () => {};
  const gate = new Promise<void>((r) => (open = r));
  const real = demo.handle.bind(demo);
  let tries = 0;
  jest.spyOn(demo, 'handle').mockImplementation(async (url, init) => {
    if (!decodeURIComponent(url).includes('sessions!A1:append') || tries >= times) return real(url, init);
    tries += 1;
    await gate;
    throw new Error('Network request failed');
  });
  return { release: () => run(open), tries: () => tries };
};

test('a workout finished while a failing send is held open still reaches the sheet', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  const sends = failSends(1);
  await finishNamed('First workout');
  await finishNamed('Second workout');
  await sends.release();
  await settle();
  expect(sentTitles()).toEqual(['First workout', 'Second workout']);
  expect(app.finished.map((f) => f.synced)).toEqual([true, true]);
});

test('a send that keeps failing is tried once more for a pass asked for meanwhile and then waits', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  const sends = failSends(10);
  await finishNamed('First workout');
  await finishNamed('Second workout');
  await sends.release();
  await settle();
  expect(sends.tries()).toBe(2);
  expect(sentTitles()).toEqual([]);
  expect(app.finished.map((f) => f.synced)).toEqual([false, false]);
  expect(app.message).toContain('stay on this phone');
});

const otherSheet = 'demo-other-sheet-00000000';
const addOtherSheet = () =>
  demo.addBook(otherSheet, {
    sessions: [demo.rows(demoIds.gym, 'sessions')[0]],
    sets: [demo.rows(demoIds.gym, 'sets')[0], ['2026-01-01', 'demo-x', 'Deadlift (Barbell)', 1, 'normal', 100, 5, '', '', '', '', 'demo']],
    prs: [demo.rows(demoIds.gym, 'prs')[0]],
    routines: [routineHeader, ['Other one', 'Deadlift (Barbell)', 'weight', '100x5']],
  });
const onSheet = (id: string, match: (url: string) => boolean) => (url: string) => decodeURIComponent(url).includes(id) && match(url);
const moveSheet = () => run(() => app.setSettings({ ...app.settings, sheetId: otherSheet }));

test('changing the sheet during a held pull keeps only the new sheet in the history', async () => {
  addOtherSheet();
  await open();
  const release = hold(onSheet(demoIds.gym, pulling));
  await run(() => void app.refresh());
  await moveSheet();
  await release();
  await settle();
  expect(Object.keys(app.brain.last)).toEqual(['Deadlift (Barbell)']);
  expect(app.brain.pulledAt).toBeTruthy();
});

test('changing the sheet during a held routine push keeps the routine waiting for the new sheet', async () => {
  addOtherSheet();
  demo.books.get(demoIds.gym)!.set('routines', [routineHeader]);
  await open();
  const release = hold(onSheet(demoIds.gym, (url) => url.includes('values:batchUpdate')));
  await run(() => app.saveAsRoutine(routineFrom('r-one', 'First one')));
  await moveSheet();
  await release();
  await settle();
  expect(JSON.stringify(demo.rows(otherSheet, 'routines'))).toContain('First one');
  expect(await store.loadRoutinesDirty()).toBe(false);
});

test('changing the sheet during a held send does not mark the workout sent and sends it to the new sheet', async () => {
  addOtherSheet();
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ writeToSheet: true }));
  await open();
  const release = hold(onSheet(demoIds.gym, (url) => decodeURIComponent(url).includes('sessions!A1:append')));
  await finishNamed('First workout');
  await moveSheet();
  await release();
  await settle();
  expect(demo.rows(otherSheet, 'sessions').map((r) => r[4])).toContain('First workout');
  expect(app.finished.map((f) => f.synced)).toEqual([true]);
});

test('switching accounts during a held pull keeps only what the new account loaded', async () => {
  await open();
  const release = hold(pulling);
  await run(() => void app.refresh());
  demo.rows(demoIds.gym, 'sets').push(['2026-01-01', 'demo-x', 'Deadlift (Barbell)', 1, 'normal', 100, 5, '', '', '', '', 'demo']);
  await run(() => app.signOut());
  mockGoogle.next = 'second@example.com';
  await run(() => app.signIn());
  await release();
  await settle();
  expect(app.brain.last['Deadlift (Barbell)']).toBeDefined();
});
