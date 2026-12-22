import * as Haptics from 'expo-haptics';
import { Platform, Vibration } from 'react-native';

export type Haptic = 'tick' | 'success' | 'reject' | 'attention';

type Short = Exclude<Haptic, 'attention'>;

const native: Record<Short, Haptics.AndroidHaptics> = {
  tick: Haptics.AndroidHaptics.Toggle_On,
  success: Haptics.AndroidHaptics.Confirm,
  reject: Haptics.AndroidHaptics.Reject,
};

const plain: Record<Short, () => Promise<void>> = {
  tick: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  success: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  reject: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
};

const restPattern = [0, 400, 200, 400];

const fallback = (kind: Short) => plain[kind]().catch(() => {});

let enabled = true;

export function setHaptics(on: boolean) {
  enabled = on;
}

export function haptic(kind: Haptic): Promise<void> {
  if (kind === 'attention') {
    Vibration.vibrate(restPattern);
    return Promise.resolve();
  }
  if (!enabled) return Promise.resolve();
  if (Platform.OS !== 'android') return fallback(kind);
  return Haptics.performAndroidHapticsAsync(native[kind]).catch(() => fallback(kind));
}
