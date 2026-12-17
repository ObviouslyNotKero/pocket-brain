import { addDays, dayLabel, fromYmd, months, pad, weekdays, ymd } from '../../dates';
import { DocModel, DocRequest, Para, removePara, removeText, sections, strike } from '../../lib/docs';

export type Due = { date: string; time: string | null; by: boolean };
export type Task = { text: string; title: string; label: string | null; due: Due | null; kind: 'todo' | 'goal'; done: boolean };
export type Tick = { text: string; kind: Task['kind']; done: boolean; mode: 'strike' | 'delete'; copies: number };
export type Group = { title: string; tasks: Task[]; late?: boolean };

const headings: [RegExp, Task['kind']][] = [
  [/\bto-?\s?dos?\b|\btasks?\b|\breminders?\b/i, 'todo'],
  [/\bgoals?\b/i, 'goal'],
];

const datePart =
  /^(?:(by|due|before)\s+)?(?:(sun|mon|tue|wed|thu|fri|sat)[a-z]*\.?,?\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?(?:,?\s+(\d{4}))?(?!\w)/i;

function timeIn(text: string): string | null {
  const twelve = text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (twelve) return `${pad((Number(twelve[1]) % 12) + (twelve[3].toLowerCase() === 'pm' ? 12 : 0))}:${twelve[2] ?? '00'}`;
  const full = text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  return full ? `${pad(Number(full[1]))}:${full[2]}` : null;
}

function nearestYear(month: number, day: number, weekday: string | undefined, now: Date): number {
  const gap = (y: number) => Math.abs(new Date(y, month, day).getTime() - now.getTime());
  const y = now.getFullYear();
  const years = [y, y - 1, y + 1];
  const fits = years.filter((x) => weekdays[new Date(x, month, day).getDay()].toLowerCase() === weekday?.toLowerCase());
  return (fits.length > 0 ? fits : years).reduce((best, x) => (gap(x) < gap(best) ? x : best));
}

export function parseLine(text: string, kind: Task['kind'], done: boolean, now: Date): Task {
  const plain: Task = { text, title: text.trim(), label: null, due: null, kind, done };
  const cut = text.search(/:(\s|$)/);
  if (cut < 0) return plain;
  const head = text.slice(0, cut).trim();
  const title = text.slice(cut + 1).trim();
  const m = head.match(datePart);
  if (m) {
    const month = months.findIndex((x) => x.toLowerCase() === m[4].slice(0, 3).toLowerCase());
    const day = Number(m[3]);
    const date = new Date(m[5] ? Number(m[5]) : nearestYear(month, day, m[2], now), month, day);
    if (date.getMonth() !== month) return plain;
    return { ...plain, title, label: head, due: { date: ymd(date), time: timeIn(head.slice(m[0].length)), by: !!m[1] } };
  }
  if (/^no date$/i.test(head)) return { ...plain, title };
  if (kind === 'goal' && /^(this|next)\s+(week|month|quarter|year)\b/i.test(head)) return { ...plain, title, label: head };
  return plain;
}

type Line = { para: Para; kind: Task['kind'] };

function taskLines(doc: DocModel): Line[] {
  const found = headings
    .flatMap(([match, kind]) => sections(doc, match).map((s) => ({ ...s, kind })))
    .sort((a, b) => a.heading.heading - b.heading.heading);
  const byPara = new Map<Para, Line>();
  for (const s of found) {
    const lines = s.body.filter((p) => p.heading === 0 && p.text.trim());
    const bullets = lines.filter((p) => p.bullet != null);
    for (const para of bullets.length > 0 ? bullets : lines) byPara.set(para, { para, kind: s.kind });
  }
  return doc.paras.flatMap((p) => byPara.get(p) ?? []).filter((l) => !/:\s*$/.test(l.para.text));
}

export const parseTasks = (doc: DocModel, now: Date): Task[] => taskLines(doc).map(({ para, kind }) => parseLine(para.text, kind, para.struck, now));

const same = (t: { text: string; kind: string }, x: { text: string; kind: string }) => t.text === x.text && t.kind === x.kind;

export const toggle = (tasks: Task[], t: Task, mode: Tick['mode']): Tick => ({
  text: t.text,
  kind: t.kind,
  done: !t.done,
  mode,
  copies: tasks.filter((x) => same(x, t) && x.done === t.done).length,
});

export const openCopies = (doc: DocModel, tick: Tick) =>
  taskLines(doc).filter((l) => same({ text: l.para.text, kind: l.kind }, tick) && l.para.struck !== tick.done);

const hasChildren = (doc: DocModel, p: Para) => {
  const next = doc.paras[doc.paras.indexOf(p) + 1];
  return p.bullet != null && next?.tabId === p.tabId && (next.bullet ?? 0) > p.bullet;
};

export function planTick(doc: DocModel, tick: Tick, before = 0): DocRequest[] {
  const left = openCopies(doc, tick);
  if (left.length === 0 || left.length < Math.max(tick.copies, before)) return [];
  const { para, kind } = left[0];
  if (!tick.done || tick.mode === 'strike' || hasChildren(doc, para)) return strike(para, tick.done);
  const { label, due } = parseLine(para.text, kind, false, new Date());
  return kind === 'goal' && label && !due ? removeText(para, para.text.indexOf(':') + 1) : removePara(para);
}

export function applyTick(tasks: Task[], tick: Tick): Task[] {
  const i = tasks.findIndex((t) => same(t, tick) && t.done !== tick.done);
  if (i < 0) return tasks;
  if (tick.done && tick.mode === 'delete') return tasks.filter((_, k) => k !== i);
  return tasks.map((t, k) => (k === i ? { ...t, done: tick.done } : t));
}

const order = (t: Task) => `${t.due?.date ?? '9999'} ${t.due?.time ?? '99'}`;

export function groupTasks(tasks: Task[], now: Date): Group[] {
  const today = ymd(now);
  const tomorrow = ymd(addDays(now, 1));
  const later = ymd(addDays(now, 8));
  const open = tasks.filter((t) => !t.done);
  const todo = open.filter((t) => t.kind === 'todo').sort((a, b) => order(a).localeCompare(order(b)));
  const dated = (from: string, to: string) => todo.filter((t) => t.due && t.due.date >= from && t.due.date < to);
  const groups: Group[] = [
    { title: 'Late', tasks: dated('0000', today), late: true },
    { title: 'Today', tasks: dated(today, tomorrow) },
    { title: 'Next 7 days', tasks: dated(tomorrow, later) },
    { title: 'Later', tasks: dated(later, '9999') },
    { title: 'No date', tasks: todo.filter((t) => !t.due) },
    { title: 'Goals', tasks: open.filter((t) => t.kind === 'goal') },
  ];
  return groups.filter((g) => g.tasks.length > 0);
}

export function forToday(tasks: Task[], now: Date, fill = 4): Task[] {
  const groups = groupTasks(tasks, now);
  const of = (title: string) => groups.find((g) => g.title === title)?.tasks ?? [];
  const must = [...of('Late'), ...of('Today')];
  const rest = [...of('Next 7 days'), ...of('No date'), ...of('Later')];
  return [...must, ...rest.slice(0, Math.max(0, fill - must.length))];
}

const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${pad(m)}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

export function whenLabel(t: Task, now: Date): string | null {
  if (!t.due) return t.label;
  const days = Math.round((fromYmd(t.due.date).getTime() - fromYmd(ymd(now)).getTime()) / 86400000);
  if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`;
  const time = t.due.time ? `, ${clock(t.due.time)}` : '';
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : dayLabel(fromYmd(t.due.date));
  return t.due.by ? `By ${days < 2 ? day.toLowerCase() : day}${time}` : `${day}${time}`;
}
