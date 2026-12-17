import { ymd } from '../../../dates';
import { demo, seed } from '../../../demo/data';
import { demoIds } from '../../../demo/ids';
import { createOutbox } from '../../../lib/outbox';
import { Settings } from '../../../types';
import { loadMacros } from '../data';
import { afterMeal, amountText, blankDraft, dayEntries, Draft, Food, LogEntry, mealAt, MealPayload, noAmounts, pickFood, readDraft, recentFoods, searchFoods, setField, setName, standing, stepQty, totalOf } from '../logic';
import { sendMeal } from '../send';

const sheet = demoIds.macros;
const noon = new Date(2026, 0, 2, 12, 30, 5);
const logColumns = ['date', 'time', 'meal', 'food', 'amount', 'kcal', 'protein_g', 'carbs_g', 'fat_g', 'source', 'confidence', 'notes', 'logged_at', 'tz'];
const egg: Food = { name: 'egg', aliases: ['eggs', 'boiled egg'], serving: '1 large (50 g)', kcal: 72, protein_g: 6.3, carbs_g: 0.4, fat_g: 4.8 };
const food = (name: string, aliases: string[] = []): Food => ({ ...egg, name, aliases });

const meal = (draft: Draft, now = noon): MealPayload => {
  const read = readDraft(draft, now, 'UTC');
  if (!read.ok) throw new Error(read.problem);
  return read.meal;
};

const typed = (name: string, kcal: string) => setField(setName(blankDraft, name), 'kcal', kcal);

const openBox = (id: string = sheet) => {
  let n = 0;
  const box = createOutbox({ load: async () => [], save: async () => {}, newId: () => `m${(n += 1)}`, now: () => 0 });
  box.start({ meal: sendMeal }, () => ({ links: { macros: id } }) as Settings);
  return box;
};

const snapshot = (id: string) => JSON.parse(JSON.stringify(Object.fromEntries(demo.books.get(id)!)));

beforeEach(() => {
  demo.offline = false;
  demo.loseNextReply = false;
  seed(demo);
});

test('the demo day reads as 215 left of 2,000 kcal and takes three requests', async () => {
  const calls = jest.spyOn(demo, 'handle');
  const { log, targets } = await loadMacros(sheet);
  expect(calls).toHaveBeenCalledTimes(3);
  calls.mockRestore();
  const eaten = totalOf(dayEntries(log, [], ymd(new Date())).map((x) => x.entry));
  expect(standing('kcal', eaten.kcal, targets.kcal).text).toBe('215 left of 2,000 kcal');
  expect(standing('protein_g', eaten.protein_g, targets.protein_g).text).toBe('74 left of 160 g');
});

test('messy numbers, sheet dates, blank rows and other tabs do not upset the totals', async () => {
  demo.addBook('messy', {
    days: [['date', 'kcal', 'status'], ['2026-01-02', 9999, 'ok']],
    daystatus: [['key', 'value'], ['kcal', 1]],
    Targets: [['Key', 'Value', 'Human'], ['status', 'set'], ['basis', 12], ['KCAL', '2,000'], ['protein_g', ''], ['goal', 80], [], ['fat_g', 'lots'], ['carbs_g', '300,5']],
    Log: [
      ['Date', 'Time', 'Meal', 'Food', 'Kcal', 'Protein_g', 'Carbs_g'],
      ['2026-01-02', '08:00', 'Breakfast', 'porridge', '1,365', '', '10,5'],
      [],
      ['total', '', '', 'n/a', 5000],
      [46024, 0.5, 'lunch', 'rice', 420, 'n/a', 20],
      ['2026-01-01', '08:00', 'breakfast', 'toast', 80],
      ['2026-01-02', '', '', 'water', ''],
    ],
  });
  const { log, targets, foods } = await loadMacros('messy');
  const day = dayEntries(log, [], '2026-01-02').map((x) => x.entry);
  expect(day.map((e) => [e.time, e.food, e.kcal])).toEqual([
    ['12:00', 'rice', 420],
    ['08:00', 'porridge', 1365],
    ['', 'water', null],
  ]);
  expect(totalOf(day)).toEqual({ kcal: 1785, protein_g: 0, carbs_g: 30.5, fat_g: 0 });
  expect(targets).toEqual({ kcal: 2000, protein_g: null, carbs_g: 300.5, fat_g: null });
  expect(foods).toEqual([]);
});

test('with no targets or foods tab the totals still show, without left', async () => {
  demo.addBook('bare', { log: [logColumns, ['2026-01-02', '08:00', 'breakfast', 'toast', '', 1240]] });
  const { log, targets, foods } = await loadMacros('bare');
  expect([log.length, targets, foods]).toEqual([1, noAmounts, []]);
  expect(standing('kcal', 1240, targets.kcal).text).toBe('1,240 kcal so far');
});

test.each([
  ['kcal', 1785, 2000, '215 left of 2,000 kcal', 'left'],
  ['kcal', 3136, 2000, '1,136 over 2,000 kcal', 'over'],
  ['kcal', 2000, 2000, 'Target reached', 'reached'],
  ['kcal', 0, 1234567, '1,234,567 left of 1,234,567 kcal', 'left'],
  ['carbs_g', 345.6, 345, '0.6 over 345 g', 'over'],
  ['fat_g', 0.1 + 0.2, 0.3, 'Target reached', 'reached'],
  ['protein_g', 172.5, 160, 'Target reached, 12.5 g extra', 'reached'],
] as const)('%s at %d of %d', (macro, eaten, target, text, state) => {
  expect(standing(macro, eaten, target)).toMatchObject({ text, state });
});

test('the quantity scales to whole calories and macros with one decimal', () => {
  const one = pickFood(blankDraft, egg);
  expect(stepQty(one, 0.5).fields).toEqual({ kcal: '108', protein_g: '9.5', carbs_g: '0.6', fat_g: '7.2' });
  expect(stepQty(stepQty(one, -0.5), -0.5).qty).toBe(0.5);
  expect(stepQty(pickFood(blankDraft, { ...egg, fat_g: null }), 0.5).fields.fat_g).toBe('');
});

test('a number corrected by hand scales with the quantity', () => {
  const two = stepQty(stepQty(pickFood(blankDraft, egg), 0.5), 0.5);
  const fixed = stepQty(setField(two, 'kcal', '160'), 0.5);
  expect(fixed.fields).toMatchObject({ kcal: '200', protein_g: '15.8' });
});

test('changing the name after picking a food drops its numbers', () => {
  expect(setName(pickFood(blankDraft, egg), 'egg sandwich')).toEqual({ ...blankDraft, name: 'egg sandwich' });
});

test('search ranks exact, prefix, then contains over names and aliases, then logged foods', () => {
  const known = [food('fried rice'), food('rice cake'), food('basmati', ['Rice', 'white rice']), food('banana')];
  const recent = [food('egg fried rice'), food('rice')];
  expect(searchFoods(' RICE ', known, recent).map((f) => f.name)).toEqual(['basmati', 'rice cake', 'fried rice', 'rice', 'egg fried rice']);
  expect(searchFoods(' ', known, recent)).toEqual([]);
});

test('logged foods are offered once, newest numbers first, unless already known', () => {
  const row = (date: string, name: string, kcal: number | null): LogEntry => ({ ...noAmounts, date, time: '08:00', meal: '', food: name, amount: '1 plate', logged_at: '', kcal });
  const log = [row('2026-01-03', 'Stew', 500), row('2026-01-01', 'stew', 400), row('2026-01-02', 'Egg', 70), row('2026-01-02', 'tea', null)];
  expect(recentFoods(log, [egg]).map((f) => [f.name, f.kcal])).toEqual([['Stew', 500]]);
});

test('the amount names the serving and does not nest when a logged food is reused', () => {
  expect(amountText('1 large (50 g)', 2)).toBe('2 x 1 large (50 g)');
  expect(amountText('2 x 1 large (50 g)', 1.5)).toBe('3 x 1 large (50 g)');
  expect([amountText('', 1), amountText('', 1.5)]).toEqual(['', '1.5 x 1 serving']);
});

test.each([
  ['450', 450],
  ['450,4', 450],
  ['1,365', 1365],
  ['0', 0],
])('calories typed as %s are read as %d', (input, kcal) => {
  expect(meal(typed('soup', input)).kcal).toBe(kcal);
});

test.each(['', 'lots', '-5', '1e3', '10001', '4.5.6'])('calories typed as "%s" are refused', (input) => {
  expect(readDraft(typed('soup', input), noon, 'UTC').ok).toBe(false);
});

test('a meal needs a name and readable macros', () => {
  expect(readDraft(typed('  ', '100'), noon, 'UTC')).toEqual({ ok: false, problem: 'Add what you ate' });
  expect(readDraft(setField(typed('soup', '100'), 'fat_g', 'x'), noon, 'UTC')).toMatchObject({ ok: false, problem: expect.stringContaining('fat') });
  expect(meal(setField(typed('soup', '100'), 'fat_g', '4,25')).fat_g).toBe(4.3);
});

test('the meal defaults to the time of day', () => {
  expect([8, 12, 16, 19, 23, 2].map((h) => mealAt(new Date(2026, 0, 2, h)))).toEqual(['breakfast', 'lunch', 'snack', 'dinner', 'snack', 'snack']);
});

test('the form shows what would be left after the meal', () => {
  const eaten = { kcal: 1785, protein_g: 0, carbs_g: 0, fat_g: 0 };
  expect(afterMeal(typed('', '1000'), eaten, { ...noAmounts, kcal: 2000 })?.text).toBe('785 over 2,000 kcal');
  expect(afterMeal(blankDraft, eaten, noAmounts)).toBeNull();
});

test('a sent meal lands as one row under the right columns and no other tab changes', async () => {
  const { log: oldLog, ...oldOthers } = snapshot(sheet);
  const box = openBox();
  await box.add('meal', meal(stepQty(pickFood(blankDraft, { ...egg, carbs_g: null }), 0.5)));
  await box.flush();
  const { log, ...others } = snapshot(sheet);
  expect(others).toEqual(oldOthers);
  expect(log).toEqual([...oldLog, ['2026-01-02', '12:30', 'lunch', 'egg', '1.5 x 1 large (50 g)', 108, 9.5, '', 7.2, 'app', '', '', '2026-01-02 12:30:05', 'UTC']]);
});

test.each([[logColumns], [['Kcal', 'Food', 'Date']]])('a lost reply then a retry writes one row under %j', async (columns) => {
  demo.addBook('retry', { log: [columns] });
  const box = openBox('retry');
  demo.loseNextReply = true;
  await box.add('meal', meal(typed('soup', '300')));
  await box.flush();
  await box.flush();
  expect(box.items()).toEqual([]);
  expect(demo.rows('retry', 'log')).toHaveLength(2);
});

test('the same food logged twice in a minute keeps both rows even when a reply is lost', async () => {
  const box = openBox();
  const start = demo.rows(sheet, 'log').length;
  await box.add('meal', meal(typed('biscuit', '50')));
  await box.flush();
  demo.offline = true;
  await box.add('meal', meal(typed('biscuit', '50'), new Date(2026, 0, 2, 12, 30, 9)));
  await box.flush();
  expect(box.items()[0].error).toBe('no connection');
  demo.offline = false;
  await box.flush();
  expect(demo.rows(sheet, 'log')).toHaveLength(start + 2);
});

test('an empty sheet gets the log header, even when that reply is lost', async () => {
  demo.addBook('empty', { Sheet1: [] });
  expect(await loadMacros('empty')).toEqual({ log: [], foods: [], targets: noAmounts });
  const box = openBox('empty');
  demo.loseNextReply = true;
  await box.add('meal', meal(typed('soup', '300')));
  await box.flush();
  await box.flush();
  const rows = demo.rows('empty', 'Sheet1');
  expect(rows[0]).toEqual(logColumns);
  expect(rows.slice(1).map((r) => r.slice(0, 6))).toEqual([['2026-01-02', '12:30', 'lunch', 'soup', '', 300]]);
});

test('a daily totals tab is never mistaken for the log', async () => {
  demo.addBook('other', { days: [['date', 'kcal', 'weight'], ['2026-01-02', 2000, 70]] });
  const before = snapshot('other');
  const box = openBox('other');
  await box.add('meal', meal(typed('soup', '300')));
  await box.flush();
  expect(snapshot('other')).toEqual(before);
  expect(box.items()[0].error).toContain('date, kcal, food');
});

test('a waiting meal counts at once and is not counted twice when it lands', () => {
  const payload = meal(typed('soup', '300'));
  const waiting = { id: 'a', payload };
  expect(dayEntries([], [waiting], '2026-01-02')).toEqual([{ entry: payload, waiting }]);
  expect(dayEntries([{ ...payload }], [waiting], '2026-01-02')).toEqual([{ entry: payload, waiting: null }]);
  expect(dayEntries([], [waiting], '2026-01-03')).toEqual([]);
});
