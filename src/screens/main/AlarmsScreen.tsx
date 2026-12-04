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
import { AlarmConflict, alarmsApi, NaturalParseResult } from '../../api/endpoints/alarms.api';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  scheduleTestAlarmNotification,
} from '../../services/notifications';
import { wsClient, WsConnectionState } from '../../api/wsClient';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

const REPEAT_OPTIONS: RepeatRule[] = ['none', 'daily', 'weekdays', 'weekly'];
const QUICK_OFFSETS_MIN = [
  { label: '+1 min', minutes: 1 },
  { label: '+5 min', minutes: 5 },
  { label: '+30 min', minutes: 30 },
  { label: '+1 hour', minutes: 60 },
];

export function AlarmsScreen() {
  const p = useAppPalette();
  const dialogStyle = {
    backgroundColor: p.dialogBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: p.dialogBorder,
  };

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

  const [nlInput, setNlInput] = useState('');
  const [nlParsing, setNlParsing] = useState(false);
  const [nlResult, setNlResult] = useState<NaturalParseResult | null>(null);
  const [nlEditLabel, setNlEditLabel] = useState('');
  const [nlFallbackMinutes, setNlFallbackMinutes] = useState('30');
  const [nlConflicts, setNlConflicts] = useState<AlarmConflict[]>([]);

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

  const handleParseNatural = async () => {
    const text = nlInput.trim();
    if (!text) return;
    if (isPreviewMode) {
      setSnackbar('Exit Preview Mode to use the local Python reminder parser.');
      return;
    }
    setNlParsing(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
      const parsed = await alarmsApi.parseNatural({ text, timezone: tz });
      setNlResult(parsed);
      setNlEditLabel(parsed.label);
      setNlConflicts(parsed.conflicts || []);
      setNlFallbackMinutes('30');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not parse reminder.');
    } finally {
      setNlParsing(false);
    }
  };

  const handleConfirmNaturalReminder = async () => {
    if (!nlResult) return;
    const finalLabel = nlEditLabel.trim() || nlResult.label;
    let triggerIso = nlResult.trigger_at;
    if (!triggerIso || nlResult.needs_clarification) {
      const mins = Math.max(1, parseInt(nlFallbackMinutes, 10) || 30);
      triggerIso = new Date(Date.now() + mins * 60_000).toISOString();
    }
    try {
      await createAlarm({
        label: finalLabel,
        trigger_at: triggerIso,
        repeat_rule: 'none',
        enabled: true,
      });
      setNlResult(null);
      setNlInput('');
      setSnackbar(`Reminder scheduled: "${finalLabel}"`);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Failed to schedule reminder.');
    }
  };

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
    const ok = await scheduleTestAlarmNotification('Test Alarm — Multi-pulse 7s ring!');
    setPermStatus(ok ? 'granted' : 'denied');
    setSnackbar(
      ok
        ? 'Test alarm scheduled in 5 seconds (rings & vibrates for ~7s)!'
        : 'Enable notifications first to test alarms.'
    );
  };

  const syncOnline = wsState === 'connected';

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={[styles.screenTitle, { color: p.textPrimary }]}>Alarms</Text>
        <Chip
          compact
          icon={syncOnline ? 'wifi' : 'wifi-sync'}
          style={{
            backgroundColor: syncOnline ? p.successSoft : p.accentSoft,
            borderColor: p.glassBorder,
            borderWidth: 1,
          }}
          textStyle={{ color: syncOnline ? p.success : p.accent, fontWeight: '700', fontSize: 11 }}
        >
          {syncOnline ? 'Live sync' : wsState}
        </Chip>
      </View>
      <Text style={[styles.screenSubtitle, { color: p.textSecondary }]}>
        Natural-language reminders, conflict checks, and 7-second alarm alerts.
      </Text>

      <SurfaceCard style={styles.nlCard}>
        <Text style={[styles.nlTitle, { color: p.accent }]}>Quick Natural Reminder</Text>
        <View style={styles.nlRow}>
          <TextInput
            value={nlInput}
            onChangeText={setNlInput}
            placeholder='e.g. "Call Rahul tomorrow at 5 PM"'
            placeholderTextColor={p.textMuted}
            textColor={p.textPrimary}
            outlineColor={p.glassBorder}
            activeOutlineColor={p.accent}
            mode="outlined"
            dense
            disabled={nlParsing}
            onSubmitEditing={handleParseNatural}
            style={[styles.nlInput, { backgroundColor: p.inputBg }]}
          />
          <Button
            mode="contained"
            buttonColor={p.accent}
            textColor="#FFFFFF"
            compact
            loading={nlParsing}
            disabled={nlParsing || !nlInput.trim()}
            onPress={handleParseNatural}
            style={styles.parseBtn}
          >
            Parse
          </Button>
        </View>
      </SurfaceCard>

      {permStatus !== 'granted' ? (
        <SurfaceCard style={[styles.permCard, { backgroundColor: p.warningSoft, borderColor: p.warning }]}>
          <Text style={[styles.permText, { color: p.textPrimary }]}>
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
          buttonColor={p.accent}
          textColor="#FFFFFF"
          icon="alarm-plus"
          onPress={handleOpenCreate}
          style={styles.flexBtn}
        >
          Create Alarm
        </Button>
        <Button
          mode="outlined"
          textColor={p.accent}
          icon="bell-ring-outline"
          onPress={handleTestNotification}
          style={[styles.flexBtn, { borderColor: p.glassBorder, backgroundColor: p.surfaceSolid }]}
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
            subtitle="Type a natural reminder above, tap Create Alarm, or set one from any Memory."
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
        <Dialog style={dialogStyle} visible={Boolean(nlResult)} onDismiss={() => setNlResult(null)}>
          <Dialog.Title>Confirm Reminder</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Reminder Task"
              value={nlEditLabel}
              onChangeText={setNlEditLabel}
              mode="outlined" textColor={p.textPrimary} outlineColor={p.dialogBorder} activeOutlineColor={p.accent} style={{ backgroundColor: p.dialogInputBg }}
            />
            {nlResult?.local_display && !nlResult.needs_clarification ? (
              <Text style={[styles.parsedTime, { color: p.success }]}>
                Scheduled for: {nlResult.local_display}
              </Text>
            ) : (
              <>
                <Text style={[styles.warnText, { color: p.warning }]}>
                  {nlResult?.clarification_reason || 'Please confirm the exact time below:'}
                </Text>
                <TextInput
                  label="Ring in (minutes from now)"
                  value={nlFallbackMinutes}
                  onChangeText={setNlFallbackMinutes}
                  keyboardType="number-pad"
                  mode="outlined" textColor={p.textPrimary} outlineColor={p.dialogBorder} activeOutlineColor={p.accent} style={{ backgroundColor: p.dialogInputBg }}
                />
              </>
            )}

            {nlConflicts.length > 0 ? (
              <View style={[styles.conflictBox, { backgroundColor: p.dangerSoft }]}>
                <Text style={[styles.conflictTitle, { color: p.danger }]}>Schedule Conflict Detected:</Text>
                {nlConflicts.map((c) => (
                  <Text key={c.id} style={[styles.conflictItem, { color: p.textPrimary }]}>
                    • Clashes with "{c.label}" ({new Date(c.trigger_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                  </Text>
                ))}
              </View>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setNlResult(null)}>Cancel</Button>
            <Button mode="contained" loading={isCreating} disabled={isCreating} onPress={handleConfirmNaturalReminder}>
              Confirm & Save
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog style={dialogStyle} visible={modalOpen} onDismiss={() => setModalOpen(false)}>
          <Dialog.Title>{editingAlarm ? 'Edit Alarm' : 'Create Alarm'}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Alarm Label"
              placeholder="e.g., Partnership Meeting (5h ahead)"
              value={label}
              onChangeText={setLabel}
              mode="outlined" textColor={p.textPrimary} outlineColor={p.dialogBorder} activeOutlineColor={p.accent} style={{ backgroundColor: p.dialogInputBg }}
            />
            <Text style={[styles.fieldLabel, { color: p.textSecondary }]}>Ring in (minutes from now)</Text>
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
              mode="outlined" textColor={p.textPrimary} outlineColor={p.dialogBorder} activeOutlineColor={p.accent} style={{ backgroundColor: p.dialogInputBg }}
            />
            <Text style={[styles.fieldLabel, { color: p.textSecondary }]}>Repeat</Text>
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

        <Dialog style={dialogStyle} visible={Boolean(deleteTarget)} onDismiss={() => setDeleteTarget(null)}>
          <Dialog.Title>Delete alarm?</Dialog.Title>
          <Dialog.Content>
            <Text style={[styles.dialogBody, { color: p.textPrimary }]}>
              Delete "{deleteTarget?.label}"? Its scheduled notification will be cancelled.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteTarget(null)}>Cancel</Button>
            <Button mode="contained" buttonColor={p.danger} onPress={handleConfirmDelete}>
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Portal>
        <Snackbar
          visible={Boolean(snackbar)}
          onDismiss={() => setSnackbar('')}
          duration={3000}
          wrapperStyle={{ bottom: 92, zIndex: 999 }}
          style={{
            backgroundColor: p.isDark ? '#1B2740' : '#17233B',
            borderRadius: 14,
            borderWidth: 1,
            borderColor: p.dialogBorder,
          }}
        >
          <Text style={{ color: '#F3F6FF', fontSize: 13 }}>{snackbar}</Text>
        </Snackbar>
      </Portal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screenTitle: { fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
  screenSubtitle: { fontSize: 14, lineHeight: 20 },
  nlCard: { gap: theme.spacing.sm },
  nlTitle: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  nlRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  nlInput: { flex: 1 },
  parseBtn: { borderRadius: 12 },
  permCard: { gap: theme.spacing.sm },
  permText: { fontSize: 13, lineHeight: 19 },
  topBtnRow: { flexDirection: 'row', gap: theme.spacing.sm },
  flexBtn: { flex: 1, borderRadius: 14 },
  list: { gap: theme.spacing.md },
  dialogContent: { gap: theme.spacing.sm },
  parsedTime: { fontSize: 13, fontWeight: '700' },
  warnText: { fontSize: 12, fontWeight: '600' },
  conflictBox: { padding: theme.spacing.sm, borderRadius: theme.radius.md, gap: 4 },
  conflictTitle: { fontSize: 12, fontWeight: '700' },
  conflictItem: { fontSize: 12 },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  dialogBody: { fontSize: 14, lineHeight: 20 },
});
