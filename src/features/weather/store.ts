import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useSyncExternalStore } from 'react';
import { AppState, Linking } from 'react-native';
import { addPlace, cleanPlaces, Forecast, makePlace, Place, placeId, removePlace, round2, Seen } from './logic';
import { isRange, nextRange, Range } from './strip';

const keys = { places: 'pb.weather.places', here: 'pb.weather.here', seen: 'pb.weather.seen', chosen: 'pb.weather.chosen', range: 'pb.weather.range' };

export type Access = 'checking' | 'undetermined' | 'granted' | 'denied' | 'blocked';

export type Here = { lat: number; lon: number; name: string };

export type WeatherState = { loaded: boolean; places: Place[]; here: Here | null; seen: Record<string, Seen>; chosen: string | null; range: Range; access: Access; locating: boolean; failed: boolean };

let state: WeatherState = { loaded: false, places: [], here: null, seen: {}, chosen: null, range: 'long', access: 'checking', locating: false, failed: false };
const listeners = new Set<() => void>();
const change = (next: Partial<WeatherState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export const current = () => state;

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

const readJson = async (key: string): Promise<unknown> => {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const cleanHere = (raw: any): Here | null =>
  raw && typeof raw.lat === 'number' && typeof raw.lon === 'number' && Number.isFinite(raw.lat) && Number.isFinite(raw.lon)
    ? { lat: round2(raw.lat), lon: round2(raw.lon), name: typeof raw.name === 'string' && raw.name ? raw.name : 'Here' }
    : null;

const putSeen = (seen: Record<string, Seen>) => {
  change({ seen });
  AsyncStorage.setItem(keys.seen, JSON.stringify(seen)).catch(() => {});
};

export function keepSeen(places: Place[], list: (Forecast | null)[]) {
  const at = Date.now();
  const rows = places.flatMap((p, i): [string, Seen][] => {
    const forecast = list[i];
    const row = forecast ? { forecast, at, name: p.name, spot: placeId(p.lat, p.lon) } : state.seen[p.id];
    return row ? [[p.id, row]] : [];
  });
  putSeen(Object.fromEntries(rows));
}

function nameSeen() {
  const { here, seen } = state;
  if (here && seen.here?.spot === placeId(here.lat, here.lon) && seen.here.name !== here.name) putSeen({ ...seen, here: { ...seen.here, name: here.name } });
}

const accessOf = (r: Location.LocationPermissionResponse): Access => (r.granted ? 'granted' : r.canAskAgain ? (r.status === 'undetermined' ? 'undetermined' : 'denied') : 'blocked');

const within = <T>(p: Promise<T>, ms: number) =>
  new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });

async function nameFor(lat: number, lon: number, previous: Here | null): Promise<string> {
  if (previous && previous.lat === lat && previous.lon === lon && previous.name !== 'Here') return previous.name;
  try {
    const [hit] = await within(Location.reverseGeocodeAsync({ latitude: lat, longitude: lon }), 8000);
    return hit?.city || hit?.subregion || hit?.district || hit?.region || 'Here';
  } catch {
    return 'Here';
  }
}

async function applyFix(latitude: number, longitude: number) {
  const lat = round2(latitude);
  const lon = round2(longitude);
  if (state.here && state.here.lat === lat && state.here.lon === lon && state.here.name !== 'Here') return;
  const here: Here = { lat, lon, name: state.here && state.here.lat === lat && state.here.lon === lon ? state.here.name : 'Here' };
  nameSeen();
  change({ here, failed: false });
  AsyncStorage.setItem(keys.here, JSON.stringify(here)).catch(() => {});
  const name = await nameFor(lat, lon, here);
  if (name !== here.name && state.here?.lat === lat && state.here.lon === lon) {
    const named = { ...here, name };
    change({ here: named });
    AsyncStorage.setItem(keys.here, JSON.stringify(named)).catch(() => {});
  }
}

const stale = 10 * 60 * 1000;
let locatedAt = 0;

async function locate() {
  if (state.locating) return;
  locatedAt = Date.now();
  change({ locating: true });
  try {
    const last = await Location.getLastKnownPositionAsync().catch(() => null);
    if (last) await applyFix(last.coords.latitude, last.coords.longitude);
    try {
      const now = await within(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }), 15000);
      await applyFix(now.coords.latitude, now.coords.longitude);
    } catch {
      if (!last && !state.here) change({ failed: true });
    }
  } finally {
    change({ locating: false });
  }
}

export async function relocate(force = false) {
  if (!state.loaded || (!force && Date.now() - locatedAt < stale)) return;
  try {
    const access = accessOf(await Location.getForegroundPermissionsAsync());
    change({ access });
    if (access === 'granted') await locate();
  } catch {
    change({ failed: !state.here });
  }
}

let started: Promise<void> | null = null;

export function start(): Promise<void> {
  started ??= (async () => {
    const [places, here, seen, chosen, range] = await Promise.all([readJson(keys.places), readJson(keys.here), readJson(keys.seen), readJson(keys.chosen), readJson(keys.range)]);
    change({ loaded: true, places: cleanPlaces(places), here: cleanHere(here), seen: (seen ?? {}) as Record<string, Seen>, chosen: typeof chosen === 'string' ? chosen : null, range: isRange(range) ? range : 'long' });
    try {
      const access = accessOf(await Location.getForegroundPermissionsAsync());
      change({ access });
      if (access === 'granted') await locate();
    } catch {
      change({ access: 'undetermined' });
    }
  })();
  return started;
}

export async function locateMe() {
  if (state.access === 'blocked') {
    Linking.openSettings().catch(() => {});
    return;
  }
  try {
    const access = accessOf(await Location.requestForegroundPermissionsAsync());
    change({ access });
    if (access === 'granted') await locate();
  } catch {
    change({ failed: true });
  }
}

export const openSettings = () => Linking.openSettings().catch(() => {});

export async function savePlace(name: string, lat: number, lon: number) {
  await start();
  const { list, result } = addPlace(state.places, makePlace(name, lat, lon));
  if (result === 'added') {
    change({ places: list });
    await AsyncStorage.setItem(keys.places, JSON.stringify(list)).catch(() => {});
  }
  return result;
}

export function choosePlace(id: string) {
  change({ chosen: id });
  AsyncStorage.setItem(keys.chosen, JSON.stringify(id)).catch(() => {});
}

export function turnRange() {
  const range = nextRange(state.range);
  change({ range });
  AsyncStorage.setItem(keys.range, JSON.stringify(range)).catch(() => {});
}

export async function dropPlace(id: string) {
  const list = removePlace(state.places, id);
  change({ places: list });
  await AsyncStorage.setItem(keys.places, JSON.stringify(list)).catch(() => {});
}

export function useWeatherState(): WeatherState {
  useEffect(() => {
    start();
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') relocate();
    });
    return () => sub.remove();
  }, []);
  return useSyncExternalStore(subscribe, current, current);
}
