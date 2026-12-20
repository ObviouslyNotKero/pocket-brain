import { act } from 'react';
import { AccessibilityInfo } from 'react-native';
import { createRoot } from 'test-renderer';
import { useReducedMotion } from '../motion';

let seen: boolean[] = [];
let changed: ((on: boolean) => void) | null = null;
const remove = jest.fn();

function Probe() {
  seen.push(useReducedMotion());
  return null;
}

const mount = async (system: boolean) => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(system);
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_event, handler) => {
    changed = handler;
    return { remove };
  });
  const root = createRoot();
  await act(async () => {
    root.render(<Probe />);
    await new Promise((r) => setTimeout(r, 10));
  });
  return root;
};

beforeEach(() => {
  seen = [];
  changed = null;
  remove.mockClear();
});

afterEach(() => jest.restoreAllMocks());

test('follows the system setting when it is on', async () => {
  await mount(true);
  expect(seen[seen.length - 1]).toBe(true);
});

test('starts off and updates when the setting changes', async () => {
  await mount(false);
  expect(seen[seen.length - 1]).toBe(false);
  await act(async () => changed?.(true));
  expect(seen[seen.length - 1]).toBe(true);
});

test('stops listening when the screen goes away', async () => {
  const root = await mount(false);
  await act(async () => root.unmount());
  expect(remove).toHaveBeenCalledTimes(1);
});
