import { DemoBackend } from '../../demo/backend';
import { demo, seed } from '../../demo/data';
import { demoIds } from '../../demo/ids';
import { appendRecord, ensureTab, findTab, readRows, toRow } from '../table';
import { asDate, asTime } from '../values';

beforeEach(() => {
  seed(demo);
});

test('a tab is found by its columns, whatever their order or case', async () => {
  demo.addBook('book', { "Bob's notes": [['x']], Days: [['Notes', 'Start Time', 'Date']] });
  expect(await findTab('book', [['date'], ['start', 'start_time']])).toEqual({ tab: 'Days', header: ['notes', 'start_time', 'date'] });
});

test('a row lands under the matching headers and leaves unknown columns empty', async () => {
  const at = (await findTab(demoIds.dayLog, [['date'], ['activity']]))!;
  const row = toRow(['mood', ...at.header], { date: '2026-01-02', activity: 'Walk', mins: 0 });
  expect(row).toEqual(['', '2026-01-02', '', '', 0, 'Walk', '', '', '', '', '']);
  await appendRecord(demoIds.dayLog, at, toRow(at.header, { date: '2026-01-02', activity: 'Walk' }));
  const { rows } = await readRows(demoIds.dayLog, at);
  expect(rows[rows.length - 1].slice(0, 5)).toEqual(['2026-01-02', '', '', '', 'Walk']);
});

test('an empty sheet gets headers and a sheet in use is left alone', async () => {
  demo.addBook('empty', { Sheet1: [] });
  expect(await ensureTab('empty', [['date']], [], ['date', 'what'])).toEqual({ tab: 'Sheet1', header: ['date', 'what'] });
  demo.addBook('other', { Sheet1: [['name', 'price']] });
  await expect(ensureTab('other', [['date']], [], ['date'])).rejects.toThrow('no tab in that sheet');
  expect(demo.rows('other', 'Sheet1')).toEqual([['name', 'price']]);
});

test('dates and times read the same as text or as sheet numbers', () => {
  expect([asDate('2026-12-06'), asDate(46362), asDate(46362.99)]).toEqual(['2026-12-06', '2026-12-06', '2026-12-06']);
  expect([asTime('9:05'), asTime(0.5625), asTime('')]).toEqual(['09:05', '13:30', '']);
});

test('a chart tab, which has no cells, is not searched for columns', async () => {
  demo.addBook('book', { Days: [['date']] });
  const spy = jest.spyOn(demo, 'handle').mockImplementation(async (url, init) => {
    if (url.includes('fields=')) {
      const sheets = [{ properties: { title: 'Chart1', sheetType: 'OBJECT' } }, { properties: { title: 'Days', sheetType: 'GRID' } }];
      return { ok: true, status: 200, json: async () => ({ sheets }) } as Response;
    }
    return DemoBackend.prototype.handle.call(demo, url, init);
  });
  const found = await findTab('book', [['date']]).finally(() => spy.mockRestore());
  expect(found).toEqual({ tab: 'Days', header: ['date'] });
});
