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

test('only the newest few cached days or places are kept on the phone', async () => {
  for (let i = 1; i <= 9; i += 1) await AsyncStorage.setItem(`pb.remote.weather:${i}`, JSON.stringify({ data: i, at: i }));
  await AsyncStorage.setItem('pb.remote.tasks.doc', JSON.stringify({ data: 1, at: 1 }));
  await AsyncStorage.setItem('pb.outbox', '[]');
  await jest.isolateModulesAsync(async () => {
    const fresh = jest.requireActual('../remote') as typeof import('../remote');
    await fresh.sweep();
  });
  expect([...(await AsyncStorage.getAllKeys())].sort()).toEqual(['pb.outbox', 'pb.remote.tasks.doc', ...[5, 6, 7, 8, 9].map((i) => `pb.remote.weather:${i}`)]);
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
