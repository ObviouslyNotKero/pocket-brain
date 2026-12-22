import { describeUsage, formatBytes } from '../logic';

test.each([
  [0, '0 KB'],
  [1, '1 KB'],
  [499, '1 KB'],
  [340_000, '340 KB'],
  [999_499, '999 KB'],
  [999_500, '1.0 MB'],
  [1_000_000, '1.0 MB'],
  [1_249_999, '1.2 MB'],
  [1_250_000, '1.3 MB'],
  [12_345_678, '12.3 MB'],
])('%i bytes reads as %s', (bytes, words) => {
  expect(formatBytes(bytes)).toBe(words);
});

test('the row says how much the phone stores and how much of it is cache', () => {
  expect(describeUsage({ kept: 860_000, cache: 340_000 })).toBe('1.2 MB on this phone, 340 KB of it cache');
});

test('with no cache the row says there is nothing to clear', () => {
  expect(describeUsage({ kept: 12_000, cache: 0 })).toBe('12 KB on this phone, nothing to clear');
});
