import { dayLabel, hm } from '../../dates';
import { DocModel, DocRequest, insertAfter, sections } from '../../lib/docs';

export type Capture = { line: string };

export const captureOf = (text: string, now: Date): Capture => ({ line: `${dayLabel(now)}, ${hm(now)}: ${text.replace(/\s+/g, ' ').trim()}` });

const heading = /\bquick capture\b|\binbox\b/i;

export function planCapture(doc: DocModel, { line }: Capture, retry: boolean): DocRequest[] {
  const [found] = sections(doc, heading);
  if (!found) {
    return insertAfter(doc.paras[doc.paras.length - 1], [
      { text: 'Quick capture', heading: 2 },
      { text: line, bullet: true },
    ]);
  }
  if (retry && found.body.some((p) => p.text === line)) return [];
  const end = found.body.findIndex((p) => p.heading > 0);
  const own = (end < 0 ? found.body : found.body.slice(0, end)).filter((p) => p.text.trim());
  return insertAfter(own[own.length - 1] ?? found.heading, [{ text: line, bullet: true }]);
}
