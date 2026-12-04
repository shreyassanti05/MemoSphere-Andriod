import React, { useEffect } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';
import { Button, Dialog, Portal, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useAlarmModalStore } from '../../store/useAlarmModalStore';
import { alarmsApi } from '../../api/endpoints/alarms.api';
import { queryClient } from '../../api/queryClient';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

export function ActiveAlarmModal() {
  const p = useAppPalette();
  const { activeAlarm, closeAlarmModal } = useAlarmModalStore();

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
      <Dialog
        visible={Boolean(activeAlarm)}
        onDismiss={handleDismiss}
        style={{
          backgroundColor: p.dialogBg,
          borderRadius: 20,
          borderWidth: 1,
          borderColor: p.dialogBorder,
        }}
      >
        <Dialog.Content style={styles.content}>
          <View style={[styles.iconCircle, { backgroundColor: p.dangerSoft }]}>
            <MaterialCommunityIcons name="alarm-light" size={34} color={p.danger} />
          </View>
          <Text style={[styles.title, { color: p.textPrimary }]}>MemoSphere Alarm</Text>
          <Text style={[styles.label, { color: p.textSecondary }]}>{activeAlarm?.label}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button textColor={p.accent} onPress={handleSnooze}>
            Snooze 10m
          </Button>
          <Button mode="contained" buttonColor={p.danger} textColor="#FFFFFF" onPress={handleDismiss}>
            Dismiss
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: theme.spacing.sm },
  iconCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700' },
  label: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
