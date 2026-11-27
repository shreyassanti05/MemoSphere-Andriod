import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AlarmItem } from '../api/schemas/alarm.schema';

const ALARM_CHANNEL_ID = 'memosphere-alarms';
let channelReady = false;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function configureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) return;
  try {
    await Notifications.setNotificationChannelAsync(ALARM_CHANNEL_ID, {
      name: 'MemoSphere Alarms',
      importance: Notifications.AndroidImportance.HIGH,
    });
    channelReady = true;
  } catch {
    // Expo Go on Android SDK 53+ may reject custom channel creation; default channel still works
    channelReady = false;
  }
}

export async function getNotificationPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') return 'granted';
    if (status === 'denied') return 'denied';
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  await configureAndroidNotificationChannel();
  try {
    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function syncAlarmNotifications(alarms: AlarmItem[]): Promise<number> {
  const status = await getNotificationPermissionStatus();
  if (status !== 'granted') return 0;

  await configureAndroidNotificationChannel();
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    return 0;
  }

  const nowMs = Date.now();
  let scheduledCount = 0;

  for (const alarm of alarms) {
    if (!alarm.enabled || alarm.status === 'completed' || alarm.status === 'dismissed') {
      continue;
    }
    const triggerDate = new Date(alarm.trigger_at);
    const diffSec = Math.floor((triggerDate.getTime() - nowMs) / 1000);
    if (Number.isNaN(diffSec) || diffSec <= 2) {
      continue;
    }

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'MemoSphere Alarm',
          body: alarm.label,
          data: { alarmId: alarm.id, label: alarm.label, trigger_at: alarm.trigger_at },
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: diffSec,
          ...(channelReady ? { channelId: ALARM_CHANNEL_ID } : {}),
        },
      });
      scheduledCount += 1;
    } catch {
      // Skip individual schedule error without crashing app
    }
  }

  return scheduledCount;
}

export async function scheduleTestAlarmNotification(label = 'MemoSphere Test Alarm'): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) return false;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'MemoSphere Alarm',
        body: label,
        data: { alarmId: 'test-alarm', label },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 5,
        ...(channelReady ? { channelId: ALARM_CHANNEL_ID } : {}),
      },
    });
    return true;
  } catch {
    return false;
  }
}
