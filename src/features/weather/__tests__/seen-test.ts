import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { rowsFor } from '../data';
import { ageWords, Forecast, makePlace } from '../logic';

const forecast = (temp: number): Forecast => ({ tz: 'UTC', offset: 0, temp, code: 0, isDay: true, high: null, low: null, rain: null, today: '2026-12-18', hours: [] });
const at = (lat: number) => ({ coords: { latitude: lat, longitude: 5 } }) as Location.LocationObject;
const here = { name: 'Oldtown', lat: 10, lon: 5 };
const city = makePlace('Port', 40, 20);

const open = async () => {
  let store!: typeof import('../store');
  await jest.isolateModulesAsync(async () => {
    jest.doMock('expo-location', () => ({
      Accuracy: { Low: 2 },
      getForegroundPermissionsAsync: async () => ({ granted: true }),
      getLastKnownPositionAsync: async () => null,
      getCurrentPositionAsync: async () => at(position),
      reverseGeocodeAsync: async () => {
        throw new Error('offline');
      },
    }));
    store = jest.requireActual('../store');
  });
  await store.start();
  return store;
};
let position = 10;

test('after a move while offline the last forecast stays, under the name it was for, across restarts', async () => {
  await AsyncStorage.setItem('pb.weather.here', JSON.stringify(here));
  await AsyncStorage.setItem('pb.weather.places', JSON.stringify([city]));
  position = 10;
  const first = await open();
  first.keepSeen([{ id: 'here', ...here }, city], [forecast(7), forecast(21)]);
  position = 10.01;
  await first.relocate(true);
  for (const store of [first, await open()]) {
    const { here: now, places, seen } = store.current();
    expect(now).toMatchObject({ lat: 10.01, name: 'Here' });
    const rows = rowsFor(now, places, null, seen);
    expect(rows.here).toMatchObject({ here: { name: 'Oldtown' }, forecast: { temp: 7 } });
    expect(rows.saved).toMatchObject([{ place: { name: 'Port' }, forecast: { temp: 21 } }]);
    expect(rows.since).toEqual(expect.any(Number));
    const fresh = rowsFor(now, places, [forecast(8), forecast(22)], seen);
    expect([fresh.here?.here.name, fresh.here?.forecast?.temp, fresh.saved[0].forecast?.temp, fresh.since]).toEqual(['Here', 8, 22, null]);
  }
});

test('a place never loaded has no forecast and no age', () => {
  expect(rowsFor(here, [city], null, {})).toMatchObject({ here: { forecast: null }, saved: [{ forecast: null }], since: null });
});

test('the age reads in plain words', () => {
  const now = new Date(2026, 11, 18, 12);
  const ago = (mins: number) => ageWords(now.getTime() - mins * 60000, now);
  expect([-1, 0, 5, 59, 60, 119, 1440, 2880].map(ago)).toEqual([
    'Updated just now',
    'Updated just now',
    'Updated 5 min ago',
    'Updated 59 min ago',
    'Updated 1 hour ago',
    'Updated 1 hour ago',
    'Updated 1 day ago',
    'Updated 2 days ago',
  ]);
});
