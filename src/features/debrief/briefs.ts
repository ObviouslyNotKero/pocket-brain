import { DocModel } from '../../lib/docs';
import { dayIn, Entry, fieldsOf } from './logic';

const opener = /^\s*morning brief\b/i;

type Found = { date: string; title: string; body: { text: string; heading: boolean }[] };

export function parseBriefs(doc: DocModel, now: Date): Entry[] {
  const found: Found[] = [];
  let open: Found | null = null;
  for (const para of doc.paras) {
    const text = para.text.trim();
    if (para.heading > 0 && opener.test(text)) {
      const day = dayIn(text.replace(opener, ''), now);
      open = day?.leads ? { date: day.date, title: text, body: [] } : null;
      if (open) found.push(open);
    } else if (open && text) open.body.push({ text, heading: para.heading > 0 });
  }
  return found
    .filter((b) => b.body.length > 0)
    .map((b): Entry => ({ date: b.date, kind: 'morning', title: b.title, fields: fieldsOf(b.body), lines: b.body.map((l) => l.text) }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
