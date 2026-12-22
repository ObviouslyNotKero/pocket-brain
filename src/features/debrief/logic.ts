import { addDays, dayLabel, fromYmd, months, pad, weekdays, ymd } from '../../dates';
import { DocModel, Para } from '../../lib/docs';
import { OutboxItem } from '../../lib/outbox';

export type Kind = 'morning' | 'evening';
export type Field = { label: string; text: string };
export type BriefLine = { kind: 'item' | 'text'; text: string };
export type BriefSection = { label: string; known: boolean; lines: BriefLine[] };
export type BriefDay = { date: string; page: string | null; sections: BriefSection[] };
export type Entry = { date: string; kind: Kind; title: string; fields: Field[]; lines: string[]; waiting?: boolean; brief?: BriefDay };
export type Mood = { date: string; mood: number };
export type Journal = { entries: Entry[]; moods: Mood[] };
export type Scores = { mood: number | null; energy: number | null; stress: number | null };
export type Words = { done: string; notDone: string; win: string; lesson: string; carry: string; source: string };
export type Debrief = Scores & Words & { date: string };
export type Draft = Scores & Words & { date: string | null };

export const emptyJournal: Journal = { entries: [], moods: [] };
export const emptyDraft: Draft = { date: null, done: '', notDone: '', win: '', lesson: '', carry: '', source: '', mood: null, energy: null, stress: null };

const monthWord = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const weekday = '(?:\\b(?<wd>sun|mon|tue|wed|thu|fri|sat)[a-z]*[.,]*\\s+)?';
const dayNo = '(?<d>\\d{1,2})(?:st|nd|rd|th)?';
const year = '(?:,?\\s+(?<y>20\\d\\d))?\\b';
const datePatterns = [
  /\b(?<y>20\d\d)-(?<m>\d\d)-(?<d>\d\d)\b/i,
  new RegExp(`${weekday}\\b${dayNo}\\s+(?:of\\s+)?(?<m>${monthWord})\\b\\.?${year}`, 'i'),
  new RegExp(`${weekday}\\b(?<m>${monthWord})\\.?\\s+${dayNo}${year}`, 'i'),
];

const realDate = (y: number, m: number, d: number): string | null => {
  const out = new Date(y, m, d);
  return out.getMonth() === m && out.getDate() === d ? ymd(out) : null;
};

function inferYear(m: number, d: number, wd: string | undefined, now: Date): string | null {
  const tomorrow = ymd(addDays(now, 1));
  const years = Array.from({ length: 9 }, (_, i) => now.getFullYear() + 1 - i);
  const dates = years.map((y) => realDate(y, m, d)).filter((x) => x !== null);
  const sameDay = (x: string) => !!wd && weekdays[fromYmd(x).getDay()].toLowerCase() === wd;
  const oldest = `${now.getFullYear() - 3}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return dates.find((x) => x <= tomorrow && x >= oldest && sameDay(x)) ?? dates.find((x) => x <= ymd(now)) ?? null;
}

export function dayIn(text: string, now: Date): { date: string; leads: boolean; rest: string } | null {
  for (const pattern of datePatterns) {
    const found = pattern.exec(text);
    if (!found?.groups) continue;
    const { wd, y, m, d } = found.groups;
    const month = /^\d/.test(m) ? Number(m) - 1 : months.findIndex((x) => x.toLowerCase() === m.slice(0, 3).toLowerCase());
    const date = y ? realDate(Number(y), month, Number(d)) : inferYear(month, Number(d), wd?.toLowerCase(), now);
    if (date) return { date, leads: !/[a-z0-9]/i.test(text.slice(0, found.index)), rest: text.slice(found.index + found[0].length) };
  }
  return null;
}

export type Node = {
  para: Para;
  at: number;
  parent: Node | null;
  date: string;
  dated: boolean;
  kind: Kind | null;
  group: Kind | null;
  isLog: boolean;
  isHome: boolean;
};

function nodeFrom(para: Para, at: number, parent: Node | null, now: Date): Node {
  const { text } = para;
  const day = dayIn(text, now);
  const morning = /\bmorning\b|\bbriefs?\b/i.test(text);
  const evening = /\bevening\b|\bdebriefs?\b/i.test(text);
  const word: Kind | null = morning === evening ? null : morning ? 'morning' : 'evening';
  const dated = !!day && (day.leads || morning || evening) && !dayIn(day.rest, now);
  const date = dated ? day.date : (parent?.date ?? '');
  const isHome = !date && /\bentries\b/i.test(text) && !/\bmood\b/i.test(text) && word !== 'morning';
  const isLog = !date && !isHome && (/\bmood\b/i.test(text) || !!parent?.isLog);
  const group = isHome ? null : date ? (parent?.group ?? null) : (word ?? parent?.group ?? null);
  const loose = word === 'morning' && !/\bbriefs\b/i.test(text);
  const kind = isLog || isHome ? null : dated ? (word ?? parent?.group ?? 'evening') : date || loose ? word : null;
  return { para, at, parent, date, dated, kind, group, isLog, isHome };
}

export function outline(doc: DocModel, now: Date): Node[] {
  const out: Node[] = [];
  let open: Node | null = null;
  doc.paras.forEach((para, at) => {
    if (para.heading === 0) return;
    while (open && (open.para.tabId !== para.tabId || open.para.heading >= para.heading)) open = open.parent;
    open = nodeFrom(para, at, open, now);
    out.push(open);
  });
  return out;
}

export function directParas(doc: DocModel, at: number): Para[] {
  const rest = doc.paras.slice(at + 1);
  const stop = rest.findIndex((p) => p.heading > 0 || p.tabId !== doc.paras[at].tabId);
  return stop < 0 ? rest : rest.slice(0, stop);
}

const halfYear = 183 * 24 * 60 * 60 * 1000;

export const direction = (dates: string[]): number =>
  Math.sign(
    dates.slice(1).reduce((sum, d, i) => {
      const jump = fromYmd(d).getTime() - fromYmd(dates[i]).getTime();
      return Math.abs(jump) <= halfYear ? sum + Math.sign(jump) : sum;
    }, 0),
  );

const scoreIn = (text: string): number | null => {
  const n = Number(text.match(/\bmood\b[^\d,]{0,4}(\d+(?:\.\d+)?)/i)?.[1] ?? NaN);
  return n >= 1 && n <= 10 ? n : null;
};

export function fieldsOf(lines: { text: string; heading: boolean }[]): Field[] {
  const fields: Field[] = [];
  let open: Field | null = null;
  for (const { text, heading } of lines) {
    const label = heading ? text.replace(/:\s*$/, '') : text.match(/^([A-Za-z][A-Za-z'/ ]{0,29}):(?:\s|$)/)?.[1];
    if (label !== undefined) {
      const field = { label, text: heading ? '' : text.slice(label.length + 1).trim() };
      fields.push(field);
      open = field.text ? null : field;
    } else if (open) open.text = open.text ? `${open.text}\n${text}` : text;
    else if (/^mood\b.*\d/i.test(text)) fields.push({ label: 'Mood', text: text.slice(4).trim() });
    else fields.push({ label: '', text });
  }
  return fields;
}

const order = (e: Entry) => `${e.date || '0'} ${e.kind === 'evening' ? 1 : 0}`;
const byNewest = (entries: Entry[]) => [...entries].sort((a, b) => order(b).localeCompare(order(a)));

const firstPerDay = (moods: Mood[]) => [...new Map([...moods].reverse().map((m) => [m.date, m])).values()].sort((a, b) => b.date.localeCompare(a.date));

const moodsIn = (entries: Entry[]): Mood[] =>
  entries.flatMap((e) => {
    const mood = e.kind === 'evening' && e.date ? (e.lines.filter((l) => /^mood\b/i.test(l)).map(scoreIn).find((x) => x !== null) ?? null) : null;
    return mood === null ? [] : [{ date: e.date, mood }];
  });

const newestFirst = <T extends { date: string }>(list: T[]): T[] => (direction(list.map((x) => x.date)) > 0 ? [...list].reverse() : list);

export function parseJournal(doc: DocModel, now: Date): Journal {
  const nodes = outline(doc, now);
  const bodies = new Map<Node, { text: string; heading: boolean }[]>();
  const logged: Mood[] = [];
  const parents = new Set<Node>();
  for (const node of nodes) {
    let owner: Node | null = node;
    while (owner && !owner.kind) owner = owner.parent;
    const own = directParas(doc, node.at).map((p) => ({ text: p.text.trim(), heading: false })).filter((l) => l.text && !isRef(l.text));
    if (node.isLog) {
      for (const { text } of own) {
        const day = dayIn(text, now);
        const mood = scoreIn(text);
        if (day?.leads && mood !== null) logged.push({ date: day.date, mood });
      }
    }
    if (!owner) continue;
    if (owner !== node && node.para.text.trim()) bodies.get(owner)?.push({ text: node.para.text.trim(), heading: true });
    if (owner === node) bodies.set(node, []);
    bodies.get(owner)?.push(...own);
    if (node.kind) for (let p = node.parent; p; p = p.parent) parents.add(p);
  }
  const entries: Entry[] = [];
  for (const [node, lines] of bodies) {
    if (!node.kind || lines.length === 0 || (!node.date && parents.has(node))) continue;
    entries.push({ date: node.date, kind: node.kind, title: node.para.text.trim(), fields: fieldsOf(lines), lines: lines.map((l) => l.text) });
  }
  const sorted = byNewest(newestFirst(entries));
  return { entries: sorted, moods: firstPerDay([...newestFirst(logged), ...moodsIn(sorted)]) };
}

const oneLine = (text: string) =>
  text
    .split(/[\r\n\u2028\u2029]+/)
    .map((l) => l.replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Co}\p{Cs}]/gu, '').trim())
    .filter(Boolean)
    .join('; ');

export function toDebrief(draft: Draft, date: string): Debrief {
  const { done, notDone, win, lesson, carry, source } = draft;
  return { ...draft, date, done: oneLine(done), notDone: oneLine(notDone), win: oneLine(win), lesson: oneLine(lesson), carry: oneLine(carry), source: oneLine(source) };
}

export const canSave = (d: Draft) => [d.done, d.notDone, d.win, d.lesson, d.carry].some((x) => oneLine(x) !== '');
export const isTouched = (d: Draft) => [d.done, d.notDone, d.win, d.lesson, d.carry, d.source].some((x) => x !== '') || [d.mood, d.energy, d.stress].some((x) => x !== null);

const scores = (d: Scores, after: string) =>
  (['mood', 'energy', 'stress'] as const).flatMap((k) => (d[k] === null ? [] : [`${k} ${d[k]}${after}`])).join(', ');

export function entryFrom(d: Debrief, waiting?: boolean): Entry {
  const numbers = scores(d, '/10');
  const stressed = d.source !== '' && d.stress !== null;
  const lines = [
    d.done && `Done: ${d.done}`,
    d.notDone && `Not done: ${d.notDone}`,
    d.win && `Win: ${d.win}`,
    d.lesson && `Lesson: ${d.lesson}`,
    numbers && `${numbers[0].toUpperCase()}${numbers.slice(1)}${stressed ? ` (main source: ${d.source})` : ''}`,
    d.source && !stressed && `Main source of stress: ${d.source}`,
    d.carry && `Carry to tomorrow: ${d.carry}`,
  ].filter((l) => typeof l === 'string' && l !== '') as string[];
  return { date: d.date, kind: 'evening', title: dayLabel(fromYmd(d.date)), fields: fieldsOf(lines.map((text) => ({ text, heading: false }))), lines, ...(waiting ? { waiting } : {}) };
}

export function moodLine(d: Debrief): string | null {
  const numbers = scores(d, '');
  if (!numbers) return null;
  return `${dayLabel(fromYmd(d.date))}: ${numbers}${d.source && d.stress !== null ? ` (${d.source})` : ''}`;
}

const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

function matches(entries: Entry[], d: Debrief, enough: (shared: number, all: number) => boolean): number {
  const wanted = entryFrom(d).lines;
  return entries.filter((e) => {
    if (e.date !== d.date || e.kind !== 'evening') return false;
    const lines = new Set(e.lines.map(squash));
    return enough(wanted.filter((l) => lines.has(l)).length, wanted.length);
  }).length;
}

export const hasDebrief = (entries: Entry[], d: Debrief): boolean => matches(entries, d, (shared, all) => shared === all) > 0;

export const copiesOf = (entries: Entry[], d: Debrief): number => matches(entries, d, (shared, all) => shared * 2 > all);

export const refLine = (id: string) => `App ref: ${id.slice(0, 8)}`;
const isRef = (text: string) => /^App ref: \S{1,8}$/.test(text);

export function absorb(journal: Journal, d: Debrief, waiting?: boolean): Journal {
  if (hasDebrief(journal.entries, d)) return journal;
  return {
    entries: byNewest([entryFrom(d, waiting), ...journal.entries]),
    moods: d.mood === null ? journal.moods : firstPerDay([{ date: d.date, mood: d.mood }, ...journal.moods]),
  };
}

export function undoFor(pending: Pick<OutboxItem<Debrief>, 'id' | 'attempts' | 'payload'>[], entry: Entry): string | null {
  if (!entry.waiting) return null;
  const same = (d: Debrief) => d.date === entry.date && entryFrom(d).lines.join('\n') === entry.lines.join('\n');
  return pending.findLast((p) => p.attempts === 0 && same(p.payload))?.id ?? null;
}

export const withPending = (journal: Journal | null, pending: Debrief[]): Journal => pending.reduce((j, d) => absorb(j, d, true), journal ?? emptyJournal);

export const debriefDay = (now: Date): string => ymd(now.getHours() < 4 ? addDays(now, -1) : now);

export function dayName(date: string, now: Date): string {
  if (date === ymd(now)) return 'Today';
  if (date === ymd(addDays(now, -1))) return 'Yesterday';
  const d = fromYmd(date);
  return d.getFullYear() === now.getFullYear() ? dayLabel(d) : `${dayLabel(d)} ${d.getFullYear()}`;
}

export const eveningsOn = (journal: Journal, date: string) => journal.entries.filter((e) => e.kind === 'evening' && e.date === date);

export type CardState = { show: 'evening' } | { show: 'morning'; brief: Entry } | null;

export function cardState(journal: Journal | null, now: Date, briefs: Entry[] | null = null): CardState {
  const hour = now.getHours();
  if (hour >= 18 || hour < 4) return journal && eveningsOn(journal, debriefDay(now)).length === 0 ? { show: 'evening' } : null;
  if (hour >= 12) return null;
  const today = (e: Entry) => e.kind === 'morning' && e.date === ymd(now);
  const brief = briefs?.find(today) ?? journal?.entries.find(today);
  return brief ? { show: 'morning', brief } : null;
}

export function topBrief(entries: Entry[], now: Date, { drafting, asked }: { drafting: boolean; asked: boolean }): Entry | null {
  const hour = now.getHours();
  const daytime = hour >= 4 && hour < 18;
  if (!asked && (!daytime || drafting)) return null;
  return entries.find((e) => e.kind === 'morning' && e.date === ymd(now)) ?? null;
}

export type StripDay = { date: string; mood: number | null };

export function moodStrip(moods: Mood[], now: Date): { days: StripDay[]; summary: string } {
  const byDate = new Map(moods.map((m) => [m.date, m.mood]));
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = ymd(addDays(now, i - 13));
    return { date, mood: byDate.get(date) ?? null };
  });
  const hits = days.flatMap((d) => (d.mood === null ? [] : [{ date: d.date, mood: d.mood }]));
  if (hits.length === 0) return { days, summary: 'No mood logged in the last 14 days' };
  const values = hits.map((h) => h.mood);
  const average = Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
  const last = hits[hits.length - 1];
  const summary = `Mood over the last 14 days: logged on ${hits.length}, average ${average} out of 10, lowest ${Math.min(...values)}, highest ${Math.max(...values)}, latest ${last.mood} on ${dayLabel(fromYmd(last.date))}`;
  return { days, summary };
}
