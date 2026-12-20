import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

export type RestDue = { endAt: number; next?: string };

const channelId = 'rest';

const askedKey = 'pb.restAlertAsked';

let channel: Promise<unknown> | null = null;

const ensureChannel = () =>
  (channel ??= setNotificationChannelAsync(channelId, {
    name: 'Rest timer',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    enableVibrate: true,
    vibrationPattern: [0, 400, 200, 400],
  }));

const explain = () =>
  new Promise<boolean>((resolve) =>
    Alert.alert('Rest alerts', 'Allow notifications so the rest timer can alert you when the screen is off or the app is in the background.', [
      { text: 'Not now', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Allow', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );

async function allowed() {
  await ensureChannel();
  const now = await getPermissionsAsync();
  if (now.granted) return true;
  if (!now.canAskAgain || (await AsyncStorage.getItem(askedKey))) return false;
  await AsyncStorage.setItem(askedKey, '1');
  if (!(await explain())) return false;
  return (await requestPermissionsAsync()).granted;
}

const quiet = { shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false };

const loud = { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false };

function createRestAlert() {
  setNotificationHandler({
    handleNotification: async (n) => (n.request.content.data?.kind === 'rest' ? quiet : loud),
  });
  let turn = 0;
  let pending: Promise<string | null> = Promise.resolve(null);
  return (due: RestDue | null) => {
    turn += 1;
    const mine = turn;
    const prev = pending;
    pending = (async () => {
      const id = await prev;
      if (id) await cancelScheduledNotificationAsync(id);
      if (!due || mine !== turn) return null;
      if (!(await allowed()) || mine !== turn) return null;
      return scheduleNotificationAsync({
        content: { title: 'Rest over', body: due.next ? `Next: ${due.next}` : undefined, data: { kind: 'rest' } },
        trigger: { type: SchedulableTriggerInputTypes.DATE, date: due.endAt, channelId },
      });
    })().catch(() => null);
  };
}

export function useRestAlert(due: RestDue | null) {
  const [set] = useState(createRestAlert);
  const endAt = due?.endAt;
  const next = due?.next;
  useEffect(() => {
    if (endAt == null) return;
    set({ endAt, next });
    return () => set(null);
  }, [set, endAt, next]);
}
