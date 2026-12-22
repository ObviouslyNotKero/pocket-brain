import { todayOrder } from '../todayOrder';

const all = ['brief', 'calendar', 'tasks', 'ring', 'workout', 'pair', 'weather'].sort();

test('the morning leads with the brief, then the day ahead', () => {
  expect(todayOrder(4)[0]).toBe('brief');
  expect(todayOrder(9)).toEqual(['brief', 'calendar', 'tasks', 'ring', 'workout', 'pair', 'weather']);
  expect(todayOrder(11)[0]).toBe('brief');
});

test('the afternoon leads with what is left to do', () => {
  expect(todayOrder(12)).toEqual(['calendar', 'tasks', 'workout', 'pair', 'weather', 'ring', 'brief']);
  expect(todayOrder(17)[0]).toBe('calendar');
});

test('the evening leads with the debrief and what was logged', () => {
  expect(todayOrder(18)).toEqual(['brief', 'pair', 'workout', 'tasks', 'calendar', 'ring', 'weather']);
  expect(todayOrder(23)[0]).toBe('brief');
  expect(todayOrder(3)).toEqual(todayOrder(18));
});

test('every module shows once at every hour', () => {
  for (let hour = 0; hour < 24; hour += 1) expect([...todayOrder(hour)].sort()).toEqual(all);
});
