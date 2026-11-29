import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AlarmItem } from '../api/schemas/alarm.schema';

const ALARM_CHANNEL_ID = 'memosphere-alarms-loud';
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
      name: 'MemoSphere Alarms (High Priority)',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 700, 300, 700, 300, 700, 300, 700],
      bypassDnd: true,
    });
    channelReady = true;
  } catch {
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

/**
 * Schedules a 3-pulse alarm burst (0s, +3s, +6s = ~7-8 seconds of ringing + heavy vibration)
 * so alarms actually feel like an alarm rather than a single brief notification ping.
 */
async function scheduleAlarmBurst(
  alarmId: string,
  label: string,
  baseSeconds: number,
  triggerAtIso?: string
): Promise<void> {
  const pulseOffsets = [0, 3, 6];
  for (let i = 0; i < pulseOffsets.length; i++) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: i === 0 ? 'MemoSphere Alarm' : 'MemoSphere Alarm (Ringing)',
          body: label,
          data: { alarmId, label, trigger_at: triggerAtIso, pulse: i },
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.MAX,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: Math.max(2, baseSeconds + pulseOffsets[i]),
          ...(channelReady ? { channelId: ALARM_CHANNEL_ID } : {}),
        },
      });
    } catch {}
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
    await scheduleAlarmBurst(alarm.id, alarm.label, diffSec, alarm.trigger_at);
    scheduledCount += 1;
  }

  return scheduledCount;
}

export async function scheduleTestAlarmNotification(label = 'MemoSphere Test Alarm'): Promise<boolean> {
  const granted = await requestNotificationPermission();
  if (!granted) return false;
  await scheduleAlarmBurst('test-alarm', label, 5);
  return true;
}
