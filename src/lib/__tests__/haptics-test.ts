import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';
import { haptic, setHaptics } from '../haptics';

jest.mock('expo-haptics', () => ({
  AndroidHaptics: { Confirm: 'confirm', Reject: 'reject', Toggle_On: 'toggle-on' },
  ImpactFeedbackStyle: { Light: 'light' },
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
  performAndroidHapticsAsync: jest.fn(async () => {}),
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
}));

const mocked = jest.mocked(Haptics);

const on = (os: 'android' | 'ios' | 'web') => jest.replaceProperty(Platform, 'OS', os);

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  setHaptics(true);
});

test('on Android each meaning uses the native haptic constant, never the vibrator', async () => {
  on('android');
  await haptic('tick');
  await haptic('success');
  await haptic('reject');
  expect(mocked.performAndroidHapticsAsync.mock.calls).toEqual([['toggle-on'], ['confirm'], ['reject']]);
  expect(mocked.impactAsync).not.toHaveBeenCalled();
  expect(mocked.notificationAsync).not.toHaveBeenCalled();
});

test('an Android phone too old for a constant falls back to the plain call', async () => {
  on('android');
  mocked.performAndroidHapticsAsync.mockRejectedValueOnce(new Error('HapticTypeNotSupportedException'));
  await haptic('tick');
  expect(mocked.impactAsync).toHaveBeenCalledWith('light');
});

test('elsewhere the meanings map to the cross-platform calls', async () => {
  on('ios');
  await haptic('tick');
  await haptic('success');
  await haptic('reject');
  expect(mocked.performAndroidHapticsAsync).not.toHaveBeenCalled();
  expect(mocked.impactAsync.mock.calls).toEqual([['light']]);
  expect(mocked.notificationAsync.mock.calls).toEqual([['success'], ['error']]);
});

test('attention is the one long pattern, for the rest timer', async () => {
  const vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
  on('android');
  await haptic('attention');
  expect(vibrate).toHaveBeenCalledWith([0, 400, 200, 400]);
  expect(mocked.performAndroidHapticsAsync).not.toHaveBeenCalled();
});

test('a haptic that fails never throws into the screen', async () => {
  on('web');
  mocked.notificationAsync.mockRejectedValueOnce(new Error('unavailable'));
  await expect(haptic('success')).resolves.toBeUndefined();
});

test('with vibration off taps and saves stay silent but the rest alert still buzzes', async () => {
  on('android');
  const vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => {});
  setHaptics(false);
  await haptic('tick');
  await haptic('success');
  await haptic('reject');
  await haptic('attention');
  expect(mocked.performAndroidHapticsAsync).not.toHaveBeenCalled();
  expect(mocked.impactAsync).not.toHaveBeenCalled();
  expect(mocked.notificationAsync).not.toHaveBeenCalled();
  expect(vibrate).toHaveBeenCalledTimes(1);
  setHaptics(true);
  await haptic('tick');
  expect(mocked.performAndroidHapticsAsync).toHaveBeenCalledTimes(1);
});
