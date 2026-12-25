import { addDays } from '../../dates';
import { duration } from '../../words';
import { Metric, RingDay } from './types';

export const daysShown = 7;

const problems = {
  token: 'Ultrahuman did not accept the token. Paste a new one in Settings',
  access: 'this token has no access to ring data. Check it in the Ultrahuman developer portal',
  busy: 'Ultrahuman got too many requests. Try again in a few minutes',
  offline: 'no connection',
  down: 'Ultrahuman is not working right now. Try again later',
  refused: 'Ultrahuman did not accept the request. Check the token in Settings',
  odd: 'Ultrahuman sent something the app could not read',
  storage: 'the token could not be read on this phone. Paste it again in Settings',
  none: 'there is no token yet. Paste one in Settings',
};

export type ProblemKind = keyof typeof problems;

export class RingError extends Error {
  constructor(readonly kind: ProblemKind) {
    super(problems[kind]);
  }
}

export function problemFor(status: number): ProblemKind {
  if (status === 401) return 'token';
  if (status === 403 || status === 404) return 'access';
  if (status === 429) return 'busy';
  return status >= 500 ? 'down' : 'refused';
}

export function cleanToken(text: string): string | null {
  const token = text
    .trim()
    .replace(/^authorization:\s*/i, '')
    .replace(/^["']|["']$/g, '')
    .replace(/^bearer\s+/i, '')
    .replace(/\s+/g, '');
  return /^[\x21-\x7e]{16,4096}$/.test(token) && !/^https?:/i.test(token) ? token : null;
}

export function metricsUrl(now: Date): string {
  const end = Math.floor(now.getTime() / 1000);
  const first = addDays(now, 1 - daysShown);
  first.setHours(0, 0, 0, 0);
  const start = Math.max(Math.floor(first.getTime() / 1000), end - daysShown * 86400);
  return `https://partner.ultrahuman.com/api/v1/partner/daily_metrics?start_epoch=${start}&end_epoch=${end}`;
}

type Loose = Record<string, unknown>;

const isLoose = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const listOf = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

const toNumber = (v: unknown): number | null => {
  const n = typeof v === 'string' && v.trim() ? Number(v.replace(/,/g, '')) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

const within = (n: number | null, min: number, max: number) => (n != null && n >= min && n <= max ? n : null);
const round = (n: number | null, places = 0) => (n == null ? null : Math.round(n * 10 ** places) / 10 ** places);
const unitOf = (o: Loose) => (typeof o.unit === 'string' ? o.unit.trim().toLowerCase() : '');
const isFahrenheit = (o: Loose) => /^°?\s*f(ahrenheit)?$/.test(unitOf(o));

function minutes(o: Loose): number | null {
  const n = toNumber(o.value);
  if (n == null) return null;
  const unit = unitOf(o);
  if (/^m(in(ute)?s?)?$/.test(unit)) return n;
  if (/^h(((ou)?r)s?)?$/.test(unit)) return n * 60;
  return n / 60;
}

function meanTemp(o: Loose): number | null {
  const readings = listOf(o.values)
    .map((v) => toNumber(isLoose(v) ? v.value : v))
    .map((n) => (n != null && isFahrenheit(o) ? ((n - 32) * 5) / 9 : n))
    .filter((n): n is number => within(n, 10, 50) != null);
  return readings.length ? readings.reduce((a, b) => a + b, 0) / readings.length : null;
}

function parseDay(date: string, entries: unknown): RingDay | null {
  const found = new Map<string, Loose>();
  for (const entry of listOf(entries)) {
    if (!isLoose(entry) || typeof entry.type !== 'string' || !isLoose(entry.object)) continue;
    const name = entry.type.trim().toLowerCase();
    if (!found.has(name)) found.set(name, entry.object);
  }
  const get = (name: string): Loose => found.get(name) ?? {};
  const sleep = get('sleep');
  const details = isLoose(sleep.details) ? sleep.details : {};
  const total = listOf(details.quick_metrics).find((m): m is Loose => isLoose(m) && m.type === 'total_sleep');
  const deviation = get('temperature_deviation');
  const change = toNumber(deviation.value);
  const values: Record<Metric, number | null> = {
    sleepMinutes: round(within(total ? minutes(total) : null, 1, 1440)),
    sleepScore: round(within(toNumber(sleep.score), 0, 100)),
    recoveryScore: round(within(toNumber(get('recovery_index').value), 0, 100)),
    hrvMs: round(within(toNumber(get('avg_sleep_hrv').value), 1, 400)),
    restingHeartRateBpm: round(within(toNumber(get('sleep_rhr').value), 20, 250)),
    skinTempC: round(meanTemp(get('temp')), 1),
    skinTempDeviationC: round(within(change != null && isFahrenheit(deviation) ? (change * 5) / 9 : change, -15, 15), 1),
    steps: round(within(toNumber(get('steps').total), 0, 200000)),
  };
  return Object.values(values).some((v) => v != null) ? { date, source: 'ultrahuman-api', ...values } : null;
}

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

export function parseDays(json: unknown): RingDay[] {
  const data = isLoose(json) ? json.data : null;
  if (!isLoose(data) || !('metrics' in data)) throw new RingError('odd');
  if (!isLoose(data.metrics)) return [];
  return Object.entries(data.metrics)
    .filter(([date]) => isDate(date))
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([date, entries]) => parseDay(date, entries))
    .filter((d): d is RingDay => d != null)
    .slice(-daysShown);
}

const nightly: Metric[] = ['recoveryScore', 'sleepMinutes', 'sleepScore', 'hrvMs', 'restingHeartRateBpm'];

export const hasNight = (day: RingDay) => nightly.some((m) => day[m] != null);

export const latestDay = (days: RingDay[]): RingDay | null => [...days].reverse().find(hasNight) ?? days.at(-1) ?? null;

export const trend = (days: RingDay[], day: RingDay, metric: Metric): number[] =>
  day[metric] == null ? [] : days.filter((d) => d.date <= day.date).flatMap((d) => d[metric] ?? []);

type Step = 'higher' | 'lower' | 'same';

export function compare(days: RingDay[], day: RingDay, metric: Metric, notable: (usual: number) => number): Step | null {
  const value = day[metric];
  const others = days.filter((d) => d.date < day.date).flatMap((d) => d[metric] ?? []);
  if (value == null || others.length < 3) return null;
  const usual = others.reduce((a, b) => a + b, 0) / others.length;
  if (Math.abs(value - usual) < notable(usual)) return 'same';
  return value > usual ? 'higher' : 'lower';
}

export function recoveryWords(days: RingDay[], day: RingDay): string {
  if (day.recoveryScore == null) return 'No recovery score yet';
  const step = compare(days, day, 'recoveryScore', () => 5);
  return step ? `Recovery ${{ higher: 'higher than usual', lower: 'lower than usual', same: 'about usual' }[step]}` : 'Recovery';
}

const joined = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);

export function summary(days: RingDay[], day: RingDay): string | null {
  const parts: [string, Step | null][] = [
    ['sleep', compare(days, day, 'sleepMinutes', () => 45)],
    ['HRV', compare(days, day, 'hrvMs', (usual) => usual * 0.1)],
    ['resting heart rate', compare(days, day, 'restingHeartRateBpm', () => 3)],
  ];
  const known = parts.filter(([, step]) => step != null);
  if (known.length === 0) return null;
  const changed = known.filter(([, step]) => step !== 'same');
  if (changed.length === 0) return `Your ${joined(known.map(([name]) => name))} ${known.length > 1 ? 'are' : 'is'} close to the days before.`;
  const words = changed.map(([name, step]) => `${name} is ${name === 'sleep' ? (step === 'higher' ? 'longer' : 'shorter') : step}`);
  return `Compared with the days before, your ${joined(words)}.`;
}

export const sleepWords = duration;

export const signed = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(1)}`;
