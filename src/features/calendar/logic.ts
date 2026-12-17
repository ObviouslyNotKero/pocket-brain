import { addDays, fromYmd, ymd } from '../../dates';

export type CalendarMeta = { id: string; color: string | null };

export type CalEvent = {
  id: string;
  title: string;
  location: string | null;
  color: string | null;
  allDay: boolean;
  start: number;
  end: number;
};

export type RawEvent = {
  id?: unknown;
  iCalUID?: unknown;
  status?: unknown;
  summary?: unknown;
  location?: unknown;
  start?: { date?: unknown; dateTime?: unknown } | null;
  end?: { date?: unknown; dateTime?: unknown } | null;
  attendees?: { self?: unknown; responseStatus?: unknown }[] | null;
};

export const dayStart = (now: Date) => new Date(now.getFullYear(), now.getMonth(), now.getDate());
export const dayKey = (now: Date) => ymd(now);
export const dayBounds = (now: Date) => {
  const from = dayStart(now);
  return { from, to: addDays(from, 1) };
};

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const validYmd = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(fromYmd(v).getTime());
const stamp = (v: unknown) => (typeof v === 'string' ? Date.parse(v) : NaN);

export function readEvent(raw: RawEvent, color: string | null, now: Date): CalEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.status === 'cancelled') return null;
  if (Array.isArray(raw.attendees) && raw.attendees.some((a) => a && a.self === true && a.responseStatus === 'declined')) return null;
  const { from, to } = dayBounds(now);
  const base = { id: text(raw.id) || text(raw.iCalUID), title: text(raw.summary) || 'Busy', location: text(raw.location) || null, color };
  if (validYmd(raw.start?.date)) {
    const start = fromYmd(raw.start.date);
    const end = validYmd(raw.end?.date) ? fromYmd(raw.end.date) : addDays(start, 1);
    if (!(start < to && end > from)) return null;
    return { ...base, allDay: true, start: start.getTime(), end: Math.max(end.getTime(), addDays(start, 1).getTime()) };
  }
  const start = stamp(raw.start?.dateTime);
  if (Number.isNaN(start)) return null;
  const parsedEnd = stamp(raw.end?.dateTime);
  const end = Number.isNaN(parsedEnd) || parsedEnd < start ? start : parsedEnd;
  if (!(start < to.getTime() && (end > from.getTime() || start >= from.getTime()))) return null;
  return { ...base, allDay: false, start, end };
}

const identity = (raw: RawEvent, e: CalEvent) => `${text(raw.iCalUID) || `id:${e.id}`}|${e.allDay ? 'd' : 't'}${e.start}`;

export function collect(batches: { color: string | null; items: RawEvent[] }[], now: Date): CalEvent[] {
  const seen = new Set<string>();
  const out: CalEvent[] = [];
  for (const { color, items } of batches) {
    for (const raw of items) {
      const e = readEvent(raw, color, now);
      if (!e) continue;
      const key = identity(raw, e);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(e);
    }
  }
  return out.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start || a.end - b.end || a.title.localeCompare(b.title));
}

export type Phase = 'now' | 'done' | 'later';

export const phase = (e: CalEvent, now: number): Phase => {
  if (e.allDay) return 'later';
  if (e.end <= now && e.start < now) return 'done';
  return e.start <= now ? 'now' : 'later';
};

export const eventKey = (e: CalEvent) => `${e.id}|${e.start}`;

export function nextLabel(events: CalEvent[], now: number): { key: string; text: string } | null {
  const next = events.find((e) => !e.allDay && e.start > now);
  if (!next) return null;
  const mins = Math.ceil((next.start - now) / 60000);
  return mins < 60 ? { key: eventKey(next), text: `in ${mins} min` } : null;
}

export function split(events: CalEvent[], now: number, limit: number, expanded: boolean) {
  const allDay = events.filter((e) => e.allDay);
  const timed = events.filter((e) => !e.allDay);
  const room = Math.max(limit - (allDay.length > 0 ? 1 : 0), 1);
  const over = Math.max(timed.length - room, 0);
  if (expanded || over === 0) return { allDay, timed, over };
  const firstOpen = timed.findIndex((e) => phase(e, now) !== 'done');
  const from = Math.min(firstOpen < 0 ? timed.length - room : firstOpen, timed.length - room);
  return { allDay, timed: timed.slice(from, from + room), over };
}

export const clock = (ms: number) => {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(ms);
  } catch {
    const d = new Date(ms);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
};
