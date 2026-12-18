export type DemoPara = { text: string; heading?: number; bullet?: boolean; struck?: boolean; level?: number; chip?: string; tableAfter?: boolean };
type ParaProps = { heading: number; list: boolean; level?: number; indent?: boolean };
type Unit = { c: string; strike: boolean; para?: ParaProps; chip?: string; table?: boolean };
type Doc = { title: string; units: Unit[]; more?: Unit[][]; revision: number };
export type DemoRing = { days: Record<string, unknown>; status: number };
export type DemoEvent = { calendar: string; id: string; summary: string; location?: string; start: object; end: object };

const json = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) }) as Response;
const bad = (message: string, status = 400) => json({ error: { message } }, status);

const unitsFrom = (paras: DemoPara[]): Unit[] =>
  paras.flatMap((p) => [
    ...(p.chip ? [{ c: '\ufffc', strike: false, chip: p.chip }] : []),
    ...p.text.split('').map((c) => ({ c, strike: !!p.struck })),
    { c: '\n', strike: false, para: { heading: p.heading ?? 0, list: !!p.bullet, level: p.level ?? 0 } },
    ...(p.tableAfter ? Array.from({ length: 4 }, () => ({ c: '', strike: false, table: true })) : []),
  ]);

const tabsOf = (doc: Doc): Unit[][] => [doc.units, ...(doc.more ?? [])];

function renderBody(units: Unit[]) {
  const content: unknown[] = [{ endIndex: 1, sectionBreak: {} }];
  let start = 0;
  units.forEach((u, i) => {
    if (u.table) {
      if (!units[i + 1]?.table) {
        content.push({ startIndex: start + 1, endIndex: i + 2, table: {} });
        start = i + 1;
      }
      return;
    }
    if (!u.para) return;
    const elements: any[] = [];
    for (let k = start; k <= i; k += 1) {
      const unit = units[k];
      const last = elements[elements.length - 1];
      if (unit.chip) {
        elements.push({ startIndex: k + 1, endIndex: k + 2, richLink: { richLinkProperties: { title: unit.chip } } });
      } else if (last?.textRun && !!last.textRun.textStyle.strikethrough === unit.strike) {
        last.textRun.content += unit.c;
        last.endIndex = k + 2;
      } else {
        elements.push({ startIndex: k + 1, endIndex: k + 2, textRun: { content: unit.c, textStyle: unit.strike ? { strikethrough: true } : {} } });
      }
    }
    content.push({
      startIndex: start + 1,
      endIndex: i + 2,
      paragraph: {
        elements,
        paragraphStyle: { namedStyleType: u.para.heading ? `HEADING_${u.para.heading}` : 'NORMAL_TEXT' },
        ...(u.para.list ? { bullet: { listId: 'kix.demo', ...(u.para.level ? { nestingLevel: u.para.level } : {}) } } : {}),
      },
    });
    start = i + 1;
  });
  return { content };
}

function renderDoc(id: string, doc: Doc) {
  return {
    documentId: id,
    title: doc.title,
    revisionId: `r${doc.revision}`,
    tabs: tabsOf(doc).map((units, i) => ({ tabProperties: { tabId: `t.${i}`, title: doc.title }, documentTab: { body: renderBody(units), lists: {} } })),
  };
}

function parasIn(units: Unit[], from: number, to: number): ParaProps[] {
  const out: ParaProps[] = [];
  for (let i = from; i < units.length; i += 1) {
    const { para } = units[i];
    if (!para) continue;
    out.push(para);
    if (i >= to - 1) break;
  }
  return out;
}

const stripped = /[\u0000-\u0008\u000c-\u001f\ue000-\uf8ff]/g;

function applyTo(tabs: Unit[][], request: any): string | null {
  const [name] = Object.keys(request);
  const r = request[name];
  const { tabId } = r.location ?? r.range;
  const units = tabs[tabId ? Number(tabId.slice(2)) : 0];
  if (!units) return `tab ${tabId} not found`;
  if (name === 'insertText') {
    const at = r.location.index - 1;
    if (at < 0 || at >= units.length || units[at].table) return 'insertText index out of bounds';
    const para = units.slice(at).find((u) => u.para)!.para!;
    const before = units[at - 1];
    const strike = before && !before.para ? before.strike : units[at].strike;
    const added = r.text.replace(stripped, '').split('').map((c: string) => (c === '\n' ? { c, strike: false, para: { ...para } } : { c, strike }));
    units.splice(at, 0, ...added);
    return null;
  }
  const from = r.range.startIndex - 1;
  const to = r.range.endIndex - 1;
  if (from < 0 || to > units.length || from >= to) return `${name} range out of bounds`;
  switch (name) {
    case 'deleteContentRange':
      if (to === units.length) return 'cannot delete the newline at the end of the segment';
      if (units[to]?.table && !units[to - 1].table) return 'cannot delete the newline before a table without deleting the table';
      units.splice(from, to - from);
      return null;
    case 'updateTextStyle':
      for (const u of units.slice(from, to)) if (!u.para) u.strike = !!r.textStyle.strikethrough;
      return null;
    case 'updateParagraphStyle':
      for (const p of parasIn(units, from, to)) {
        const fields = r.fields.split(',');
        if (fields.includes('namedStyleType')) p.heading = Number(r.paragraphStyle.namedStyleType.match(/HEADING_(\d)/)?.[1] ?? 0);
        if (fields.includes('indentStart') && fields.includes('indentFirstLine') && !r.paragraphStyle.indentStart) p.indent = false;
      }
      return null;
    case 'createParagraphBullets':
      for (const p of parasIn(units, from, to)) {
        if (!p.list) p.level = 0;
        p.list = true;
      }
      return null;
    case 'deleteParagraphBullets':
      for (const p of parasIn(units, from, to)) {
        if (p.list) p.indent = true;
        p.list = false;
        p.level = 0;
      }
      return null;
    default:
      return `unknown request ${name}`;
  }
}

const colIndex = (letters: string) => [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

function parseRange(range: string) {
  const m = range.match(/^(?:'((?:[^']|'')+)'|([^!]+))!([A-Z]*)(\d*)(?::([A-Z]*)(\d*))?$/);
  if (!m) return null;
  const single = !range.slice(range.lastIndexOf('!')).includes(':');
  const c0 = m[3] ? colIndex(m[3]) : 0;
  const r0 = m[4] ? Number(m[4]) - 1 : 0;
  return {
    tab: (m[1] ?? m[2]).replace(/''/g, "'"),
    c0,
    r0,
    c1: single ? c0 : m[5] ? colIndex(m[5]) : 701,
    r1: single ? r0 : m[6] ? Number(m[6]) - 1 : 100000,
  };
}

const trimRow = (row: unknown[]) => {
  const out = row.map((x) => x ?? '');
  while (out.length > 0 && out[out.length - 1] === '') out.pop();
  return out;
};

type Book = Map<string, unknown[][]>;

const locate = (book: Book, range: string) => {
  const at = parseRange(range);
  const rows = at && book.get(at.tab);
  return at && rows ? { ...at, rows } : null;
};

function readRange(book: Book, range: string): unknown[][] | null {
  const at = locate(book, range);
  if (!at) return null;
  const out = at.rows.slice(at.r0, at.r1 + 1).map((row) => trimRow(row.slice(at.c0, at.c1 + 1)));
  while (out.length > 0 && out[out.length - 1].length === 0) out.pop();
  return out;
}

function writeRange(book: Book, range: string, values: unknown[][]): boolean {
  const at = locate(book, range);
  if (!at) return false;
  values.forEach((v, i) => {
    while (at.rows.length <= at.r0 + i) at.rows.push([]);
    const row = at.rows[at.r0 + i];
    v.forEach((c, k) => {
      while (row.length <= at.c0 + k) row.push('');
      if (c != null) row[at.c0 + k] = c;
    });
  });
  return true;
}

export class DemoBackend {
  docs = new Map<string, Doc>();
  books = new Map<string, Book>();
  calendars: { id: string; summary: string; selected?: boolean; primary?: boolean; backgroundColor?: string }[] = [];
  events: DemoEvent[] = [];
  ring: DemoRing = { days: {}, status: 200 };
  offline = false;
  loseNextReply = false;
  deliverTwice = false;
  beforeWrite: (() => void) | null = null;

  owns(url: string) {
    return /^https:\/\/((docs|sheets|www)\.googleapis|partner\.ultrahuman)\.com\//.test(url);
  }

  addDoc(id: string, title: string, paras: DemoPara[], ...more: DemoPara[][]) {
    this.docs.set(id, { title, units: unitsFrom(paras), more: more.map(unitsFrom), revision: 1 });
  }

  addBook(id: string, tabs: Record<string, unknown[][]>) {
    this.books.set(id, new Map(Object.entries(tabs)));
  }

  lines(id: string, tab = 0): string[] {
    const text = tabsOf(this.docs.get(id)!)[tab].map((u) => u.c);
    return text.join('').replace(/\n$/, '').split('\n');
  }

  rows(id: string, tab: string): unknown[][] {
    return this.books.get(id)!.get(tab)!;
  }

  async handle(url: string, init: RequestInit = {}): Promise<Response> {
    if (this.offline) throw new TypeError('Network request failed');
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const writing = init.method === 'POST';
    if (writing && this.beforeWrite) {
      const hook = this.beforeWrite;
      this.beforeWrite = null;
      hook();
    }
    if (writing && this.deliverTwice) {
      this.deliverTwice = false;
      this.route(new URL(url), body);
    }
    const res = this.route(new URL(url), body);
    if (writing && this.loseNextReply) {
      this.loseNextReply = false;
      throw new TypeError('Network request failed');
    }
    return res;
  }

  private route(url: URL, body: any): Response {
    if (url.hostname.startsWith('docs')) return this.docRoute(decodeURIComponent(url.pathname), body);
    if (url.hostname.startsWith('sheets')) return this.sheetRoute(decodeURIComponent(url.pathname), url.searchParams, body);
    if (url.hostname.startsWith('partner')) return this.ringRoute(url.searchParams);
    return this.calendarRoute(url.pathname, url.searchParams);
  }

  private docRoute(path: string, body: any): Response {
    const [, id, action] = path.match(/^\/v1\/documents\/([^:]+)(?::(\w+))?$/) ?? [];
    const doc = this.docs.get(id);
    if (!doc) return bad('not found', 404);
    if (!action) return json(renderDoc(id, doc));
    const needed = body.writeControl?.requiredRevisionId;
    if (needed && needed !== `r${doc.revision}`) return bad('The required revision ID does not match the latest revision.');
    const next = tabsOf(doc).map((units) => units.map((u) => (u.para ? { ...u, para: { ...u.para } } : { ...u })));
    for (const r of body.requests) {
      const problem = applyTo(next, r);
      if (problem) return bad(problem);
    }
    const [units, ...more] = next;
    doc.units = units;
    doc.more = more;
    doc.revision += 1;
    return json({ documentId: id, replies: [] });
  }

  private sheetRoute(path: string, q: URLSearchParams, body: any): Response {
    const [, id, rest] = path.match(/^\/v4\/spreadsheets\/([^/:]+)(.*)$/) ?? [];
    const book = this.books.get(id);
    if (!book) return bad('not found', 404);
    if (rest === '') return json({ sheets: [...book.keys()].map((title) => ({ properties: { title } })) });
    if (rest === ':batchUpdate') {
      for (const r of body.requests) book.set(r.addSheet.properties.title, []);
      return json({});
    }
    if (rest === '/values:batchGet') {
      const found = q.getAll('ranges').map((range) => ({ range, values: readRange(book, range) }));
      const missing = found.find((f) => f.values === null);
      return missing ? bad(`Unable to parse range: ${missing.range}`) : json({ valueRanges: found });
    }
    if (rest === '/values:batchUpdate') {
      return body.data.every((d: any) => writeRange(book, d.range, d.values)) ? json({}) : bad('Unable to parse range');
    }
    const [, range, action] = rest.match(/^\/values\/(.+):(append|clear)$/) ?? [];
    const at = range ? locate(book, range) : null;
    if (!at) return bad('Unable to parse range');
    if (action === 'append') at.rows.push(...body.values.map((v: unknown[]) => [...v]));
    else for (const row of at.rows.slice(at.r0, at.r1 + 1)) row.fill('', at.c0, at.c1 + 1);
    return json({});
  }

  private ringRoute(q: URLSearchParams): Response {
    if (this.ring.status !== 200) return json({ error: 'demo' }, this.ring.status);
    const from = Number(q.get('start_epoch')) * 1000;
    const to = Number(q.get('end_epoch')) * 1000;
    const metrics = Object.fromEntries(
      Object.entries(this.ring.days).filter(([date]) => {
        const at = Date.parse(`${date}T00:00:00`);
        return at >= from && at <= to;
      }),
    );
    return json({ data: { metrics }, error: null, status: 200 });
  }

  private calendarRoute(path: string, q: URLSearchParams): Response {
    if (path.endsWith('/calendarList')) return json({ items: this.calendars });
    const [, id] = path.match(/\/calendars\/([^/]+)\/events$/) ?? [];
    if (!id) return bad('not found', 404);
    const from = Date.parse(q.get('timeMin') ?? '');
    const to = Date.parse(q.get('timeMax') ?? '');
    const when = (x: any) => Date.parse(x.dateTime ?? `${x.date}T00:00:00`);
    const items = this.events
      .filter((e) => e.calendar === decodeURIComponent(id) && when(e.end) > from && when(e.start) < to)
      .map(({ calendar: _, ...e }) => ({ status: 'confirmed', ...e }));
    return json({ items });
  }
}
