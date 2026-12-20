import * as Updates from 'expo-updates';
import { createUpdateCheck, updateLabel } from '../updates';

const mockState = { isEnabled: true, updateId: null as string | null, channel: 'preview' as string | null };

jest.mock('expo-updates', () => ({
  get isEnabled() {
    return mockState.isEnabled;
  },
  get updateId() {
    return mockState.updateId;
  },
  get channel() {
    return mockState.channel;
  },
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));

const check = jest.mocked(Updates.checkForUpdateAsync);
const fetchUpdate = jest.mocked(Updates.fetchUpdateAsync);
const reload = jest.mocked(Updates.reloadAsync);

const minute = 60 * 1000;
const available = { isAvailable: true, isRollBackToEmbedded: false, manifest: { id: 'next' } } as unknown as Updates.UpdateCheckResult;
const none = { isAvailable: false, isRollBackToEmbedded: false } as unknown as Updates.UpdateCheckResult;
const fetched = { isNew: true, isRollBackToEmbedded: false, manifest: { id: 'next' } } as unknown as Updates.UpdateFetchResult;

function setup() {
  let now = 0;
  const run = createUpdateCheck({ now: () => now });
  return { run, later: (ms: number) => (now += ms) };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockState.isEnabled = true;
  mockState.updateId = null;
  mockState.channel = 'preview';
  check.mockResolvedValue(available);
  fetchUpdate.mockResolvedValue(fetched);
});

test('a return to the app downloads a waiting update and never reloads', async () => {
  const { run, later } = setup();
  later(30 * minute);
  expect(await run({ workoutActive: false })).toBe('downloaded');
  expect(check).toHaveBeenCalledTimes(1);
  expect(fetchUpdate).toHaveBeenCalledTimes(1);
  expect(reload).not.toHaveBeenCalled();
});

test('nothing is checked or downloaded while a workout is in progress', async () => {
  const { run, later } = setup();
  later(30 * minute);
  expect(await run({ workoutActive: true })).toBe('skipped');
  expect(check).not.toHaveBeenCalled();
  expect(fetchUpdate).not.toHaveBeenCalled();
  expect(reload).not.toHaveBeenCalled();
});

test('a return soon after launch or after the last check is skipped', async () => {
  const { run, later } = setup();
  later(5 * minute);
  expect(await run({ workoutActive: false })).toBe('skipped');
  later(25 * minute);
  expect(await run({ workoutActive: false })).toBe('downloaded');
  later(5 * minute);
  expect(await run({ workoutActive: false })).toBe('skipped');
  expect(check).toHaveBeenCalledTimes(1);
});

test('a skipped workout check runs on the next return once the workout ends', async () => {
  const { run, later } = setup();
  later(30 * minute);
  await run({ workoutActive: true });
  later(1 * minute);
  expect(await run({ workoutActive: false })).toBe('downloaded');
});

test('no update means no download', async () => {
  check.mockResolvedValue(none);
  const { run, later } = setup();
  later(30 * minute);
  expect(await run({ workoutActive: false })).toBe('none');
  expect(fetchUpdate).not.toHaveBeenCalled();
});

test('a failed check is quiet and tried again on a later return', async () => {
  check.mockRejectedValueOnce(new Error('offline'));
  const { run, later } = setup();
  later(30 * minute);
  expect(await run({ workoutActive: false })).toBe('failed');
  later(30 * minute);
  expect(await run({ workoutActive: false })).toBe('downloaded');
});

test('a build without updates never checks', async () => {
  mockState.isEnabled = false;
  const { run, later } = setup();
  later(30 * minute);
  expect(await run({ workoutActive: false })).toBe('skipped');
  expect(check).not.toHaveBeenCalled();
});

test('the label shows the built-in bundle or the running update and the channel', () => {
  expect(updateLabel()).toBe('App code: built-in · preview channel');
  mockState.updateId = '0a1b2c3d-4e5f-6789-abcd-ef0123456789';
  expect(updateLabel()).toBe('App code: update 0a1b2c3d · preview channel');
  mockState.channel = null;
  expect(updateLabel()).toBe('App code: update 0a1b2c3d · no channel');
});
