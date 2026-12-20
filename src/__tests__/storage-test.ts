import AsyncStorage from '@react-native-async-storage/async-storage';
import { demoIds } from '../demo/ids';
import { store } from '../storage';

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

test('a saved briefs link wins over the build setting', async () => {
  await AsyncStorage.setItem('pb.settings', JSON.stringify({ links: { briefs: 'saved-briefs' } }));
  expect((await store.loadSettings()).links.briefs).toBe('saved-briefs');
});
