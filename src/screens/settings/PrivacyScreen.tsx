import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  Divider,
  IconButton,
  Snackbar,
  Switch,
  Text,
  TextInput,
} from 'react-native-paper';
import { stopScreenCapture } from 'screen-observer';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { authApi, FocusTestResult } from '../../api/endpoints/auth.api';
import { UserSettings } from '../../api/schemas/auth.schema';
import { PREVIEW_DEFAULT_SETTINGS } from '../../features/auth/auth.mock';
import {
  MEETING_LEAD_HOUR_OPTIONS,
  MISSED_CALL_DAY_OPTIONS,
  RETENTION_DAY_OPTIONS,
} from '../../config/constants';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

const QUIET_PRESETS = [
  { label: '10 PM – 7 AM', start: 22, end: 7 },
  { label: '11 PM – 8 AM', start: 23, end: 8 },
  { label: '9 PM – 6 AM', start: 21, end: 6 },
];

const DAILY_CAP_PRESETS = [3, 5, 10, 20];

function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:00 ${suffix}`;
}

export function PrivacyScreen() {
  const p = useAppPalette();
  const { isPreviewSession } = useAuth();
  const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

  const [settings, setSettings] = useState<UserSettings>({
    ...PREVIEW_DEFAULT_SETTINGS,
    timezone: deviceTz,
  });
  const [dailyCapInput, setDailyCapInput] = useState(
    String(PREVIEW_DEFAULT_SETTINGS.max_daily_suggestions)
  );
  const [loading, setLoading] = useState(!isPreviewSession);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testResult, setTestResult] = useState<FocusTestResult | null>(null);
  const [snackbar, setSnackbar] = useState('');

  const fetchSettings = async () => {
    if (isPreviewSession) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const data = await authApi.getSettings();
      setSettings(data);
      setDailyCapInput(String(data.max_daily_suggestions));
    } catch (err) {
      const apiErr = err as ApiError;
      setLoadError(apiErr?.message || 'Unable to load your settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [isPreviewSession]);

  const setDailyCap = (value: number) => {
    const clamped = Math.max(1, Math.min(100, Math.round(value)));
    setSettings((s) => ({ ...s, max_daily_suggestions: clamped }));
    setDailyCapInput(String(clamped));
  };

  const handleDailyCapTextChange = (text: string) => {
    const digitsOnly = text.replace(/[^0-9]/g, '');
    setDailyCapInput(digitsOnly);
    const parsed = parseInt(digitsOnly, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 100) {
      setSettings((s) => ({ ...s, max_daily_suggestions: parsed }));
    }
  };

  const handleDailyCapBlur = () => {
    const parsed = parseInt(dailyCapInput, 10);
    if (Number.isNaN(parsed)) {
      setDailyCapInput(String(settings.max_daily_suggestions));
    } else {
      setDailyCap(parsed);
    }
  };

  const stepQuietHour = (field: 'quiet_start_hour' | 'quiet_end_hour', delta: number) => {
    setSettings((s) => ({
      ...s,
      [field]: (((s[field] + delta) % 24) + 24) % 24,
    }));
  };

  const handleToggleMasterPause = async (paused: boolean) => {
    if (isPreviewSession) {
      setSettings((s) => ({ ...s, master_pause_enabled: paused }));
      return;
    }
    try {
      if (paused) {
        await stopScreenCapture().catch(() => {});
      }
      const updated = await authApi.toggleMasterPause(paused);
      setSettings(updated);
      setSnackbar(
        paused
          ? 'MemoSphere paused (observation & live alerts stopped; scheduled alarms intact).'
          : 'MemoSphere resumed.'
      );
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update Master Pause.');
    }
  };

  const handleSave = async () => {
    const parsedCap = parseInt(dailyCapInput, 10);
    const safeCap = Number.isNaN(parsedCap)
      ? settings.max_daily_suggestions
      : Math.max(1, Math.min(100, parsedCap));
    const payload = {
      ...settings,
      max_daily_suggestions: safeCap,
      timezone: deviceTz,
    };
    setDailyCapInput(String(safeCap));

    if (isPreviewSession) {
      setSettings(payload);
      setSnackbar('Preview Mode: Settings saved locally only.');
      return;
    }
    setSaving(true);
    try {
      const updated = await authApi.updateSettings(payload);
      setSettings(updated);
      setDailyCapInput(String(updated.max_daily_suggestions));
      setSnackbar('Focus & privacy preferences saved.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePause = async (duration: '1h' | 'tomorrow' | 'resume') => {
    if (isPreviewSession) {
      setSnackbar('Exit Preview Mode to pause live suggestions.');
      return;
    }
    try {
      const updated = await authApi.pauseSuggestions(duration);
      setSettings(updated);
      setSnackbar(
        duration === 'resume'
          ? 'Suggestions resumed.'
          : duration === '1h'
            ? 'Suggestions paused for 1 hour.'
            : 'Suggestions paused until tomorrow morning.'
      );
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update pause state.');
    }
  };

  const handleTestPolicy = async (sampleType: 'normal' | 'important') => {
    if (isPreviewSession) return;
    try {
      const res = await authApi.testFocusPolicy(sampleType);
      setTestResult(res);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not test focus settings.');
    }
  };

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading your focus & privacy settings..." />
      </ScreenContainer>
    );
  }

  if (loadError) {
    return (
      <ScreenContainer>
        <SurfaceCard>
          <ErrorState message={loadError} onRetry={fetchSettings} />
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  const isPaused =
    Boolean(settings.paused_until) &&
    new Date(settings.paused_until as string).getTime() > Date.now();

  const isOvernightQuiet = settings.quiet_start_hour > settings.quiet_end_hour;

  return (
    <ScreenContainer>
      <SurfaceCard
        style={[
          styles.card,
          settings.master_pause_enabled ? { backgroundColor: p.warningSoft } : undefined,
        ]}
      >
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Pause MemoSphere</Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Stops screen observation & live interruptions together. Scheduled alarms stay active.
            </Text>
          </View>
          <Switch
            value={Boolean(settings.master_pause_enabled)}
            onValueChange={handleToggleMasterPause}
          />
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Focus & Attention Controls
        </Text>
        <Text style={[styles.caption, { color: p.textSecondary }]}>
          Evaluated in your timezone ({deviceTz}). Held items wait safely for your Daily Briefing.
        </Text>

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>
          {isPaused
            ? `Paused until ${new Date(settings.paused_until as string).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : 'Quick Pause Suggestions'}
        </Text>
        <View style={styles.chipWrap}>
          {isPaused ? (
            <Button mode="contained-tonal" compact onPress={() => handlePause('resume')}>
              Resume Now
            </Button>
          ) : (
            <>
              <Button mode="outlined" compact onPress={() => handlePause('1h')}>
                Pause 1 Hour
              </Button>
              <Button mode="outlined" compact onPress={() => handlePause('tomorrow')}>
                Until Tomorrow
              </Button>
            </>
          )}
        </View>

        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>Quiet Hours</Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              No live interruptions during rest or deep work (handles midnight wrap).
            </Text>
          </View>
          <Switch
            value={settings.quiet_hours_enabled}
            onValueChange={(val) => setSettings((s) => ({ ...s, quiet_hours_enabled: val }))}
          />
        </View>

        {settings.quiet_hours_enabled ? (
          <View style={styles.customBox}>
            <View style={styles.stepperRow}>
              <Text style={[styles.stepperLabel, { color: p.textPrimary }]}>Start Time</Text>
              <View style={styles.stepperControls}>
                <IconButton
                  icon="minus"
                  mode="outlined"
                  size={18}
                  onPress={() => stepQuietHour('quiet_start_hour', -1)}
                />
                <Text style={[styles.stepperValue, { color: p.accent }]}>
                  {formatHour(settings.quiet_start_hour)}
                </Text>
                <IconButton
                  icon="plus"
                  mode="outlined"
                  size={18}
                  onPress={() => stepQuietHour('quiet_start_hour', 1)}
                />
              </View>
            </View>

            <View style={styles.stepperRow}>
              <Text style={[styles.stepperLabel, { color: p.textPrimary }]}>End Time</Text>
              <View style={styles.stepperControls}>
                <IconButton
                  icon="minus"
                  mode="outlined"
                  size={18}
                  onPress={() => stepQuietHour('quiet_end_hour', -1)}
                />
                <Text style={[styles.stepperValue, { color: p.accent }]}>
                  {formatHour(settings.quiet_end_hour)}
                </Text>
                <IconButton
                  icon="plus"
                  mode="outlined"
                  size={18}
                  onPress={() => stepQuietHour('quiet_end_hour', 1)}
                />
              </View>
            </View>

            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Active: {formatHour(settings.quiet_start_hour)} – {formatHour(settings.quiet_end_hour)}
              {isOvernightQuiet ? ' (overnight)' : ''}
            </Text>

            <View style={styles.chipWrap}>
              {QUIET_PRESETS.map((preset) => (
                <Chip
                  key={preset.label}
                  compact
                  selected={
                    settings.quiet_start_hour === preset.start &&
                    settings.quiet_end_hour === preset.end
                  }
                  onPress={() =>
                    setSettings((s) => ({
                      ...s,
                      quiet_start_hour: preset.start,
                      quiet_end_hour: preset.end,
                    }))
                  }
                >
                  {preset.label}
                </Chip>
              ))}
            </View>
          </View>
        ) : null}

        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>Important Only Mode</Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Only interrupt for meetings, deadlines, alarms & missed calls. Everything else waits for your briefing.
            </Text>
          </View>
          <Switch
            value={settings.important_only_mode}
            onValueChange={(val) => setSettings((s) => ({ ...s, important_only_mode: val }))}
          />
        </View>

        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>
          Max live suggestions per day (1–100)
        </Text>
        <View style={styles.stepperRow}>
          <Text style={[styles.stepperLabel, { color: p.textPrimary }]}>Custom Limit</Text>
          <View style={styles.stepperControls}>
            <IconButton
              icon="minus"
              mode="outlined"
              size={18}
              disabled={settings.max_daily_suggestions <= 1}
              onPress={() => setDailyCap(settings.max_daily_suggestions - 1)}
            />
            <TextInput
              mode="outlined"
              dense
              keyboardType="number-pad"
              value={dailyCapInput}
              onChangeText={handleDailyCapTextChange}
              onBlur={handleDailyCapBlur}
              maxLength={3}
              textColor={p.textPrimary}
              outlineColor={p.glassBorder}
              activeOutlineColor={p.accent}
              style={[styles.capInput, { backgroundColor: p.inputBg }]}
              contentStyle={styles.capInputContent}
            />
            <IconButton
              icon="plus"
              mode="outlined"
              size={18}
              disabled={settings.max_daily_suggestions >= 100}
              onPress={() => setDailyCap(settings.max_daily_suggestions + 1)}
            />
          </View>
        </View>
        <View style={styles.chipWrap}>
          {DAILY_CAP_PRESETS.map((cap) => (
            <Chip
              key={cap}
              compact
              selected={settings.max_daily_suggestions === cap}
              onPress={() => setDailyCap(cap)}
            >
              {cap}/day
            </Chip>
          ))}
        </View>

        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>Test Saved Focus Rules</Text>
        <View style={styles.chipWrap}>
          <Button mode="contained-tonal" compact onPress={() => handleTestPolicy('normal')}>
            Test Normal Msg
          </Button>
          <Button mode="contained-tonal" compact onPress={() => handleTestPolicy('important')}>
            Test Urgent Meeting
          </Button>
        </View>
        {testResult ? (
          <View style={[styles.testBox, { backgroundColor: p.accentSoft }]}>
            <Text style={[styles.testDecision, { color: p.accent }]}>
              Decision: {testResult.decision.toUpperCase()} ({testResult.delivered_today}/{testResult.max_daily_suggestions} today)
            </Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>{testResult.reason}</Text>
          </View>
        ) : null}
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Alarm & Memory Retention
        </Text>
        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>
          Meeting alarm lead time ({settings.meeting_lead_hours}h before)
        </Text>
        <View style={styles.chipWrap}>
          {MEETING_LEAD_HOUR_OPTIONS.map((hrs) => (
            <Chip
              key={hrs}
              compact
              selected={settings.meeting_lead_hours === hrs}
              onPress={() => setSettings((s) => ({ ...s, meeting_lead_hours: hrs }))}
            >
              {hrs}h
            </Chip>
          ))}
        </View>

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>
          Missed-call reminder (after {settings.missed_call_reminder_days}d)
        </Text>
        <View style={styles.chipWrap}>
          {MISSED_CALL_DAY_OPTIONS.map((days) => (
            <Chip
              key={days}
              compact
              selected={settings.missed_call_reminder_days === days}
              onPress={() =>
                setSettings((s) => ({ ...s, missed_call_reminder_days: days }))
              }
            >
              {days}d
            </Chip>
          ))}
        </View>

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>Memory retention window</Text>
        <View style={styles.chipWrap}>
          {RETENTION_DAY_OPTIONS.map((opt) => (
            <Chip
              key={opt.value}
              compact
              selected={settings.memory_retention_days === opt.value}
              onPress={() =>
                setSettings((s) => ({ ...s, memory_retention_days: opt.value }))
              }
            >
              {opt.label}
            </Chip>
          ))}
        </View>
      </SurfaceCard>

      <Button
        mode="contained"
        onPress={handleSave}
        loading={saving}
        disabled={saving}
        style={styles.saveBtn}
      >
        Save Preferences
      </Button>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2600}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.sm },
  sectionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  fieldLabel: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 17 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  divider: { marginVertical: theme.spacing.xs },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
  switchInfo: { flex: 1, gap: 2 },
  customBox: { gap: theme.spacing.xs, paddingTop: theme.spacing.xs },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepperLabel: { fontSize: 14, fontWeight: '600' },
  stepperControls: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  stepperValue: { minWidth: 84, textAlign: 'center', fontSize: 15, fontWeight: '700' },
  capInput: { width: 68, height: 38 },
  capInputContent: { textAlign: 'center', fontWeight: '700' },
  testBox: { padding: theme.spacing.sm, borderRadius: theme.radius.md, gap: 2 },
  testDecision: { fontSize: 12, fontWeight: '700' },
  saveBtn: { borderRadius: theme.radius.md },
});
