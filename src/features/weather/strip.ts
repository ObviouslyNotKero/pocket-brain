import { weather } from '../../theme';
import { degrees, Forecast, Hour, hourLabel, skyFor } from './logic';

export type Range = 'short' | 'medium' | 'long';

export const ranges: Record<Range, number> = { short: 7, medium: 15, long: 46 };

const order: Range[] = ['short', 'medium', 'long'];

export const isRange = (v: unknown): v is Range => order.includes(v as Range);

export const nextRange = (r: Range): Range => order[(order.indexOf(r) + 1) % order.length];

const beaufort = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
const winds = ['Calm', 'Light air', 'Light breeze', 'Gentle breeze', 'Moderate breeze', 'Fresh breeze', 'Strong breeze', 'Near gale', 'Gale', 'Strong gale', 'Storm', 'Violent storm', 'Hurricane'];

type Maybe = number | null | undefined;

export const windLevel = (kmh: Maybe) => beaufort.filter((from) => (kmh ?? 0) >= from).length;

export const windWords = (kmh: Maybe) => (kmh == null ? null : winds[windLevel(kmh)]);

export const rainMarks = (mm: Maybe) => [0.1, 2.5, 7.6].filter((from) => (mm ?? 0) >= from).length;

const wetKinds = ['drizzle', 'rain', 'snow', 'storm'];

export function wetWords(code: number): string {
  const sky = skyFor(code, true);
  return wetKinds.includes(sky.kind) ? sky.label : 'Dry';
}

export function skyWords(f: Pick<Forecast, 'code' | 'isDay' | 'cloud'>): string {
  const sky = skyFor(f.code, f.isDay);
  if (sky.kind === 'fog' || f.cloud == null) return sky.label;
  if (f.cloud < 20) return 'Clear';
  if (f.cloud < 60) return 'Partly cloudy';
  return f.cloud < 90 ? 'Cloudy' : 'Overcast';
}

export function small(words: string): { text: string; size: number } {
  const text = words.toLowerCase().replace('snow showers', 'snow').replace('thunderstorm, hail', 'hailstorm');
  return { text, size: Math.min(9.5, (9.5 * 13.5) / text.length) };
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function mix(a: string, b: string, t: number): string {
  const to = channels(b);
  return `#${channels(a)
    .map((v, i) => Math.round(v + (to[i] - v) * t).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`;
}

export function tempColor(temp: number): string {
  const stops = weather.temps;
  const next = stops.findIndex(([at]) => temp <= at);
  if (next === 0) return stops[0][1];
  if (next < 0) return stops[stops.length - 1][1];
  const [low, from] = stops[next - 1];
  const [high, to] = stops[next];
  return mix(from, to, (temp - low) / (high - low));
}

export function skyColor(isDay: boolean | undefined, cloud: Maybe): string {
  const { clear, cloudy } = isDay === false ? weather.night : weather.day;
  return mix(clear, cloudy, Math.min(1, Math.max(0, (cloud ?? 100) / 100)));
}

export type Label = { i: number; text: string };

export function labels(hours: Hour[], most = 4): Label[] {
  const temps = hours.map((h) => Math.round(h.temp));
  const runs: { from: number; to: number; temp: number }[] = [];
  temps.forEach((temp, i) => {
    const last = runs[runs.length - 1];
    if (last?.temp === temp) last.to = i;
    else runs.push({ from: i, to: i, temp });
  });
  const mean = temps.reduce((a, b) => a + b, 0) / temps.length;
  const gap = Math.max(2, Math.ceil(hours.length / 5));
  const turns = runs
    .filter((r, k) => {
      if (k === 0) return false;
      const up = r.temp > runs[k - 1].temp;
      const next = runs[k + 1];
      return !next || next.temp > r.temp !== up;
    })
    .map((r) => ({ edge: r.to === hours.length - 1 ? 1 : 0, i: Math.floor((r.from + r.to) / 2), temp: r.temp }))
    .filter((r) => r.i > 1)
    .sort((a, b) => a.edge - b.edge || Math.abs(b.temp - mean) - Math.abs(a.temp - mean));
  const kept: typeof turns = [];
  for (const t of turns) if (kept.length < most && kept.every((k) => Math.abs(k.i - t.i) >= gap)) kept.push(t);
  return kept.sort((a, b) => a.i - b.i).map(({ i, temp }) => ({ i, text: degrees(temp) }));
}

const every: Record<Range, number> = { short: 3, medium: 6, long: 24 };
const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function marks(hours: Hour[], range: Range): Label[] {
  return hours.flatMap((h, i) => {
    const hour = Number(h.time.slice(11, 13));
    if (i === 0 || hour % every[range] !== 0) return [];
    return [{ i, text: hour === 0 ? days[new Date(`${h.time.slice(0, 10)}T00:00:00Z`).getUTCDay()] : String(hour) }];
  });
}

export function summary(hours: Hour[]): string {
  const temps = hours.map((h) => h.temp);
  const wet = hours.find((h) => rainMarks(h.wet) > 0);
  return `Next ${hours.length} ${hours.length === 1 ? 'hour' : 'hours'}. High ${degrees(Math.max(...temps))}, low ${degrees(Math.min(...temps))}. ${wet ? `Rain or snow from ${hourLabel(wet)}.` : 'No rain.'}`;
}
