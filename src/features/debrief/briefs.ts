import { fromYmd, ymd } from '../../dates';
import { DocModel } from '../../lib/docs';
import { BriefDay, BriefLine, BriefSection, Entry } from './logic';

export const briefLabels = ['Weather', 'Calendar', 'To-dos', 'Goals', 'Mail', 'Jobs', 'Gym', 'Food', 'Carry over', 'Notes'] as const;

const squash = (text: string) => text.toLowerCase().replace(/[\s-]+/g, '');
const known = new Map<string, string>(briefLabels.map((l) => [squash(l), l]));
const dayLine = /^===\s*(\d{4}-\d{2}-\d{2})\s*===$/;
const pageLine = /^page:\s*(.*)$/i;
const itemLine = /^[-*•]\s+(.*)$/;

export const weatherOf = (day: BriefDay | undefined): BriefSection | null => day?.sections.find((s) => s.known && s.label === 'Weather') ?? null;

export const webLink = (text: string): string | null => (/^https?:\/\/\S+$/i.test(text.trim()) ? text.trim() : null);

const realDay = (text: string): string | null => {
  const date = dayLine.exec(text)?.[1];
  return date && ymd(fromYmd(date)) === date ? date : null;
};

function sectionFor(heading: string): BriefSection {
  const label = heading.replace(/:\s*$/, '').replace(/\s+/g, ' ').trim();
  const match = known.get(squash(label));
  return { label: match ?? label, known: !!match, lines: [] };
}

function entryOf(day: BriefDay): Entry {
  const text = day.sections.flatMap((s) => s.lines.map((l) => l.text));
  return { date: day.date, kind: 'morning', title: 'Morning brief', fields: [], lines: text, brief: day };
}

export function parseBriefs(doc: DocModel): Entry[] {
  const days: BriefDay[] = [];
  let day: BriefDay | null = null;
  for (const para of doc.paras) {
    for (const raw of para.text.split(/[\n\u000b\r]/)) {
      const text = raw.trim();
      if (!text) continue;
      const date = realDay(text);
      if (date) {
        day = days.some((d) => d.date === date) ? null : { date, page: null, sections: [] };
        if (day) days.push(day);
        continue;
      }
      if (!day) continue;
      if (text.startsWith('## ')) {
        day.sections.push(sectionFor(text.slice(3)));
        continue;
      }
      const link = webLink(pageLine.exec(text)?.[1] ?? '');
      if (link) {
        day.page = link;
        continue;
      }
      const item = itemLine.exec(text);
      const line: BriefLine = item ? { kind: 'item', text: item[1].trim() } : para.bullet !== null ? { kind: 'item', text } : { kind: 'text', text };
      if (day.sections.length === 0) day.sections.push({ label: '', known: false, lines: [] });
      day.sections[day.sections.length - 1].lines.push(line);
    }
  }
  return days
    .map((d) => ({ ...d, sections: d.sections.filter((s) => s.lines.length > 0) }))
    .filter((d) => d.sections.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(entryOf);
}

const dayThenKind = (a: Entry, b: Entry) => b.date.localeCompare(a.date) || (a.kind === b.kind ? 0 : a.kind === 'morning' ? -1 : 1);

export function withBriefs(entries: Entry[], briefs: Entry[] | null): Entry[] {
  if (!briefs) return entries;
  const covered = new Set(briefs.map((b) => b.date));
  const kept = entries.filter((e) => e.kind !== 'morning' || !covered.has(e.date));
  return [...briefs, ...kept].sort(dayThenKind);
}
