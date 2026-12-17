import { googleApi, isStale, post } from './api';

const base = 'https://docs.googleapis.com/v1/documents';

type Span = { at: number; length: number; start: number; end: number; run: boolean };

export type Para = {
  start: number;
  end: number;
  text: string;
  heading: number;
  bullet: number | null;
  struck: boolean;
  tabId: string;
  pinned?: boolean;
  spans?: Span[];
};

export type DocModel = { id: string; title: string; revision: string; paras: Para[] };
export type Section = { heading: Para; body: Para[] };
export type DocRequest = Record<string, unknown>;
export type Line = { text: string; heading?: number; bullet?: boolean };

const level = (style: string | undefined) => Number(style?.match(/^HEADING_(\d)$/)?.[1] ?? 0);

const flatTabs = (tabs: any[]): any[] => tabs.flatMap((t) => [t, ...flatTabs(t.childTabs ?? [])]);

const words = (e: any): string =>
  e.textRun?.content ?? e.richLink?.richLinkProperties?.title ?? e.person?.personProperties?.name ?? e.dateElement?.dateElementProperties?.displayText ?? '';

function spansOf(elements: any[]): Span[] {
  let at = 0;
  return elements.map((e) => {
    const span = { at, length: words(e).length, start: e.startIndex ?? 0, end: e.endIndex, run: !!e.textRun };
    at += span.length;
    return span;
  });
}

export function parseDoc(json: any): DocModel {
  const paras: Para[] = [];
  for (const tab of flatTabs(json.tabs ?? [])) {
    const content: any[] = tab.documentTab?.body?.content ?? [];
    for (const [i, block] of content.entries()) {
      if (!block.paragraph) continue;
      const elements: any[] = block.paragraph.elements ?? [];
      const visible = elements.map((e) => e.textRun).filter((r) => r?.content.trim());
      paras.push({
        start: block.startIndex ?? 0,
        end: block.endIndex,
        text: elements.map(words).join('').replace(/\n$/, '').replace(/\u000b/g, ' '),
        heading: level(block.paragraph.paragraphStyle?.namedStyleType),
        bullet: block.paragraph.bullet ? (block.paragraph.bullet.nestingLevel ?? 0) : null,
        struck: visible.length > 0 && visible.every((r) => r.textStyle?.strikethrough === true),
        tabId: tab.tabProperties?.tabId ?? '',
        pinned: !content[i + 1]?.paragraph,
        spans: spansOf(elements),
      });
    }
  }
  return { id: json.documentId, title: json.title ?? '', revision: json.revisionId ?? '', paras };
}

export function sections(doc: DocModel, match: RegExp): Section[] {
  const out: Section[] = [];
  doc.paras.forEach((p, i) => {
    if (p.heading === 0 || !match.test(p.text)) return;
    const rest = doc.paras.slice(i + 1);
    const stop = rest.findIndex((x) => x.tabId !== p.tabId || (x.heading > 0 && x.heading <= p.heading));
    out.push({ heading: p, body: stop < 0 ? rest : rest.slice(0, stop) });
  });
  return out;
}

const range = (p: Para, startIndex: number, endIndex: number) => ({ startIndex, endIndex, ...(p.tabId ? { tabId: p.tabId } : {}) });

export const plain = (text: string) =>
  text
    .replace(/\s*[\r\n]+\s*/g, ' ')
    .replace(/[\u0000-\u0008\u000c-\u001f\ue000-\uf8ff]/g, '')
    .trim();

export function insertAfter(anchor: Para, lines: Line[]): DocRequest[] {
  const clean = lines.map((l) => ({ ...l, text: plain(l.text) }));
  const at = anchor.end - 1;
  const requests: DocRequest[] = [
    {
      insertText: {
        location: { index: at, ...(anchor.tabId ? { tabId: anchor.tabId } : {}) },
        text: clean.map((l) => `\n${l.text}`).join(''),
      },
    },
  ];
  let start = anchor.end;
  for (const l of clean) {
    const whole = range(anchor, start, start + l.text.length + 1);
    const leaveList = anchor.bullet != null && (!l.bullet || anchor.bullet > 0);
    if (leaveList) requests.push({ deleteParagraphBullets: { range: whole } });
    requests.push({
      updateParagraphStyle: {
        range: whole,
        paragraphStyle: { namedStyleType: l.heading ? `HEADING_${l.heading}` : 'NORMAL_TEXT' },
        fields: leaveList ? 'namedStyleType,indentStart,indentFirstLine' : 'namedStyleType',
      },
    });
    if (l.text) requests.push({ updateTextStyle: { range: range(anchor, start, start + l.text.length), textStyle: {}, fields: '*' } });
    if (l.bullet && (anchor.bullet == null || leaveList)) requests.push({ createParagraphBullets: { range: whole, bulletPreset: 'BULLET_DISC_CIRCLE_SQUARE' } });
    start = whole.endIndex;
  }
  return requests;
}

export const strike = (p: Para, on: boolean): DocRequest[] => [
  { updateTextStyle: { range: range(p, p.start, p.end - 1), textStyle: on ? { strikethrough: true } : {}, fields: 'strikethrough' } },
];

export function removePara(p: Para): DocRequest[] {
  const r = p.pinned ? range(p, p.start, p.end - 1) : range(p, p.start, p.end);
  return r.endIndex > r.startIndex ? [{ deleteContentRange: { range: r } }] : [];
}

function indexAt(p: Para, offset: number): number {
  const s = p.spans?.find((x) => offset <= x.at + x.length);
  if (!s) return p.start + offset;
  if (s.run || offset === s.at) return s.start + offset - s.at;
  return s.end;
}

export function removeText(p: Para, from: number): DocRequest[] {
  const r = range(p, indexAt(p, from), p.end - 1);
  return r.endIndex > r.startIndex ? [{ deleteContentRange: { range: r } }] : [];
}

export const getDoc = async (id: string): Promise<DocModel> => parseDoc(await googleApi(`${base}/${id}?includeTabsContent=true`));

export async function editDoc(id: string, plan: (doc: DocModel) => DocRequest[] | Promise<DocRequest[]>): Promise<void> {
  for (let tries = 0; ; tries += 1) {
    const doc = await getDoc(id);
    const requests = await plan(doc);
    if (requests.length === 0) return;
    try {
      await post(`${base}/${id}:batchUpdate`, { requests, ...(doc.revision ? { writeControl: { requiredRevisionId: doc.revision } } : {}) });
      return;
    } catch (e) {
      if (!isStale(e) || tries >= 3) throw e;
    }
  }
}
