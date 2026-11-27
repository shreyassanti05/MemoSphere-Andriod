import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, Portal, Snackbar, Text, TextInput } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlarmCard } from '../../components/alarms/AlarmCard';
import { useAlarms } from '../../features/alarms/hooks/useAlarms';
import { AlarmItem, RepeatRule } from '../../api/schemas/alarm.schema';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  scheduleTestAlarmNotification,
} from '../../services/notifications';
import { wsClient, WsConnectionState } from '../../api/wsClient';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

const REPEAT_OPTIONS: RepeatRule[] = ['none', 'daily', 'weekdays', 'weekly'];
const QUICK_OFFSETS_MIN = [
  { label: '+1 min', minutes: 1 },
  { label: '+5 min', minutes: 5 },
  { label: '+30 min', minutes: 30 },
  { label: '+1 hour', minutes: 60 },
];

export function AlarmsScreen() {
  const {
    alarms,
    isPreviewMode,
    isLoading,
    isError,
    error,
    refetch,
    createAlarm,
    isCreating,
    updateAlarm,
    deleteAlarm,
    busyAlarmId,
  } = useAlarms();

  const [permStatus, setPermStatus] = useState<'granted' | 'denied' | 'undetermined'>('undetermined');
  const [wsState, setWsState] = useState<WsConnectionState>(wsClient.getState());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAlarm, setEditingAlarm] = useState<AlarmItem | null>(null);
  const [label, setLabel] = useState('');
  const [minutesFromNow, setMinutesFromNow] = useState('5');
  const [repeatRule, setRepeatRule] = useState<RepeatRule>('none');
  const [deleteTarget, setDeleteTarget] = useState<AlarmItem | null>(null);
  const [snackbar, setSnackbar] = useState('');

  useEffect(() => {
    getNotificationPermissionStatus().then(setPermStatus).catch(() => {});
    return wsClient.subscribeState(setWsState);
  }, []);

  const handleRequestPermission = async () => {
    const ok = await requestNotificationPermission();
    setPermStatus(ok ? 'granted' : 'denied');
    setSnackbar(ok ? 'Notifications enabled for MemoSphere alarms.' : 'Notification permission denied.');
  };

  const handleOpenCreate = () => {
    setEditingAlarm(null);
    setLabel('');
    setMinutesFromNow('5');
    setRepeatRule('none');
    setModalOpen(true);
  };

  const handleOpenEdit = (alarm: AlarmItem) => {
    setEditingAlarm(alarm);
    setLabel(alarm.label);
    const diffMin = Math.max(1, Math.round((new Date(alarm.trigger_at).getTime() - Date.now()) / 60_000));
    setMinutesFromNow(String(diffMin));
    setRepeatRule(alarm.repeat_rule);
    setModalOpen(true);
  };

  const handleSaveAlarm = async () => {
    if (isPreviewMode) {
      setModalOpen(false);
      setSnackbar('Exit Preview Mode to create or edit real backend alarms.');
      return;
    }
    const cleanLabel = label.trim();
    const mins = Math.max(1, parseInt(minutesFromNow, 10) || 5);
    if (!cleanLabel) {
      setSnackbar('Enter an alarm label.');
      return;
    }

    const triggerIso = new Date(Date.now() + mins * 60_000).toISOString();
    try {
      if (editingAlarm) {
        await updateAlarm({
          id: editingAlarm.id,
          label: cleanLabel,
          trigger_at: triggerIso,
          repeat_rule: repeatRule,
        });
        setSnackbar('Alarm updated.');
      } else {
        await createAlarm({
          label: cleanLabel,
          trigger_at: triggerIso,
          repeat_rule: repeatRule,
          enabled: true,
        });
        setSnackbar('Alarm created and synced.');
      }
      setModalOpen(false);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not save alarm.');
    }
  };

  const handleToggleEnabled = async (alarm: AlarmItem, nextEnabled: boolean) => {
    try {
      await updateAlarm({ id: alarm.id, enabled: nextEnabled });
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Failed to update alarm.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await deleteAlarm(target.id);
      setSnackbar('Alarm deleted.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Failed to delete alarm.');
    }
  };

  const handleTestNotification = async () => {
    const ok = await scheduleTestAlarmNotification('Test Alarm — Works in foreground & background!');
    setPermStatus(ok ? 'granted' : 'denied');
    setSnackbar(
      ok
        ? 'Test notification scheduled in 5 seconds! You can minimize the app to test background delivery.'
        : 'Enable notifications first to test alarms.'
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Alarms</Text>
        <Chip compact icon={wsState === 'connected' ? 'wifi' : 'wifi-sync'}>
          {wsState === 'connected' ? 'Live sync' : wsState}
        </Chip>
      </View>
      <Text style={styles.screenSubtitle}>
        Backend-synced reminders with Android notifications and live updates.
      </Text>

      {permStatus !== 'granted' ? (
        <SurfaceCard style={styles.permCard}>
          <Text style={styles.permText}>
            Notification permission is {permStatus}. Enable notifications so alarms ring on your phone.
          </Text>
          <Button mode="contained-tonal" compact onPress={handleRequestPermission}>
            Enable Notifications
          </Button>
        </SurfaceCard>
      ) : null}

      <View style={styles.topBtnRow}>
        <Button
          mode="contained"
          icon="alarm-plus"
          onPress={handleOpenCreate}
          style={styles.flexBtn}
        >
          Create Alarm
        </Button>
        <Button
          mode="outlined"
          icon="bell-ring-outline"
          onPress={handleTestNotification}
          style={styles.flexBtn}
        >
          Test (5s)
        </Button>
      </View>

      {isLoading ? (
        <SurfaceCard>
          <LoadingState message="Loading your alarms..." />
        </SurfaceCard>
      ) : isError ? (
        <SurfaceCard>
          <ErrorState message={error?.message} onRetry={() => refetch()} />
        </SurfaceCard>
      ) : alarms.length === 0 ? (
        <SurfaceCard>
          <EmptyState
            icon="alarm-off"
            title="No alarms scheduled"
            subtitle="Create an alarm above, or approve a reminder suggestion in the Approvals tab."
          />
        </SurfaceCard>
      ) : (
        <View style={styles.list}>
          {alarms.map((alarm) => (
            <AlarmCard
              key={alarm.id}
              alarm={alarm}
              busy={busyAlarmId === alarm.id}
              onToggleEnabled={handleToggleEnabled}
              onEdit={handleOpenEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </View>
      )}

      <Portal>
        {/* Create / Edit Alarm Dialog */}
        <Dialog visible={modalOpen} onDismiss={() => setModalOpen(false)}>
          <Dialog.Title>{editingAlarm ? 'Edit Alarm' : 'Create Alarm'}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Alarm Label"
              placeholder="e.g., Partnership Meeting (5h ahead)"
              value={label}
              onChangeText={setLabel}
              mode="outlined"
            />
            <Text style={styles.fieldLabel}>Ring in (minutes from now)</Text>
            <View style={styles.chipRow}>
              {QUICK_OFFSETS_MIN.map((opt) => (
                <Chip
                  key={opt.minutes}
                  compact
                  selected={minutesFromNow === String(opt.minutes)}
                  onPress={() => setMinutesFromNow(String(opt.minutes))}
                >
                  {opt.label}
                </Chip>
              ))}
            </View>
            <TextInput
              label="Custom minutes from now"
              value={minutesFromNow}
              onChangeText={setMinutesFromNow}
              keyboardType="number-pad"
              mode="outlined"
            />
            <Text style={styles.fieldLabel}>Repeat</Text>
            <View style={styles.chipRow}>
              {REPEAT_OPTIONS.map((rule) => (
                <Chip
                  key={rule}
                  compact
                  selected={repeatRule === rule}
                  onPress={() => setRepeatRule(rule)}
                >
                  {rule === 'none' ? 'Once' : rule}
                </Chip>
              ))}
            </View>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setModalOpen(false)}>Cancel</Button>
            <Button mode="contained" loading={isCreating} disabled={isCreating} onPress={handleSaveAlarm}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog visible={Boolean(deleteTarget)} onDismiss={() => setDeleteTarget(null)}>
          <Dialog.Title>Delete alarm?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogBody}>
              Delete "{deleteTarget?.label}"? Its scheduled notification will be cancelled.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteTarget(null)}>Cancel</Button>
            <Button mode="contained" buttonColor={theme.colors.danger} onPress={handleConfirmDelete}>
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={3000}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenTitle: {
    ...theme.typography.titleLarge,
  },
  screenSubtitle: {
    ...theme.typography.body,
  },
  permCard: {
    backgroundColor: theme.colors.warningSoft,
    gap: theme.spacing.sm,
  },
  permText: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
  topBtnRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  flexBtn: {
    flex: 1,
    borderRadius: theme.radius.md,
  },
  list: {
    gap: theme.spacing.md,
  },
  dialogContent: {
    gap: theme.spacing.sm,
  },
  fieldLabel: {
    ...theme.typography.caption,
    fontWeight: '700',
    marginTop: 2,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  dialogBody: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
});
