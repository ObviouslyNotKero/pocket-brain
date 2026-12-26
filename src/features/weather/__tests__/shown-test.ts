import { mainPlace } from '../logic';

const here = { id: 'here' };
const saved = [{ id: 'a' }, { id: 'b' }];

test('the graph shows the chosen place, then where you are, then the first saved place', () => {
  expect(mainPlace(here, saved, 'b')).toBe(saved[1]);
  expect(mainPlace(here, saved, 'gone')).toBe(here);
  expect(mainPlace(here, saved, null)).toBe(here);
  expect(mainPlace(null, saved, null)).toBe(saved[0]);
  expect(mainPlace(null, [], null)).toBeNull();
});
