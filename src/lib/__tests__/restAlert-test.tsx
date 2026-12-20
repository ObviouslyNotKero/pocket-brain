import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { act } from 'react';
import { Alert, AlertButton } from 'react-native';
import { createRoot } from 'test-renderer';
import { RestDue, useRestAlert } from '../restAlert';

jest.mock('expo-notifications', () => {
  let n = 0;
  return {
    AndroidImportance: { HIGH: 6 },
    SchedulableTriggerInputTypes: { DATE: 'date' },
    setNotificationHandler: jest.fn(),
    setNotificationChannelAsync: jest.fn(async () => null),
    getPermissionsAsync: jest.fn(),
    requestPermissionsAsync: jest.fn(),
    scheduleNotificationAsync: jest.fn(async () => `alert-${++n}`),
    cancelScheduledNotificationAsync: jest.fn(async () => {}),
  };
});

const mocked = jest.mocked(Notifications);

const answer = (granted: boolean, canAskAgain = true) =>
  ({ granted, canAskAgain, status: granted ? 'granted' : canAskAgain ? 'undetermined' : 'denied', expires: 'never' }) as Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;

let root: ReturnType<typeof createRoot> | null = null;

function Probe({ due }: { due: RestDue | null }) {
  useRestAlert(due);
  return null;
}

const show = (due: RestDue | null) =>
  act(async () => {
    root ??= createRoot();
    root.render(<Probe due={due} />);
    await new Promise((r) => setTimeout(r, 10));
  });

const later = (secs: number) => Date.now() + secs * 1000;

const scheduled = (i: number) => mocked.scheduleNotificationAsync.mock.results[i]?.value;

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  mocked.getPermissionsAsync.mockResolvedValue(answer(true));
});

afterEach(async () => {
  await act(async () => root?.unmount());
  root = null;
  jest.restoreAllMocks();
});

test('starting a rest schedules one alert for its end time on the rest channel', async () => {
  const endAt = later(90);
  await show({ endAt, next: 'Squat' });
  await show({ endAt, next: 'Squat' });
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledWith({
    content: { title: 'Rest over', body: 'Next: Squat', data: { kind: 'rest' } },
    trigger: { type: 'date', date: endAt, channelId: 'rest' },
  });
  expect(mocked.setNotificationChannelAsync).toHaveBeenCalledWith('rest', expect.objectContaining({ importance: 6, sound: 'default', enableVibrate: true }));
});

test('skipping the rest cancels its alert', async () => {
  await show({ endAt: later(90) });
  await show(null);
  expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith(await scheduled(0));
});

test('changing the end time moves the alert', async () => {
  await show({ endAt: later(90) });
  const moved = later(105);
  await show({ endAt: moved });
  expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith(await scheduled(0));
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(2);
  expect(mocked.scheduleNotificationAsync).toHaveBeenLastCalledWith(expect.objectContaining({ trigger: expect.objectContaining({ date: moved }) }));
});

test('leaving the workout screen on finish or discard cancels the alert', async () => {
  await show({ endAt: later(90) });
  await act(async () => {
    root?.unmount();
    await new Promise((r) => setTimeout(r, 10));
  });
  root = null;
  expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith(await scheduled(0));
});

test('a rest skipped while its alert is still being scheduled leaves no alert behind', async () => {
  let release = (_: string) => {};
  mocked.scheduleNotificationAsync.mockImplementationOnce(() => new Promise((r) => (release = r)));
  await show({ endAt: later(90) });
  await show(null);
  await act(async () => {
    release('slow');
    await new Promise((r) => setTimeout(r, 10));
  });
  expect(mocked.cancelScheduledNotificationAsync).toHaveBeenCalledWith('slow');
});

test('an alert that would arrive while the app is open stays silent', async () => {
  await show({ endAt: later(90) });
  const handler = mocked.setNotificationHandler.mock.calls[0]?.[0];
  const behaviour = await handler?.handleNotification({ request: { content: { data: { kind: 'rest' } } } } as never);
  expect(behaviour).toEqual(expect.objectContaining({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false }));
});

const pressOnAlert = (label: string) =>
  jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons?: AlertButton[]) => buttons?.find((b) => b.text === label)?.onPress?.());

test('the first rest explains why and asks for permission, then schedules when allowed', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(answer(false));
  mocked.requestPermissionsAsync.mockResolvedValue(answer(true));
  const explain = pressOnAlert('Allow');
  await show({ endAt: later(90) });
  expect(explain).toHaveBeenCalledTimes(1);
  expect(mocked.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(mocked.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
});

test('a refused permission keeps the in-app timer only and is never asked again', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(answer(false));
  mocked.requestPermissionsAsync.mockResolvedValue(answer(false));
  const explain = pressOnAlert('Allow');
  await show({ endAt: later(90) });
  await show({ endAt: later(120) });
  expect(explain).toHaveBeenCalledTimes(1);
  expect(mocked.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('saying not now skips the system prompt and is not asked again', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(answer(false));
  const explain = pressOnAlert('Not now');
  await show({ endAt: later(90) });
  await show({ endAt: later(120) });
  expect(explain).toHaveBeenCalledTimes(1);
  expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('a permission blocked in system settings is not asked for', async () => {
  mocked.getPermissionsAsync.mockResolvedValue(answer(false, false));
  const explain = pressOnAlert('Allow');
  await show({ endAt: later(90) });
  expect(explain).not.toHaveBeenCalled();
  expect(mocked.requestPermissionsAsync).not.toHaveBeenCalled();
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});
