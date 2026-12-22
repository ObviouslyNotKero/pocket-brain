import AsyncStorage from '@react-native-async-storage/async-storage';
import { demoIds } from '../demo/ids';
import { store } from '../storage';
import { FinishedWorkout } from '../types';

beforeEach(() => AsyncStorage.clear());

test('a clean install takes every link from the build settings', async () => {
  const { links } = await store.loadSettings();
  expect(links).toEqual({ hub: demoIds.hub, journal: demoIds.journal, briefs: demoIds.briefs, dayLog: demoIds.dayLog, macros: demoIds.macros });
});

test('an upgrade keeps the links saved on the phone and fills a new one from the build', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ links: { hub: 'saved-hub', journal: 'saved-journal', dayLog: '', macros: 'saved-macros' } }));
  const { links } = await store.loadSettings();
  expect(links).toEqual({ hub: 'saved-hub', journal: 'saved-journal', briefs: demoIds.briefs, dayLog: demoIds.dayLog, macros: 'saved-macros' });
});

test('vibration is on unless it was turned off', async () => {
  expect((await store.loadSettings()).haptics).toBe(true);
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ haptics: false }));
  expect((await store.loadSettings()).haptics).toBe(false);
});

test('a saved briefs link wins over the build setting', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ links: { briefs: 'saved-briefs' } }));
  expect((await store.loadSettings()).links.briefs).toBe('saved-briefs');
});

const workout = (id: string, endedAt: number, change: Partial<FinishedWorkout> = {}): FinishedWorkout => ({
  id,
  title: 'Legs',
  date: '2026-12-01',
  start: '09:00',
  end: '10:00',
  mins: 60,
  tz: 'UTC',
  startedAt: endedAt - 3600000,
  endedAt,
  exercises: 1,
  workSets: 3,
  volume: 1000,
  notes: '',
  sets: [],
  newPrs: [],
  prRecords: [],
  trial: false,
  synced: true,
  ...change,
});

const ids = (list: FinishedWorkout[]) => list.map((f) => f.id);
const synced = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => workout(`s${from + i}`, from + i));

test('only the newest 30 workouts already in the sheet stay on the phone', async () => {
  await store.saveFinished(synced(1, 40).reverse());
  expect(ids(await store.loadFinished())).toEqual(ids(synced(11, 40).reverse()));
});

test('workouts waiting to send are never pruned, however old', async () => {
  const waiting = [workout('w1', 1, { synced: false }), workout('w2', 2, { synced: false })];
  const phoneOnly = [workout('t1', 3, { synced: false, trial: true }), workout('t2', 4, { synced: false, trial: true })];
  await store.saveFinished([...waiting, ...phoneOnly, ...synced(101, 140)]);
  expect(ids(await store.loadFinished())).toEqual(['w1', 'w2', 't1', 't2', ...ids(synced(111, 140))]);
});

test('only the newest 60 workouts kept on this phone only stay', async () => {
  const phoneOnly = Array.from({ length: 70 }, (_, i) => workout(`t${i + 1}`, i + 1, { synced: false, trial: true }));
  const waiting = workout('w', 0, { synced: false });
  await store.saveFinished([waiting, ...phoneOnly]);
  expect(ids(await store.loadFinished())).toEqual(['w', ...ids(phoneOnly.slice(10))]);
});

test('a workout just marked as sent stays and the oldest sent one makes room', async () => {
  const fresh = workout('fresh', 31, { synced: false });
  await store.saveFinished([...synced(1, 30), fresh]);
  await store.saveFinished([...synced(1, 30), { ...fresh, synced: true }]);
  expect(ids(await store.loadFinished())).toEqual([...ids(synced(2, 30)), 'fresh']);
});

test('pruning again changes nothing', async () => {
  await store.saveFinished([workout('w', 0, { synced: false }), ...synced(1, 50)]);
  const once = await store.loadFinished();
  await store.saveFinished(once);
  expect(await store.loadFinished()).toEqual(once);
});
