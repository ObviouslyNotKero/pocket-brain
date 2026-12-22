import { useMemo } from 'react';
import { Forecast, Place, forecastUrl, parseForecasts, placeId, Seen } from './logic';
import { Here, keepSeen, WeatherState, useWeatherState } from './store';
import { Remote, useRemote } from '../../lib/remote';

export async function fetchForecasts(places: Place[]): Promise<(Forecast | null)[]> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(forecastUrl(places), { signal: ctl.signal });
    if (!res.ok) throw new Error("the weather service isn't working. Try again later");
    const list = parseForecasts(await res.json());
    if (list.length !== places.length || list.every((f) => f == null)) throw new Error('weather service sent something unexpected');
    return list;
  } finally {
    clearTimeout(timer);
  }
}

const hereAsPlace = (here: Here): Place => ({ id: 'here', name: here.name, lat: here.lat, lon: here.lon });

export type Row = { place: Place; forecast: Forecast | null };

type Rows = { here: (Row & { here: Here }) | null; saved: Row[]; since: number | null };

export function rowsFor(here: Here | null, places: Place[], data: (Forecast | null)[] | null, seen: Record<string, Seen>): Rows {
  const old: Seen[] = [];
  const pick = (id: string, i: number): { forecast: Forecast | null; name?: string } => {
    const fresh = data?.[i];
    if (fresh || !seen[id]) return { forecast: fresh ?? null };
    old.push(seen[id]);
    return seen[id];
  };
  const own = here && pick('here', 0);
  const offset = here ? 1 : 0;
  const saved = places.map((place, i) => ({ place, forecast: pick(place.id, i + offset).forecast }));
  return {
    here: here && own ? { here: { ...here, name: own.name ?? here.name }, place: hereAsPlace(here), forecast: own.forecast } : null,
    saved,
    since: old.length > 0 ? Math.min(...old.map((s) => s.at)) : null,
  };
}

export type Weather = Rows & {
  state: WeatherState;
  remote: Remote<(Forecast | null)[]> & { refresh: () => Promise<void> };
};

export function useWeather(): Weather {
  const state = useWeatherState();
  const { here, places, loaded, seen } = state;
  const wanted = useMemo<Place[]>(() => [...(here ? [hereAsPlace(here)] : []), ...places], [here, places]);
  const key = loaded && wanted.length ? `weather:${wanted.map((p) => placeId(p.lat, p.lon)).join('|')}` : null;
  const load = async () => {
    const list = await fetchForecasts(wanted);
    keepSeen(wanted, list);
    return list;
  };
  const remote = useRemote(key, load, 15 * 60 * 1000);
  return { state, ...rowsFor(here, places, remote.data, seen), remote };
}
