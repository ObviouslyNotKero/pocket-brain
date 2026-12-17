import { dayLabel, fromYmd } from '../../dates';
import { DocModel, DocRequest, insertAfter, Line, Para } from '../../lib/docs';
import { dayIn, Debrief, direction, directParas, entryFrom, hasDebrief, moodLine, Node, outline, parseJournal } from './logic';

type Block = { first: number; last: number; date: string };
type Insertion = { index: number; tabId: string; requests: DocRequest[] };

const blank = (p: Para) => p.end - p.start <= 1;
const gap: Line = { text: '' };

const after = (anchor: Para, lines: Line[]): Insertion => ({ index: anchor.end - 1, tabId: anchor.tabId, requests: insertAfter(anchor, lines) });

function before(doc: DocModel, at: number, lines: Line[]): Insertion {
  const next = doc.paras[at];
  const prev = doc.paras[at - 1];
  if (prev && prev.tabId === next.tabId && prev.end === next.start) return after(prev, lines);
  const [, ...styles] = insertAfter({ ...next, end: next.start }, lines);
  const location = { index: next.start, ...(next.tabId ? { tabId: next.tabId } : {}) };
  return { index: next.start, tabId: next.tabId, requests: [{ insertText: { location, text: lines.map((l) => `${l.text}\n`).join('') } }, ...styles] };
}

function lastFilled(doc: DocModel, first: number, last: number): Para {
  let at = last;
  while (at > first && blank(doc.paras[at]) && doc.paras[at - 1].end === doc.paras[at].start) at -= 1;
  return doc.paras[at];
}

function behind(doc: DocModel, first: number, last: number, lines: Line[]): Insertion {
  const next = doc.paras[last + 1];
  const tableBetween = doc.paras[first].heading > 0 && next?.tabId === doc.paras[last].tabId && next.start - doc.paras[last].end > 1;
  return tableBetween ? before(doc, last + 1, lines) : after(lastFilled(doc, first, last), lines);
}

const saidOrder = (paras: Para[]): number => {
  const said = paras.map((p) => p.text.trim().match(/^(newest|oldest) first\b/i)?.[1].toLowerCase()).find(Boolean);
  return said ? (said === 'oldest' ? 1 : -1) : 0;
};

function amongst(doc: DocModel, blocks: Block[], date: string, oldestFirst: boolean, lines: Line[]): Insertion {
  const spaced = blocks.slice(1).some((b) => blank(doc.paras[b.first - 1]));
  const ahead = (at: number) => before(doc, at, spaced ? [...lines, gap] : lines);
  const follow = (b: Block) => behind(doc, b.first, b.last, spaced ? [gap, ...lines] : lines);
  if (oldestFirst) {
    const i = blocks.findLastIndex((b) => b.date <= date);
    return i < 0 ? ahead(blocks[0].first) : follow(blocks[i]);
  }
  const i = blocks.findIndex((b) => b.date <= date);
  return i < 0 ? follow(blocks[blocks.length - 1]) : ahead(blocks[i].first);
}

const inside = (node: Node, root: Node) => {
  for (let p = node.parent; p; p = p.parent) if (p === root) return true;
  return false;
};

function blockOf(doc: DocModel, { para, at, date }: Node): Block {
  const rest = doc.paras.slice(at + 1);
  const stop = rest.findIndex((p) => p.tabId !== para.tabId || (p.heading > 0 && p.heading <= para.heading));
  return { first: at, last: stop < 0 ? doc.paras.length - 1 : at + stop, date };
}

function findDays(nodes: Node[]): { home: Node | null; days: Node[] } {
  const days = nodes.filter((n) => n.dated && n.parent?.group !== 'morning');
  const homes = nodes.filter((n) => n.isHome);
  const home = homes.find((h) => days.some((d) => inside(d, h))) ?? homes[0] ?? null;
  const within = home ? days.filter((d) => inside(d, home)) : days;
  const next = home && nodes.find((n) => n.at > home.at && !inside(n, home));
  const pool = within.length === 0 && next && days.includes(next) && next.para.tabId === home.para.tabId ? days : within;
  const evenings = pool.filter((n) => n.kind === 'evening');
  const [newest] = [...(evenings.length > 0 ? evenings : pool)].sort((a, b) => b.date.localeCompare(a.date));
  return { home, days: pool.filter((n) => n.para.heading === newest.para.heading && n.para.tabId === newest.para.tabId) };
}

const moodBlocks = (doc: DocModel, log: Node, now: Date): Block[] =>
  directParas(doc, log.at).flatMap((p, i) => {
    const day = dayIn(p.text, now);
    const at = log.at + 1 + i;
    return day?.leads ? [{ first: at, last: at, date: day.date }] : [];
  });

const underIntro = (doc: DocModel, node: Node, lines: Line[]) => behind(doc, node.at, node.at + directParas(doc, node.at).length, lines);

export function debriefRequests(doc: DocModel, debrief: Debrief, now: Date, retry: boolean): DocRequest[] {
  if (retry && hasDebrief(parseJournal(doc, now).entries, debrief)) return [];
  const nodes = outline(doc, now);
  const { home, days } = findDays(nodes);
  const logs = nodes.filter((n) => n.isLog);
  const log = logs.find((n) => moodBlocks(doc, n, now).length > 0) ?? logs.find((n) => /\b(log|energy)\b|^\s*mood\s*$/i.test(n.para.text)) ?? null;
  const moods = log ? moodBlocks(doc, log, now) : [];
  const blocks = days.map((n) => blockOf(doc, n));
  const saidIn = (node: Node | null) => (node ? saidOrder(directParas(doc, node.at)) : 0);
  const hinted = saidOrder(doc.paras);
  const entryWay = direction(blocks.map((b) => b.date)) || saidIn(home);
  const moodWay = direction(moods.map((b) => b.date)) || saidIn(log);

  const body = entryFrom(debrief).lines;
  const entryAt = (heading: number, bullet: boolean): Line[] => [{ text: dayLabel(fromYmd(debrief.date)), heading }, ...body.map((text) => ({ text, bullet }))];

  const placeEntry = (): Insertion => {
    if (days.length > 0) {
      const filled = days.flatMap((n) => directParas(doc, n.at)).filter((p) => !blank(p));
      const bullet = filled.filter((p) => p.bullet !== null).length * 2 > filled.length;
      return amongst(doc, blocks, debrief.date, (entryWay || moodWay || hinted) > 0, entryAt(days[0].para.heading, bullet));
    }
    if (home) return underIntro(doc, home, entryAt(Math.min(home.para.heading + 1, 6), false));
    const tabId = log?.para.tabId ?? doc.paras[0]?.tabId;
    const last = doc.paras.findLast((p) => p.tabId === tabId);
    if (!last) throw new Error('that doc has no text area to write in');
    return after(last, [{ text: 'Entries', heading: 2 }, ...entryAt(3, false)]);
  };

  const placeMood = (): Insertion | null => {
    const text = moodLine(debrief);
    if (!log || !text) return null;
    if (moods.length === 0) return underIntro(doc, log, [{ text }]);
    const bullet = doc.paras[moods[0].first].bullet !== null;
    return amongst(doc, moods, debrief.date, (moodWay || entryWay || hinted) > 0, [{ text, bullet }]);
  };

  const entry = placeEntry();
  const mood = placeMood();
  if (!mood) return entry.requests;
  const upper = mood.tabId === entry.tabId && mood.index > entry.index ? [mood, entry] : [entry, mood];
  return upper.flatMap((x) => x.requests);
}
