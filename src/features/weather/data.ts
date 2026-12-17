import { useMemo } from 'react';
import { Forecast, Place, forecastUrl, parseForecasts, placeId } from './logic';
import { Here, WeatherState, useWeatherState } from './store';
import { Remote, useRemote } from '../../lib/remote';

export async function fetchForecasts(places: Place[]): Promise<(Forecast | null)[]> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const res = await fetch(forecastUrl(places), { signal: ctl.signal });
    if (!res.ok) throw new Error(`weather service said ${res.status}`);
    const list = parseForecasts(await res.json());
    if (list.length !== places.length || list.every((f) => f == null)) throw new Error('weather service sent something unexpected');
    return list;
  } finally {
    clearTimeout(timer);
  }
}

export type Row = { place: Place; forecast: Forecast | null };

export type Weather = {
  state: WeatherState;
  here: (Row & { here: Here }) | null;
  saved: Row[];
  remote: Remote<(Forecast | null)[]> & { refresh: () => Promise<void> };
};

export function useWeather(): Weather {
  const state = useWeatherState();
  const { here, places, loaded } = state;
  const wanted = useMemo<Place[]>(() => [...(here ? [{ id: 'here', name: here.name, lat: here.lat, lon: here.lon }] : []), ...places], [here, places]);
  const key = loaded && wanted.length ? `weather:${wanted.map((p) => placeId(p.lat, p.lon)).join('|')}` : null;
  const remote = useRemote(key, () => fetchForecasts(wanted), 15 * 60 * 1000);
  const data = remote.data;
  const offset = here ? 1 : 0;
  return {
    state,
    here: here ? { here, place: wanted[0], forecast: data?.[0] ?? null } : null,
    saved: places.map((place, i) => ({ place, forecast: data?.[i + offset] ?? null })),
    remote,
  };
}
