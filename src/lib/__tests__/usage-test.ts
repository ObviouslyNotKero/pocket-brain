import AsyncStorage from '@react-native-async-storage/async-storage';
import { demo, seed } from '../../demo/data';
import { DayLogPayload } from '../../features/daylog/logic';
import { sendDayLog } from '../../features/daylog/send';
import { dayLogKey, loadDayLog } from '../../features/daylog/sheet';
import { Settings } from '../../types';
import { createOutbox, OutboxItem } from '../outbox';
import { mount, peek, refreshRemote } from '../remote';
import { clearCache, storageUsed } from '../usage';

const settle = () => new Promise((r) => setTimeout(r, 5));

beforeEach(() => AsyncStorage.clear());

afterEach(() => {
  jest.restoreAllMocks();
});

test('storage is counted in bytes and split into data to keep and cache', async () => {
  await AsyncStorage.setItem('pb.outbox', '[]');
  await AsyncStorage.setItem('pb.debrief.draft', '"café"');
  await AsyncStorage.setItem('pb.remote.x', '"日"');
  expect(await storageUsed()).toEqual({ kept: 11 + 23, cache: 16 });
});

test('a value the phone cannot read is left out and the rest is still counted', async () => {
  await AsyncStorage.setItem('pb.remote.big', '"too big"');
  await AsyncStorage.setItem('pb.settings', '{}');
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('row too big'));
  expect(await storageUsed()).toEqual({ kept: 13, cache: 0 });
});

const mustKeep: [string, string][] = [
  ['pb.outbox', JSON.stringify([{ id: 'a', kind: 'meal', payload: {}, createdAt: 0, attempts: 2, error: 'no connection' }])],
  ['pb.outbox.unreadable.1', '[{'],
  ['pb.finished', JSON.stringify([{ id: 'w', synced: false, trial: false }, { id: 't', synced: false, trial: true }])],
  ['pb.finished.broken', '[{'],
  ['pb.active', '{"id":"live"}'],
  ['pb.brain', '{}'],
  ['pb.routines', '[]'],
  ['pb.routinesSynced', '{}'],
  ['pb.routinesDirty', 'true'],
  ['pb.routinesEditedAt', '1'],
  ['pb.settings', '{"writeToSheet":true}'],
  ['pb.accounts', '[]'],
  ['pb.googleHeld', 'someone'],
  ['pb.restAlertAsked', '1'],
  ['pb.debrief.draft', '{"done":"half written"}'],
  ['pb.tally', '{"a":{"sheet":3}}'],
  ['pb.weather.places', '[]'],
  ['pb.weather.here', '{}'],
  ['pb.weather.seen', '{}'],
];

const caches = ['pb.remote.briefs:doc', 'pb.remote.journal:doc', 'pb.remote.tasks.doc', 'pb.remote.dayLog.sheet', 'pb.remote.macros:sheet', 'pb.remote.calendar.2026-12-20', 'pb.remote.weather:here', 'pb.remote.ring:days'];

test('clearing the cache removes only cached Google data and leaves everything else as it was', async () => {
  await AsyncStorage.multiSet([...mustKeep, ...caches.map((key): [string, string] => [key, '{"data":1,"at":1}'])]);
  await clearCache();
  expect(await AsyncStorage.multiGet([...mustKeep.map(([key]) => key), ...caches])).toEqual([...mustKeep, ...caches.map((key) => [key, null])]);
  expect(await storageUsed()).toMatchObject({ cache: 0 });
});

test('after a clear the old copies are gone from memory and open screens load again', async () => {
  let server = 'old';
  const close = mount('open', async () => server, 1e9);
  await refreshRemote('closed', async () => 'old');
  await settle();
  server = 'new';
  await clearCache();
  expect([peek('open').data, peek('closed').data]).toEqual(['new', null]);
  close();
});

const gate = () => {
  let open = () => {};
  const shut = new Promise<void>((r) => (open = r));
  return { shut, open };
};

test('a load that lands while the cache is being cleared does not keep data from before the clear', async () => {
  await AsyncStorage.setItem('pb.remote.other', '{"data":1,"at":1}');
  let server = 'old';
  const fetching = gate();
  let first = true;
  const loading = refreshRemote('landing', async () => {
    const read = server;
    if (first) {
      first = false;
      await fetching.shut;
    }
    return read;
  });
  await settle();
  const remove = jest.mocked(AsyncStorage.multiRemove).getMockImplementation()!;
  const removing = gate();
  jest.spyOn(AsyncStorage, 'multiRemove').mockImplementationOnce(async (keys) => {
    await removing.shut;
    return remove(keys);
  });
  const clearing = clearCache();
  await settle();
  server = 'new';
  fetching.open();
  await settle();
  removing.open();
  await Promise.all([clearing, loading]);
  await settle();
  expect([peek('landing').data, JSON.parse((await AsyncStorage.getItem('pb.remote.landing')) ?? '{}').data]).toEqual(['new', 'new']);
});

test('a saved copy read just before the clear is not shown again while offline', async () => {
  await AsyncStorage.setItem('pb.remote.late', JSON.stringify({ data: 'old', at: 1 }));
  const reading = gate();
  const read = jest.mocked(AsyncStorage.getItem).getMockImplementation()!;
  jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(async (key) => {
    const value = await read(key);
    await reading.shut;
    return value;
  });
  const close = mount('late', async () => {
    throw new TypeError('Network request failed');
  }, 1e9);
  await settle();
  const clearing = clearCache();
  await settle();
  reading.open();
  await clearing;
  await settle();
  expect(peek('late')).toMatchObject({ data: null, error: 'no connection' });
  close();
});

test('an entry waiting in the outbox survives a clear and is sent afterwards', async () => {
  seed(demo);
  demo.offline = false;
  demo.addBook('book', { log: [['date', 'start', 'end', 'mins', 'activity', 'category', 'notes', 'logged_at', 'source', 'tz']] });
  const payload: DayLogPayload = { date: '2026-12-06', start: '13:00', end: '13:30', mins: 30, activity: 'Walk', category: '', notes: '', loggedAt: '2026-12-06 13:30', tz: 'UTC' };
  const waiting: OutboxItem<DayLogPayload> = { id: 'walk', kind: 'dayLog', payload, createdAt: 0, attempts: 1, error: 'no connection' };
  await AsyncStorage.setItem('pb.outbox', JSON.stringify([waiting]));
  await refreshRemote(dayLogKey('book'), () => loadDayLog('book'));
  await clearCache();
  const box = createOutbox({
    load: async () => JSON.parse((await AsyncStorage.getItem('pb.outbox')) ?? '[]'),
    save: (items) => AsyncStorage.setItem('pb.outbox', JSON.stringify(items)),
    newId: () => 'new',
    now: () => 0,
  });
  box.start({ dayLog: sendDayLog }, () => ({ links: { dayLog: 'book' } }) as Settings);
  await box.flush();
  expect(demo.rows('book', 'log').map((r) => r[4])).toEqual(['activity', 'Walk']);
  expect(JSON.parse((await AsyncStorage.getItem('pb.outbox'))!)).toEqual([]);
  expect(peek(dayLogKey('book')).data).toHaveLength(1);
});
