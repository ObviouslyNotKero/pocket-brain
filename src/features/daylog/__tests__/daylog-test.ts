import AsyncStorage from '@react-native-async-storage/async-storage';
import { DemoBackend } from '../../../demo/backend';
import { demo, seed } from '../../../demo/data';
import { createOutbox, OutboxItem } from '../../../lib/outbox';
import { Settings } from '../../../types';
import { build, categoriesOf, categoryFor, DayLogPayload, defaultCategories, Entry, fmtMins, Form, lastEnd, onDay, parseTable, preview, shownCategories, timeByCategory, timesOf, withPending } from '../logic';
import { sendDayLog } from '../send';
import { loadDayLog } from '../sheet';

const header = ['date', 'start', 'end', 'mins', 'activity', 'category', 'notes', 'logged_at', 'source', 'tz'];
const settings = { links: { dayLog: 'book' } } as Settings;
const now = new Date(2026, 11, 6, 13, 30, 40);

const form = (change: Partial<Form> = {}): Form => ({ activity: 'Walk', category: '', notes: '', start: '13:00', end: '13:30', ...change });

const payload = (change: Partial<Form> = {}, at = now): DayLogPayload => {
  const built = build(form(change), [], at, 'UTC');
  if (!built.ok) throw new Error(built.problem);
  return built.entry;
};

const entry = (change: Partial<Entry> = {}): Entry => ({ date: '2026-12-06', start: '09:00', end: '10:00', mins: 60, activity: 'Read', category: '', notes: '', loggedAt: '', ...change });

const item = (p: DayLogPayload, attempts = 0): OutboxItem<DayLogPayload> => ({ id: `id-${p.activity}`, kind: 'dayLog', payload: p, createdAt: 0, attempts, error: null });

const openBox = () => {
  let n = 0;
  const box = createOutbox({ load: async () => [], save: async () => {}, newId: () => `id-${(n += 1)}`, now: () => 0 });
  box.start({ dayLog: sendDayLog }, () => settings);
  return box;
};

const book = (...rows: unknown[][]) => demo.addBook('book', { log: rows });
const rows = () => demo.rows('book', 'log');

beforeEach(async () => {
  await AsyncStorage.clear();
  seed(demo);
  demo.offline = false;
  demo.loseNextReply = false;
  book(header);
});

test('an entry lands as text dates and times with numeric minutes', async () => {
  await sendDayLog(item(payload({ category: 'Exercise', notes: 'park' })), settings);
  expect(rows()[1]).toEqual(['2026-12-06', '13:00', '13:30', 30, 'Walk', 'Exercise', 'park', '2026-12-06 13:30', 'app', 'UTC']);
});

test('reordered headers, aliases and extra columns are matched and old rows stay as they were', async () => {
  const head = ['Mood', 'What', 'Date', 'Start Time', 'Duration', 'Start', 'Time'];
  book([...head], ['good', 'Tea', 46362, 0.5, 10]);
  await sendDayLog(item(payload()), settings);
  expect(rows()).toEqual([head, ['good', 'Tea', 46362, 0.5, 10], ['', 'Walk', '2026-12-06', '', 30, '13:00', '']]);
});

test('an empty sheet reads as no entries and gets the default header on the first entry', async () => {
  book();
  expect(await loadDayLog('book')).toEqual([]);
  expect(rows()).toEqual([]);
  await sendDayLog(item(payload()), settings);
  expect(rows()[0]).toEqual(header);
  expect(await loadDayLog('book')).toMatchObject([{ activity: 'Walk', mins: 30 }]);
});

test('a sheet used for something else is refused and left alone', async () => {
  book(['name', 'price']);
  await expect(loadDayLog('book')).rejects.toThrow('date, start, activity');
  await expect(sendDayLog(item(payload()), settings)).rejects.toThrow('date, start, activity');
  expect(rows()).toEqual([['name', 'price']]);
});

test('serial dates and times read the same as text', async () => {
  book(header, [46362, 0.5625, 0.625, 90, 'Lunch', 'Meals', '', 46362.625, 'voice', 'UTC']);
  expect(await loadDayLog('book')).toEqual([entry({ start: '13:30', end: '15:00', mins: 90, activity: 'Lunch', category: 'Meals', loggedAt: '2026-12-06 15:00' })]);
});

test('malformed rows are skipped and gaps are worked out', () => {
  const parsed = parseTable({
    tab: 'log',
    header,
    rows: [
      [],
      ['someday', '09:00', '10:00', 60, 'Bad date'],
      ['2026-02-31', '09:00', '10:00', 60, 'No such day'],
      ['2026-12-06', '25:99', '10:00', 60, 'Bad start'],
      [1e300, -0.5, true, {}, null],
      ['2026-12-06', '09:00', '10:00', 60, ''],
      ['2026-12-06', '9:00', 'late', 'lots', 'Bad end'],
      ['2026-12-06', '09:00', '', 20, 'No end'],
      ['2026-12-06', '23:30', '00:15', '', 'No mins'],
      ['2026-12-06', '1:30 PM', '2:00 pm', '', 'Afternoon'],
    ],
  });
  expect(parsed.map((e) => [e.activity, e.start, e.end, e.mins])).toEqual([
    ['Bad end', '09:00', '09:00', 0],
    ['No end', '09:00', '09:20', 20],
    ['No mins', '23:30', '00:15', 45],
    ['Afternoon', '13:30', '14:00', 30],
  ]);
});

test('an end before the start crosses midnight and keeps the start date', () => {
  expect(payload({ start: '23:00', end: '07:15' })).toMatchObject({ date: '2026-12-05', start: '23:00', end: '07:15', mins: 495 });
  expect(preview({ start: '23:00', end: '07:15' }, now)).toBe('8h 15m, from Sat 5 Dec');
});

test('a moment has no minutes and typed digits become a time', () => {
  expect(payload({ start: '930', end: '0930' })).toMatchObject({ start: '09:30', end: '09:30', mins: 0 });
});

test.each([
  ['no activity', { activity: '  ' }],
  ['an hour that does not exist', { start: '24:00' }],
  ['a minute that does not exist', { end: '12:60' }],
  ['a half typed time', { end: '12:' }],
  ['an end in the future', { end: '13:31' }],
])('%s is refused', (_, change) => {
  expect(build(form(change), [], now, 'UTC').ok).toBe(false);
});

test('a lost reply then a retry writes one row', async () => {
  const box = openBox();
  demo.loseNextReply = true;
  await box.add('dayLog', payload());
  await box.flush();
  await box.flush();
  expect(box.items()).toEqual([]);
  expect(rows()).toHaveLength(2);
});

test('a retry knows its row after the sheet turned it into numbers', async () => {
  demo.loseNextReply = true;
  await expect(sendDayLog(item(payload()), settings)).rejects.toThrow();
  rows()[1] = [46362, 13 / 24, 13.5 / 24, 30, 'Walk', '', '', 46362 + 13.5 / 24, 'app', 'UTC'];
  await sendDayLog(item(payload(), 1), settings);
  expect(rows()).toHaveLength(2);
});

test('a retry is recognised in a sheet with only the needed columns', async () => {
  book(['activity', 'time', 'date']);
  demo.loseNextReply = true;
  await expect(sendDayLog(item(payload()), settings)).rejects.toThrow();
  await sendDayLog(item(payload(), 1), settings);
  expect(rows()).toHaveLength(2);
});

test('a late retry keeps the original time', async () => {
  const box = openBox();
  demo.offline = true;
  await box.add('dayLog', payload());
  await box.flush();
  expect(rows()).toHaveLength(1);
  expect(box.items()[0].error).toBe('no connection');
  demo.offline = false;
  await box.flush();
  expect(rows()[1]).toEqual(['2026-12-06', '13:00', '13:30', 30, 'Walk', '', '', '2026-12-06 13:30', 'app', 'UTC']);
});

test('two identical entries on purpose both land', async () => {
  const box = openBox();
  await box.add('dayLog', payload());
  await box.add('dayLog', payload());
  await box.flush();
  expect(rows()).toHaveLength(3);
});

test('categories are ranked by use, merged across case and capped at eight', () => {
  const used = ['Work', 'meals', 'Meals', 'meals', 'work', '', 'a', 'b', 'c', 'd', 'e', 'f', 'g'].map((category) => entry({ category }));
  expect(categoriesOf(used)).toEqual(['meals', 'Work', 'a', 'b', 'c', 'd', 'e', 'f']);
  expect(categoriesOf([])).toEqual(defaultCategories);
  expect(build(form({ category: ' WORK ' }), ['meals', 'Work'], now, 'UTC')).toMatchObject({ entry: { category: 'Work' } });
});

test('the default block runs from the last end today until now', () => {
  const list = [entry(), entry({ start: '08:00', end: '08:30' }), entry({ start: '14:00', end: '15:00' })];
  expect(timesOf({ mode: 'auto' }, lastEnd(list, now), now)).toEqual({ start: '10:00', end: '13:30' });
  expect(timesOf({ mode: 'now' }, lastEnd(list, now), now)).toEqual({ start: '13:30', end: '13:30' });
  expect(lastEnd([entry({ date: '2026-12-05', start: '23:00', end: '07:00' })], now)).toBe('07:00');
  expect(timesOf({ mode: 'auto' }, lastEnd([entry({ date: '2026-12-05' })], now), now)).toEqual({ start: '13:30', end: '13:30' });
});

test('a day lists newest first with time per category', () => {
  const list = [entry({ category: 'Work' }), entry({ start: '11:00', mins: 80, activity: 'Call', category: 'work' }), entry({ start: '12:00', mins: 15, activity: 'Nap' }), entry({ date: '2026-12-05' })];
  const day = onDay(list, '2026-12-06');
  expect(day.map((e) => e.activity)).toEqual(['Nap', 'Call', 'Read']);
  expect(timeByCategory(day).map((c) => [c.label.toLowerCase(), c.mins])).toEqual([
    ['work', 140],
    ['no category', 15],
  ]);
  expect([fmtMins(80), fmtMins(120), fmtMins(5)]).toEqual(['1h 20m', '2h', '5 min']);
});

test('a waiting entry shows at once and a retry that already landed shows once', () => {
  const p = payload();
  expect(withPending([p], [item(p)], {}).map((e) => !!e.waiting)).toEqual([false, true]);
  expect(withPending([p], [item(p, 1)], { [item(p).id]: 0 }).map((e) => !!e.waiting)).toEqual([true]);
});

test('the second of two identical entries survives a failed first send', async () => {
  const first = payload();
  await sendDayLog(item(first), settings);
  const second = payload();
  demo.offline = true;
  const again = (attempts: number) => ({ ...item(second, attempts), id: 'second' });
  await expect(sendDayLog(again(0), settings)).rejects.toThrow();
  demo.offline = false;
  await sendDayLog(again(1), settings);
  expect(rows()).toHaveLength(3);
  await sendDayLog(again(2), settings);
  expect(rows()).toHaveLength(3);
});

test('just after midnight a block that ended last night goes under yesterday', () => {
  const late = new Date(2026, 11, 6, 0, 10);
  expect(payload({ start: '22:00', end: '23:50' }, late)).toMatchObject({ date: '2026-12-05', mins: 110 });
  expect(payload({ start: '23:50', end: '00:10' }, late)).toMatchObject({ date: '2026-12-05', mins: 20 });
  expect(payload({ start: '00:00', end: '00:10' }, late)).toMatchObject({ date: '2026-12-06', mins: 10 });
  expect(preview({ start: '22:00', end: '23:50' }, late)).toBe('1h 50m, from Sat 5 Dec');
});

test('undoing one of two identical entries does not make the other land twice', async () => {
  const box = openBox();
  box.start({ dayLog: sendDayLog }, () => null);
  const first = await box.add('dayLog', payload());
  await box.add('dayLog', payload());
  await box.remove(first.id);
  box.start({ dayLog: sendDayLog }, () => settings);
  demo.loseNextReply = true;
  await box.flush();
  await box.flush();
  expect(box.items()).toEqual([]);
  expect(rows()).toHaveLength(2);
});

test('an undone entry that had landed does not swallow the identical one after it', async () => {
  const box = openBox();
  demo.loseNextReply = true;
  const first = await box.add('dayLog', payload());
  await box.flush();
  const second = payload();
  demo.offline = true;
  await box.remove(first.id);
  await box.add('dayLog', second);
  await box.flush();
  demo.offline = false;
  await box.flush();
  expect(rows()).toHaveLength(3);
});

test('the second of two identical entries is kept in a sheet with only the needed columns', async () => {
  book(['activity', 'time', 'date']);
  const box = openBox();
  await box.add('dayLog', payload());
  await box.flush();
  const second = payload();
  demo.offline = true;
  await box.add('dayLog', second);
  await box.flush();
  demo.offline = false;
  await box.flush();
  expect(rows()).toHaveLength(3);
});

test('an entry waiting while the link changes lands once in the new sheet', async () => {
  await sendDayLog(item(payload()), settings);
  demo.addBook('next', { log: [header] });
  const moved = { links: { dayLog: 'next' } } as Settings;
  const second = { ...item(payload()), id: 'second' };
  demo.beforeWrite = () => {
    demo.loseNextReply = true;
  };
  await expect(sendDayLog(second, moved)).rejects.toThrow();
  await sendDayLog({ ...second, attempts: 1 }, moved);
  expect(demo.rows('next', 'log')).toHaveLength(2);
  expect(rows()).toHaveLength(2);
});

test('text that looks like a formula goes to Google as raw text', async () => {
  const sent: string[] = [];
  const spy = jest.spyOn(demo, 'handle').mockImplementation(async (url, init) => {
    if (init?.method === 'POST') sent.push(url);
    return DemoBackend.prototype.handle.call(demo, url, init);
  });
  await sendDayLog(item(payload({ activity: '=1+1', notes: '+44 called' })), settings);
  spy.mockRestore();
  expect(sent).toEqual([expect.stringContaining('valueInputOption=RAW')]);
  expect(rows()[1]).toEqual(expect.arrayContaining(['=1+1', '+44 called']));
});

test.each([
  [{ start: '23:50', end: '00:20' }],
  [{ start: '00:00', end: '00:15' }],
  [{ start: '23:00', end: '03:59' }],
])('just after midnight an end a little later than now is refused: %o', (times) => {
  expect(build(form(times), [], new Date(2026, 11, 6, 0, 10), 'UTC')).toEqual({ ok: false, problem: "End time can't be in the future" });
});

test('a crash after the count is stored and before the row is sent still sends it once', async () => {
  await sendDayLog({ ...item(payload()), id: 'first' }, settings);
  const append = jest.spyOn(demo, 'handle').mockImplementation((url, init) => {
    if (init?.method === 'POST') throw new Error('killed');
    return DemoBackend.prototype.handle.call(demo, url, init);
  });
  await expect(sendDayLog(item(payload()), settings)).rejects.toThrow('killed');
  append.mockRestore();
  await sendDayLog(item(payload(), 1), settings);
  expect(rows()).toHaveLength(3);
  await sendDayLog(item(payload(), 2), settings);
  expect(rows()).toHaveLength(3);
});

test.each([[false], [true]])('rows another tool adds between two tries change nothing, first try landed: %s', async (landed) => {
  const other = (activity: string) => ['2026-12-06', '13:00', '13:30', 30, activity, '', '', '2026-12-06 13:30', 'voice', 'UTC'];
  rows().push(other('Nap'));
  demo.loseNextReply = landed;
  const write = jest.spyOn(demo, 'handle').mockImplementation((url, init) => {
    if (!landed && init?.method === 'POST') throw new TypeError('Network request failed');
    return DemoBackend.prototype.handle.call(demo, url, init);
  });
  await expect(sendDayLog(item(payload()), settings)).rejects.toThrow();
  write.mockRestore();
  rows().push(other('Call'), other('Tea'));
  await sendDayLog(item(payload(), 1), settings);
  expect(rows().map((r) => r[4]).sort()).toEqual(['Call', 'Nap', 'Tea', 'Walk', 'activity']);
});

test('a lost entry is still recognised after another entry was sent', async () => {
  demo.loseNextReply = true;
  const lost = { ...item(payload()), id: 'lost' };
  await expect(sendDayLog(lost, settings)).rejects.toThrow();
  await sendDayLog(item(payload({ activity: 'Read' })), settings);
  await sendDayLog({ ...lost, attempts: 1 }, settings);
  expect(rows().map((r) => r[4])).toEqual(['activity', 'Walk', 'Read']);
});

test('of two identical entries the sent one stays on show while the other waits', () => {
  const sent = payload();
  const waiting = { ...item(payload(), 1), id: 'second', error: 'no connection' };
  const shown = (list: Entry[], before: Record<string, number>) => withPending(list, [waiting], before).map((e) => e.waiting?.id ?? 'sent');
  expect(shown([sent], {})).toEqual(['sent', 'second']);
  expect(shown([sent], { second: 1 })).toEqual(['sent', 'second']);
  expect(shown([sent, sent], { second: 1 })).toEqual(['sent', 'second']);
  expect(shown([sent], { second: 0 })).toEqual(['second']);
});

test('typing an activity logged before picks the category it had last time', () => {
  const entries = [
    entry({ date: '2026-12-05', start: '09:00', activity: 'Wrote the report', category: 'Study' }),
    entry({ date: '2026-12-06', start: '08:00', activity: 'wrote the report ', category: 'Work' }),
    entry({ date: '2026-12-06', start: '07:00', activity: 'Wrote the report', category: 'Chores' }),
    entry({ date: '2026-12-06', start: '10:00', activity: 'Walk', category: '' }),
  ];
  expect(categoryFor(entries, '  Wrote The Report')).toBe('Work');
  expect(categoryFor(entries, 'Walk')).toBeNull();
  expect(categoryFor(entries, 'Lunch')).toBeNull();
  expect(categoryFor(entries, '')).toBeNull();
});

test('the form shows the four most used categories with More for the rest', () => {
  const eight = ['Work', 'Sleep', 'Meals', 'Exercise', 'Chores', 'Social', 'Rest', 'Travel'];
  expect(shownCategories(eight, '', false)).toEqual({ chips: ['Work', 'Sleep', 'Meals', 'Exercise'], more: true });
  expect(shownCategories(eight, 'Travel', false)).toEqual({ chips: ['Work', 'Sleep', 'Meals', 'Exercise', 'Travel'], more: true });
  expect(shownCategories(eight, 'Reading', false)).toEqual({ chips: ['Work', 'Sleep', 'Meals', 'Exercise', 'Reading'], more: true });
  expect(shownCategories(eight, '', true)).toEqual({ chips: eight, more: false });
  expect(shownCategories(eight.slice(0, 3), 'Reading', false)).toEqual({ chips: [...eight.slice(0, 3), 'Reading'], more: false });
  expect(shownCategories(eight.slice(0, 5), '', false)).toEqual({ chips: eight.slice(0, 5), more: false });
});
