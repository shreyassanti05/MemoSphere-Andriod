import React, { useEffect } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useAlarmModalStore } from '../../store/useAlarmModalStore';
import { alarmsApi } from '../../api/endpoints/alarms.api';
import { queryClient } from '../../api/queryClient';
import { theme } from '../../theme';

export function ActiveAlarmModal() {
  const { activeAlarm, closeAlarmModal } = useAlarmModalStore();

  // Continuous alarm vibration pattern (stops automatically after 8s or immediately on Dismiss/Snooze)
  useEffect(() => {
    if (!activeAlarm) {
      Vibration.cancel();
      return;
    }
    Vibration.vibrate([0, 700, 300, 700, 300, 700, 300], true);
    const autoStop = setTimeout(() => Vibration.cancel(), 8000);
    return () => {
      clearTimeout(autoStop);
      Vibration.cancel();
    };
  }, [activeAlarm]);

  const stopRinging = () => {
    Vibration.cancel();
    Notifications.dismissAllNotificationsAsync().catch(() => {});
  };

  const handleSnooze = async () => {
    if (!activeAlarm) return;
    stopRinging();
    const alarmId = activeAlarm.alarmId;
    closeAlarmModal();
    if (alarmId && alarmId !== 'test-alarm') {
      const nextTime = new Date(Date.now() + 10 * 60_000).toISOString();
      await alarmsApi.updateAlarm(alarmId, { trigger_at: nextTime, status: 'snoozed' }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
    }
  };

  const handleDismiss = async () => {
    if (!activeAlarm) return;
    stopRinging();
    const alarmId = activeAlarm.alarmId;
    closeAlarmModal();
    if (alarmId && alarmId !== 'test-alarm') {
      await alarmsApi.updateAlarm(alarmId, { status: 'dismissed', enabled: false }).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    }
  };

  return (
    <Portal>
      <Dialog visible={Boolean(activeAlarm)} onDismiss={handleDismiss}>
        <Dialog.Content style={styles.content}>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons name="alarm-light" size={34} color={theme.colors.danger} />
          </View>
          <Text style={styles.title}>MemoSphere Alarm</Text>
          <Text style={styles.label}>{activeAlarm?.label}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={handleSnooze}>Snooze 10m</Button>
          <Button mode="contained" buttonColor={theme.colors.danger} onPress={handleDismiss}>
            Dismiss
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...theme.typography.titleMedium,
  },
  label: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
});
