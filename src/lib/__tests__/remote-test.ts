import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { mount, mutateRemote, peek, refreshAll, refreshRemote } from '../remote';

const settle = () => new Promise((r) => setTimeout(r, 5));

beforeEach(() => AsyncStorage.clear());

afterEach(() => {
  jest.restoreAllMocks();
});

test('closing a screen leaves the card with the same data in pull to refresh', async () => {
  const card = jest.fn(async () => 1);
  const closeCard = mount('shared', card, 1e9);
  await settle();
  const closeScreen = mount('shared', async () => 2, 1e9);
  closeScreen();
  await refreshAll();
  expect(card).toHaveBeenCalledTimes(2);
  closeCard();
  await refreshAll();
  expect(card).toHaveBeenCalledTimes(2);
});

test('old data is fetched again when the app comes back, fresh data is not', async () => {
  const wake: ((s: string) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, l: (s: string) => void) => {
    wake.push(l);
    return { remove: () => {} };
  }) as never);
  const fetcher = jest.fn(async () => 1);
  const close = mount('wake', fetcher, 1000);
  await settle();
  wake.forEach((l) => l('active'));
  await settle();
  expect(fetcher).toHaveBeenCalledTimes(1);
  const later = Date.now() + 5000;
  jest.spyOn(Date, 'now').mockReturnValue(later);
  wake.forEach((l) => l('active'));
  await settle();
  expect(fetcher).toHaveBeenCalledTimes(2);
  close();
});

test('a refresh that overlaps a write does not bring the old data back', async () => {
  await refreshRemote('overlap', async () => ['a']);
  let server = ['a'];
  let release = () => {};
  const gate = new Promise<void>((r) => (release = r));
  const running = refreshRemote('overlap', async () => {
    const read = server;
    await gate;
    return read;
  });
  await settle();
  server = ['a', 'b'];
  await mutateRemote<string[]>('overlap', (d) => [...d, 'b']);
  release();
  await running;
  expect(JSON.parse((await AsyncStorage.getItem('pb.remote.overlap'))!).data).toEqual(['a', 'b']);
});

const sweepFresh = () =>
  jest.isolateModulesAsync(async () => {
    const fresh = jest.requireActual('../remote') as typeof import('../remote');
    await fresh.sweep();
  });

test('only the newest two cached days or places are kept on the phone', async () => {
  for (let i = 1; i <= 9; i += 1) await AsyncStorage.setItem(`pb.remote.weather:${i}`, JSON.stringify({ data: i, at: i }));
  for (let i = 1; i <= 4; i += 1) await AsyncStorage.setItem(`pb.remote.calendar.2026-12-0${i}`, JSON.stringify({ data: i, at: i }));
  await AsyncStorage.setItem('pb.outbox', '[]');
  await sweepFresh();
  expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(['pb.outbox', 'pb.remote.calendar.2026-12-03', 'pb.remote.calendar.2026-12-04', 'pb.remote.weather:8', 'pb.remote.weather:9']);
});

test('only the cache of the doc or sheet used last is kept for each kind', async () => {
  for (const family of ['briefs:', 'journal:', 'tasks.', 'dayLog.', 'macros:']) {
    await AsyncStorage.setItem(`pb.remote.${family}old`, JSON.stringify({ data: 1, at: 1 }));
    await AsyncStorage.setItem(`pb.remote.${family}new`, JSON.stringify({ data: 2, at: 2 }));
  }
  await AsyncStorage.setItem('pb.remote.ring:days', JSON.stringify({ data: [], at: 1 }));
  await sweepFresh();
  expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(['pb.remote.briefs:new', 'pb.remote.dayLog.new', 'pb.remote.journal:new', 'pb.remote.macros:new', 'pb.remote.ring:days', 'pb.remote.tasks.new']);
});

test('a cached copy the phone cannot read is swept away without stopping the sweep', async () => {
  await AsyncStorage.setItem('pb.remote.tasks.doc', JSON.stringify({ data: 1, at: 1 }));
  await AsyncStorage.setItem('pb.remote.briefs:doc', '{"data":[');
  for (let i = 1; i <= 3; i += 1) await AsyncStorage.setItem(`pb.remote.weather:${i}`, JSON.stringify({ data: i, at: i }));
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('row too big'));
  await sweepFresh();
  expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(['pb.remote.weather:2', 'pb.remote.weather:3']);
});

test('the first sweep waits for the copy being written so it keeps the newest place', async () => {
  for (const [i, at] of [[3, 0], [1, 1], [2, 2]]) await AsyncStorage.setItem(`pb.remote.weather:${i}`, JSON.stringify({ data: i, at }));
  let release = () => {};
  const gate = new Promise<void>((r) => (release = r));
  jest.spyOn(AsyncStorage, 'setItem').mockImplementationOnce(async (key, value) => {
    await gate;
    await AsyncStorage.multiSet([[key, value]]);
  });
  await jest.isolateModulesAsync(async () => {
    const fresh = jest.requireActual('../remote') as typeof import('../remote');
    await fresh.refreshRemote('weather:3', async () => 'now');
  });
  await settle();
  release();
  await settle();
  expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(['pb.remote.weather:2', 'pb.remote.weather:3']);
});

test('a value too big to store stays in memory and its old stored copy goes', async () => {
  await refreshRemote('huge', async () => 'small');
  const big = 'x'.repeat(600 * 1024);
  await refreshRemote('huge', async () => big);
  expect(peek('huge').data).toBe(big);
  expect(await AsyncStorage.getAllKeys()).not.toContain('pb.remote.huge');
});

test('the size limit counts bytes, so wide letters fill it sooner', async () => {
  await refreshRemote('wide', async () => '日'.repeat(200 * 1024));
  expect(await AsyncStorage.getAllKeys()).not.toContain('pb.remote.wide');
  await refreshRemote('wide', async () => '日'.repeat(100 * 1024));
  expect(await AsyncStorage.getAllKeys()).toContain('pb.remote.wide');
});

const offline = async () => {
  throw new TypeError('Network request failed');
};

test('a load error goes away once a later send succeeds', async () => {
  let online = true;
  const close = mount('failing', async () => (online ? ['server'] : offline()), 1e9);
  await settle();
  online = false;
  await refreshAll();
  await mutateRemote<string[]>('failing', (d) => [...d, 'sent']);
  await settle();
  expect(peek('failing')).toMatchObject({ data: ['server', 'sent'], error: 'no connection' });
  online = true;
  await mutateRemote<string[]>('failing', (d) => d);
  await settle();
  expect(peek('failing')).toMatchObject({ data: ['server'], error: null });
  close();
});

test('a card opened after a failed load tries again', async () => {
  await refreshRemote('reopened', async () => 1);
  await refreshRemote('reopened', offline);
  const close = mount('reopened', async () => 2, 1e9);
  await settle();
  expect(peek('reopened')).toMatchObject({ data: 2, error: null });
  close();
});
