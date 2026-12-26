export type Place = { id: string; name: string; lat: number; lon: number };

export type Hour = { time: string; temp: number; rain: number | null; wet?: number | null; snow?: boolean; wind?: number | null; cloud?: number | null; isDay?: boolean };

export type Forecast = {
  tz: string;
  offset: number;
  temp: number;
  code: number;
  isDay: boolean;
  high: number | null;
  low: number | null;
  rain: number | null;
  wind?: number | null;
  cloud?: number | null;
  today: string;
  hours: Hour[];
};

export type Seen = { forecast: Forecast; at: number; name: string; spot: string };

export type Kind = 'clear' | 'partly' | 'cloud' | 'fog' | 'drizzle' | 'rain' | 'snow' | 'storm';

export type Sky = { label: string; kind: Kind };

export const maxPlaces = 8;

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const placeId = (lat: number, lon: number) => `${round2(lat).toFixed(2)},${round2(lon).toFixed(2)}`;

export const makePlace = (name: string, lat: number, lon: number): Place => ({
  id: placeId(lat, lon),
  name: name.trim() || 'Saved place',
  lat: round2(lat),
  lon: round2(lon),
});

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

export function cleanPlaces(raw: unknown): Place[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object' || !finite(p.lat) || !finite(p.lon) || Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) continue;
    const place = makePlace(typeof p.name === 'string' ? p.name : '', p.lat, p.lon);
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    out.push(place);
    if (out.length === maxPlaces) break;
  }
  return out;
}

export type Added = { list: Place[]; result: 'added' | 'duplicate' | 'full' };

export function addPlace(list: Place[], place: Place): Added {
  if (list.some((p) => p.id === place.id)) return { list, result: 'duplicate' };
  if (list.length >= maxPlaces) return { list, result: 'full' };
  return { list: [...list, place], result: 'added' };
}

export function mainPlace<T extends { id: string }>(here: T | null, saved: T[], chosen: string | null): T | null {
  return saved.find((p) => p.id === chosen) ?? here ?? saved[0] ?? null;
}

export const removePlace = (list: Place[], id: string) => list.filter((p) => p.id !== id);

export function parseSearch(json: unknown): Place[] {
  const results = (json as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return [];
  const out: Place[] = [];
  const seen = new Set<string>();
  for (const r of results) {
    if (!r || !text(r.name) || !finite(r.latitude) || !finite(r.longitude)) continue;
    const place = makePlace(r.name, r.latitude, r.longitude);
    if (seen.has(place.id)) continue;
    seen.add(place.id);
    out.push(place);
  }
  return out;
}

export function describeResult(r: unknown): string {
  const x = r as { admin1?: unknown; country?: unknown } | null;
  return [x?.admin1, x?.country].filter(text).join(', ');
}

export function parseSearchDetails(json: unknown): { place: Place; where: string }[] {
  const results = (json as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return [];
  const places = parseSearch({ results });
  const out: { place: Place; where: string }[] = [];
  for (const r of results) {
    if (!r || !finite(r.latitude) || !finite(r.longitude)) continue;
    const place = places.find((p) => p.id === placeId(r.latitude, r.longitude));
    if (place && !out.some((o) => o.place.id === place.id)) out.push({ place, where: describeResult(r) });
  }
  return out;
}

const number = (v: unknown) => (finite(v) ? v : null);
const snowy = (code: unknown) => finite(code) && skies[code]?.[1] === 'snow';

const percent = (v: unknown) => (finite(v) ? Math.min(100, Math.max(0, Math.round(v))) : null);

function parseOne(raw: any): Forecast | null {
  const cur = raw?.current;
  if (!cur || !finite(cur.temperature_2m) || !finite(cur.weather_code)) return null;
  const offset = finite(raw.utc_offset_seconds) ? raw.utc_offset_seconds : 0;
  const times: unknown[] = Array.isArray(raw.hourly?.time) ? raw.hourly.time : [];
  const temps: unknown[] = Array.isArray(raw.hourly?.temperature_2m) ? raw.hourly.temperature_2m : [];
  const rains: unknown[] = Array.isArray(raw.hourly?.precipitation_probability) ? raw.hourly.precipitation_probability : [];
  const hourly = (key: string, i: number): unknown => (Array.isArray(raw.hourly?.[key]) ? raw.hourly[key][i] : null);
  const hours: Hour[] = [];
  times.forEach((t, i) => {
    const temp = temps[i];
    if (text(t) && finite(temp)) {
      hours.push({
        time: t,
        temp,
        rain: percent(rains[i]),
        wet: number(hourly('precipitation', i)),
        snow: snowy(hourly('weather_code', i)),
        wind: number(hourly('wind_speed_10m', i)),
        cloud: percent(hourly('cloud_cover', i)),
        isDay: hourly('is_day', i) !== 0,
      });
    }
  });
  const days: unknown[] = Array.isArray(raw.daily?.time) ? raw.daily.time : [];
  const localNow = text(cur.time) ? cur.time.slice(0, 10) : '';
  const at = Math.max(0, days.indexOf(localNow));
  const pick = (key: string) => {
    const list = raw.daily?.[key];
    return Array.isArray(list) && finite(list[at]) ? list[at] : null;
  };
  return {
    tz: text(raw.timezone) ? raw.timezone : 'UTC',
    offset,
    temp: cur.temperature_2m,
    code: cur.weather_code,
    isDay: cur.is_day !== 0,
    high: pick('temperature_2m_max'),
    low: pick('temperature_2m_min'),
    rain: percent(pick('precipitation_probability_max')),
    wind: number(cur.wind_speed_10m),
    cloud: percent(cur.cloud_cover),
    today: text(days[at]) ? days[at] : localNow,
    hours,
  };
}

export function parseForecasts(json: unknown): (Forecast | null)[] {
  const list = Array.isArray(json) ? json : [json];
  return list.map((raw) => {
    try {
      return parseOne(raw);
    } catch {
      return null;
    }
  });
}

export const forecastUrl = (places: Place[]) => {
  const lat = places.map((p) => round2(p.lat)).join(',');
  const lon = places.map((p) => round2(p.lon)).join(',');
  return (
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    '&current=temperature_2m,weather_code,is_day,wind_speed_10m,cloud_cover' +
    '&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
    '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,cloud_cover,is_day&forecast_days=3&timezone=auto'
  );
};

export const searchUrl = (name: string) =>
  `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name.trim())}&count=6&language=en&format=json`;

const skies: Record<number, [string, Kind]> = {
  0: ['Clear', 'clear'],
  1: ['Mostly clear', 'clear'],
  2: ['Partly cloudy', 'partly'],
  3: ['Cloudy', 'cloud'],
  45: ['Fog', 'fog'],
  48: ['Freezing fog', 'fog'],
  51: ['Light drizzle', 'drizzle'],
  53: ['Drizzle', 'drizzle'],
  55: ['Heavy drizzle', 'drizzle'],
  56: ['Freezing drizzle', 'drizzle'],
  57: ['Freezing drizzle', 'drizzle'],
  61: ['Light rain', 'rain'],
  63: ['Rain', 'rain'],
  65: ['Heavy rain', 'rain'],
  66: ['Freezing rain', 'rain'],
  67: ['Freezing rain', 'rain'],
  71: ['Light snow', 'snow'],
  73: ['Snow', 'snow'],
  75: ['Heavy snow', 'snow'],
  77: ['Snow grains', 'snow'],
  80: ['Light showers', 'rain'],
  81: ['Showers', 'rain'],
  82: ['Heavy showers', 'rain'],
  85: ['Snow showers', 'snow'],
  86: ['Heavy snow showers', 'snow'],
  95: ['Thunderstorm', 'storm'],
  96: ['Thunderstorm, hail', 'storm'],
  99: ['Thunderstorm, hail', 'storm'],
};

export function skyFor(code: number, isDay: boolean): Sky {
  const hit = skies[code];
  if (!hit) return { label: 'Unknown', kind: 'cloud' };
  const [label, kind] = hit;
  if (!isDay && code === 1) return { label: 'Mostly clear', kind };
  if (!isDay && code === 0) return { label: 'Clear night', kind };
  return { label, kind };
}

export const degrees = (n: number | null) => (n == null ? '–' : `${Math.round(n)}°`);

export const rainWords = (p: number | null) => (p == null ? null : `Rain ${p}%`);

const p2 = (n: number) => String(n).padStart(2, '0');

export function localStamp(f: Pick<Forecast, 'offset'>, now: Date): string {
  const d = new Date(now.getTime() + f.offset * 1000);
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}T${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

export function nextHours(f: Forecast, now: Date, count = 12): Hour[] {
  const from = `${localStamp(f, now).slice(0, 13)}:00`;
  const start = f.hours.findIndex((h) => h.time >= from);
  return start < 0 ? [] : f.hours.slice(start, start + count);
}

export const hourLabel = (h: Hour) => h.time.slice(11, 16);

export function localClock(f: Forecast, now: Date): string {
  return localStamp(f, now).slice(11, 16);
}

export function differsFromDevice(f: Forecast, now: Date): boolean {
  return f.offset !== -now.getTimezoneOffset() * 60;
}

export function ageWords(at: number, now: Date): string {
  const mins = Math.floor((now.getTime() - at) / 60000);
  if (mins < 1) return 'Updated just now';
  if (mins < 60) return `Updated ${mins} min ago`;
  const hours = Math.floor(mins / 60);
  const [n, unit] = hours < 24 ? [hours, 'hour'] : [Math.floor(hours / 24), 'day'];
  return `Updated ${n} ${unit}${n === 1 ? '' : 's'} ago`;
}
