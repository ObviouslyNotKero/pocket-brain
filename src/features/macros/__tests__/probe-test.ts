import { demo, seed } from '../../../demo/data';
import { createOutbox } from '../../../lib/outbox';
import { mutateRemote, refreshRemote } from '../../../lib/remote';
import { Settings } from '../../../types';
import { loadMacros, macrosKey } from '../data';
import { amountText, blankDraft, dayEntries, FoodLog, MealPayload, readDraft, setField, setName, totalOf, undoMessage, undoTarget, withTwins } from '../logic';
import { sendMeal } from '../send';
const at = (s: number, name = 'soup') => { const r = readDraft(setField(setName(blankDraft, name), 'kcal', '300'), new Date(2026, 0, 2, 12, 30, s), 'UTC'); if (!r.ok) throw 0; return r.meal; };
const openBox = (id: string) => { let n = 0; const box = createOutbox({ load: async () => [], save: async () => {}, newId: () => `m${(n += 1)}`, now: () => 0 }); box.start({ meal: sendMeal }, () => ({ links: { macros: id } }) as Settings); return box; };
const head = ['date', 'time', 'food', 'kcal'];
const other = ['date', 'food', 'kcal', 'issue'];
const full = [...head, 'logged_at'];
beforeEach(() => { demo.offline = false; demo.loseNextReply = false; seed(demo); });
const cached = async (id: string) => { let out: FoodLog | null = null; await mutateRemote<FoodLog>(macrosKey(id), (d) => (out = d)); return out as FoodLog | null; };

test('twins without logged_at', async () => {
  demo.addBook('a', { log: [head] });
  const box = openBox('a');
  await box.add('meal', at(1)); await box.flush();
  demo.offline = true; await box.add('meal', withTwins(at(9), (await loadedWhileOnline('a')), [], head)); await box.flush(); demo.offline = false; await box.flush();
  expect(demo.rows('a', 'log')).toHaveLength(3);
});
test('landed meal without logged_at counted once', async () => {
  demo.addBook('b', { log: [head, ['2026-01-02', '12:30', 'soup', 300]] });
  const { log } = await loadMacros('b');
  expect(totalOf(dayEntries(log, [{ payload: at(5) }], '2026-01-02').map((x) => x.entry)).kcal).toBe(300);
});
test('cached log after retry counts once', async () => {
  demo.addBook('c', { log: [head] });
  const box = openBox('c');
  demo.loseNextReply = true; await box.add('meal', at(5)); await box.flush();
  await refreshRemote(macrosKey('c'), () => loadMacros('c'));
  await box.flush();
  expect((await cached('c'))!.log).toHaveLength(1);
});
test('serial logged_at', async () => {
  demo.addBook('d', { log: [full] });
  const box = openBox('d');
  demo.loseNextReply = true; await box.add('meal', at(5)); await box.flush();
  const row = demo.rows('d', 'log')[1]; row[0] = 46024; row[1] = 45000 / 86400; row[4] = 46024 + 45005 / 86400;
  await box.flush();
  expect(demo.rows('d', 'log')).toHaveLength(2);
});
test('never loaded log refreshes', async () => {
  demo.addBook('e', { log: [full] });
  const box = openBox('e'); await box.add('meal', at(5)); await box.flush();
  expect((await cached('e'))?.log).toHaveLength(1);
});
test('other tab not written when log broken', async () => {
  demo.addBook('f', { log: [['date', 'time', 'food', 'calories']], quality: [['date', 'food', 'kcal', 'issue']] });
  const box = openBox('f'); await box.add('meal', at(5)); await box.flush();
  expect(demo.rows('f', 'quality')).toHaveLength(1);
});
test('blank first tab of real workbook', async () => {
  demo.addBook('g', { Sheet1: [], log: [['date', 'food', 'calories'], ['2026-01-02', 'x', 1]] });
  const box = openBox('g'); await box.add('meal', at(5)); await box.flush();
  expect(demo.rows('g', 'Sheet1')).toEqual([]);
});
test('broken log says so when loading', async () => {
  demo.addBook('h', { log: [['date', 'food', 'calories'], ['2026-01-02', 'x', 1]] });
  await expect(loadMacros('h')).rejects.toThrow();
});
test.each([['1,365 kcal', 1365], ['300,5 g', 300.5], ['1 365', 1365], ['1\u00a0365 kcal', 1365], ['~420', 420], ['420kcal', 420], ['0,125', 0.125], ['1,365.5', 1365.5], ['#N/A', null], ['10,5', 10.5], ['12,5 g (est)', 12.5]])('cell %s', async (cell, want) => {
  demo.addBook('i', { log: [head, ['2026-01-02', '12:30', 'soup', cell]] });
  expect((await loadMacros('i')).log[0].kcal).toBe(want);
});
test('formula text', async () => {
  demo.addBook('j', { log: [full] });
  const spy = jest.spyOn(demo, 'handle'); const box = openBox('j');
  await box.add('meal', at(5, '=SUM(A1)')); await box.add('meal', at(6, '+1 cookie')); await box.flush(); await box.flush();
  expect(spy.mock.calls.filter(([u]) => u.includes(':append')).every(([u]) => u.includes('valueInputOption=RAW'))).toBe(true); spy.mockRestore();
  expect(demo.rows('j', 'log').slice(1).map((r) => r[2])).toEqual(['=SUM(A1)', '+1 cookie']);
});
test('amount float', () => { expect(amountText('0.3 x bowl', 1.5)).toBe('0.45 x bowl'); expect(amountText('1.1 x bowl', 3)).toBe('3.3 x bowl'); });
test('link changed', async () => {
  demo.addBook('l', { log: [full] }); demo.addBook('m', { log: [full] });
  let id = 'l'; const box = createOutbox({ load: async () => [], save: async () => {}, newId: () => 'x', now: () => 0 });
  box.start({ meal: sendMeal }, () => ({ links: { macros: id } }) as Settings);
  demo.offline = true; await box.add('meal', at(5) as MealPayload); await box.flush(); demo.offline = false; id = 'm'; await box.flush();
  expect([demo.rows('l', 'log').length, demo.rows('m', 'log').length]).toEqual([1, 2]);
});
