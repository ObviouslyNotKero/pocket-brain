import { addDays, dayLabel, fromYmd, hm, pad, stamp, ymd } from '../../dates';
import { duration } from '../../words';
import { OutboxItem } from '../../lib/outbox';
import { cellOf, col, Table } from '../../lib/table';
import { asDate, asTime, Cell } from '../../lib/values';

export type Entry = {
  date: string;
  start: string;
  end: string;
  mins: number;
  activity: string;
  category: string;
  notes: string;
  loggedAt: string;
};

export type DayLogPayload = Entry & { tz: string };
export type Shown = Entry & { key: string; waiting: { id: string; error: string | null } | null };
export type Times = { start: string; end: string };
export type Draft = { mode: 'auto' | 'now' | 'since' } | ({ mode: 'custom' } & Times);
export type Form = Times & { activity: string; category: string; notes: string };
export type Built = { ok: true; entry: DayLogPayload } | { ok: false; problem: string };

const columns = {
  date: ['date', 'day'],
  start: ['start', 'start_time', 'started', 'time', 'from'],
  end: ['end', 'end_time', 'ended', 'finish', 'to', 'until'],
  mins: ['mins', 'minutes', 'min', 'duration', 'duration_mins', 'duration_min'],
  activity: ['activity', 'what', 'task', 'entry', 'description'],
  category: ['category', 'type', 'tag'],
  notes: ['notes', 'note', 'comments', 'comment'],
  logged_at: ['logged_at', 'logged', 'created_at', 'timestamp'],
  source: ['source'],
  tz: ['tz', 'timezone', 'time_zone'],
};

type Field = keyof typeof columns;

export const required = [columns.date, columns.start, columns.activity];
export const preferred = ['log', 'day_log', 'daylog'];
export const defaultHeader = ['date', 'start', 'end', 'mins', 'activity', 'category', 'notes', 'logged_at', 'source', 'tz'];
export const defaultCategories = ['Sleep', 'Meals', 'Work', 'Exercise', 'Chores', 'Social', 'Rest', 'Travel'];

const dayMins = 1440;
const keptEntries = 2000;
const maxCategories = 8;

const text = (v: unknown) => String(v ?? '').trim();
const toMins = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const minsBetween = (start: string, end: string) => (toMins(end) - toMins(start) + dayMins) % dayMins;

export const shift = (time: string, by: number): string => {
  const at = (((toMins(time) + by) % dayMins) + dayMins) % dayMins;
  return `${pad(Math.floor(at / 60))}:${pad(at % 60)}`;
};

export const parseTime = (input: string): string | null => {
  const m = input.trim().match(/^(\d{1,2}):?(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return `${pad(Number(m[1]))}:${m[2]}`;
};

const timeFrom = (v: unknown): string | null => {
  const time = parseTime(asTime(v));
  const half = typeof v === 'string' ? v.match(/\d\s*([ap])\.?m/i)?.[1].toLowerCase() : undefined;
  const hour = time ? Number(time.slice(0, 2)) : 0;
  if (!time || !half || hour < 1 || hour > 12) return time;
  return `${pad((hour % 12) + (half === 'p' ? 12 : 0))}${time.slice(2)}`;
};

const dateFrom = (v: unknown): string | null => {
  const date = asDate(v);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && ymd(fromYmd(date)) === date ? date : null;
};

const minsFrom = (v: unknown): number | null => {
  const raw = text(v);
  const n = /^\d+(\.0+)?$/.test(raw) ? Number(raw) : null;
  return n != null && n <= dayMins ? n : null;
};

export function parseTable(t: Table): Entry[] {
  return t.rows.flatMap((row) => {
    const cell = (f: Field) => cellOf(t, row, ...columns[f]);
    const date = dateFrom(cell('date'));
    const start = timeFrom(cell('start'));
    const category = text(cell('category'));
    const activity = text(cell('activity')) || category;
    if (!date || !start || !activity) return [];
    const given = minsFrom(cell('mins'));
    const end = timeFrom(cell('end')) ?? shift(start, given ?? 0);
    const logged = cell('logged_at');
    const loggedAt = text(logged) ? `${asDate(logged)} ${asTime(logged)}`.trim() : '';
    return [{ date, start, end, mins: given ?? minsBetween(start, end), activity, category, notes: text(cell('notes')), loggedAt }];
  });
}

export function rowFor(header: string[], e: DayLogPayload): Cell[] {
  const values: Record<Field, Cell> = {
    date: e.date,
    start: e.start,
    end: e.end,
    mins: e.mins,
    activity: e.activity,
    category: e.category,
    notes: e.notes,
    logged_at: e.loggedAt,
    source: 'app',
    tz: e.tz,
  };
  const row: Cell[] = header.map(() => '');
  for (const f of Object.keys(columns) as Field[]) {
    const i = col({ tab: '', header, rows: [] }, ...columns[f]);
    if (i >= 0) row[i] = values[f];
  }
  return row;
}

export const sameEntry = (a: Entry, b: Entry) =>
  a.date === b.date && a.start === b.start && a.end === b.end && a.activity === b.activity && a.loggedAt === b.loggedAt;

export const latest = (entries: Entry[]): Entry[] => [...entries].sort((a, b) => a.date.localeCompare(b.date)).slice(-keptEntries);

export function withPending(entries: Entry[], pending: OutboxItem<DayLogPayload>[], before: Record<string, number>): Shown[] {
  const sent: Shown[] = entries.map((e, i) => ({ ...e, key: `row-${i}`, waiting: null }));
  for (const p of pending) {
    const copies = entries.filter((e) => sameEntry(e, p.payload)).length;
    const landed = copies > (before[p.id] ?? copies) ? sent.findIndex((e) => sameEntry(e, p.payload)) : -1;
    if (landed >= 0) sent.splice(landed, 1);
  }
  return [...sent, ...pending.map((p) => ({ ...p.payload, key: p.id, waiting: { id: p.id, error: p.error } }))];
}

export const onDay = <T extends Entry>(entries: T[], date: string): T[] =>
  entries
    .filter((e) => e.date === date)
    .reverse()
    .sort((a, b) => b.start.localeCompare(a.start) || b.loggedAt.localeCompare(a.loggedAt));

export const firstDay = (entries: Entry[]): string | null => entries.reduce<string | null>((min, e) => (min == null || e.date < min ? e.date : min), null);

export function lastEnd(entries: Entry[], now: Date): string | null {
  const today = ymd(now);
  const yesterday = ymd(addDays(now, -1));
  const ends = entries
    .filter((e) => (e.end < e.start ? e.date === yesterday : e.date === today) && e.end <= hm(now))
    .map((e) => e.end)
    .sort();
  return ends.pop() ?? null;
}

const tally = (entries: Entry[], weight: (e: Entry) => number) => {
  const sums = new Map<string, { label: string; n: number }>();
  for (const e of entries) {
    const key = e.category.toLowerCase();
    const sum = sums.get(key) ?? { label: e.category, n: 0 };
    sums.set(key, { ...sum, n: sum.n + weight(e) });
  }
  return [...sums.values()].sort((a, b) => b.n - a.n);
};

export const categoriesOf = (entries: Entry[]): string[] => {
  const used = tally(
    entries.filter((e) => e.category),
    () => 1,
  );
  return used.length > 0 ? used.slice(0, maxCategories).map((c) => c.label) : defaultCategories;
};

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function categoryFor(entries: Entry[], activity: string): string | null {
  if (!activity.trim()) return null;
  const matches = entries.filter((e) => e.category && sameText(e.activity, activity));
  if (matches.length === 0) return null;
  const at = (e: Entry) => `${e.date} ${e.start}`;
  return matches.reduce((a, b) => (at(b) > at(a) ? b : a)).category;
}

const shownFirst = 4;

export function shownCategories(categories: string[], selected: string, expanded: boolean): { chips: string[]; more: boolean } {
  const all = expanded || categories.length <= shownFirst + 1;
  const base = all ? categories : categories.slice(0, shownFirst);
  const chips = selected && !base.some((c) => sameText(c, selected)) ? [...base, selected] : base;
  return { chips, more: !all };
}

export const timeByCategory = (entries: Entry[]) =>
  tally(entries, (e) => e.mins)
    .filter((c) => c.n > 0)
    .map((c) => ({ label: c.label || 'No category', mins: c.n }));

export const totalMins = (entries: Entry[]) => entries.reduce((n, e) => n + e.mins, 0);

export const fmtMins = duration;

export const fmtRange = (e: Times) => (e.start === e.end ? e.start : `${e.start} to ${e.end}`);

export function timesOf(draft: Draft, last: string | null, now: Date): Times {
  if (draft.mode === 'custom') return { start: draft.start, end: draft.end };
  const end = hm(now);
  return { start: draft.mode === 'now' ? end : (last ?? end), end };
}

const lateNight = '04:00';

const endedLastNight = (end: string, now: Date) => hm(now) < lateNight && end >= lateNight;

function startDay({ start, end }: Times, now: Date): Date {
  return addDays(now, (endedLastNight(end, now) ? -1 : 0) - (end < start ? 1 : 0));
}

export function preview({ start, end }: Times, now: Date): string {
  const from = parseTime(start);
  const to = parseTime(end);
  if (!from || !to) return 'Use times like 09:30';
  const length = from === to ? 'A moment' : fmtMins(minsBetween(from, to));
  const day = startDay({ start: from, end: to }, now);
  return ymd(day) === ymd(now) ? length : `${length}, from ${dayLabel(day)}`;
}

export function build(form: Form, known: string[], now: Date, tz: string): Built {
  const activity = form.activity.trim();
  const start = parseTime(form.start);
  const end = parseTime(form.end);
  if (!activity) return { ok: false, problem: 'Add what you did' };
  if (!start || !end) return { ok: false, problem: 'Use times like 09:30' };
  if (end > hm(now) && !endedLastNight(end, now)) return { ok: false, problem: "End time can't be in the future" };
  const typed = form.category.trim();
  const category = known.find((c) => c.toLowerCase() === typed.toLowerCase()) ?? typed;
  const date = ymd(startDay({ start, end }, now));
  return { ok: true, entry: { date, start, end, mins: minsBetween(start, end), activity, category, notes: form.notes.trim(), loggedAt: stamp(now), tz } };
}
