import { dayLabel, hm } from '../../dates';
import { DocModel, DocRequest, insertAfter, plain, sections } from '../../lib/docs';

export type Capture = { line: string };

export const captureOf = (text: string, now: Date): Capture => ({ line: `${dayLabel(now)}, ${hm(now)}: ${text.replace(/\s+/g, ' ').trim()}` });

export const copiesOf = (doc: DocModel, { line }: Capture) => doc.paras.filter((p) => p.text === plain(line)).length;

export function planCapture(doc: DocModel, { line }: Capture): DocRequest[] {
  const [found] = [...sections(doc, /\bquick capture\b/i), ...sections(doc, /\binbox\b/i)];
  if (!found) {
    return insertAfter(doc.paras[doc.paras.length - 1], [
      { text: 'Quick capture', heading: 2 },
      { text: line, bullet: true },
    ]);
  }
  const end = found.body.findIndex((p) => p.heading > 0);
  const own = (end < 0 ? found.body : found.body.slice(0, end)).filter((p) => p.text.trim());
  return insertAfter(own[own.length - 1] ?? found.heading, [{ text: line, bullet: true }]);
}
