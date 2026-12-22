import { toastTime } from '../Toast';

test('a short toast stays four seconds', () => {
  expect(toastTime('Saved Full body')).toBe(4000);
});

test('a long toast stays long enough to read every word', () => {
  expect(toastTime("Couldn't send yet: Google is busy right now. Workouts stay on this phone and send when they can.")).toBe(9200);
});
