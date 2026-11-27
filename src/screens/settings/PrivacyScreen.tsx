import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Snackbar, Switch, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { authApi } from '../../api/endpoints/auth.api';
import { UserSettings } from '../../api/schemas/auth.schema';
import { PREVIEW_DEFAULT_SETTINGS } from '../../features/auth/auth.mock';
import {
  MEETING_LEAD_HOUR_OPTIONS,
  MISSED_CALL_DAY_OPTIONS,
  RETENTION_DAY_OPTIONS,
} from '../../config/constants';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

export function PrivacyScreen() {
  const { isPreviewSession } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(PREVIEW_DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(!isPreviewSession);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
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

  const handleSave = async () => {
    if (isPreviewSession) {
      setSnackbar('Preview Mode: Settings saved locally only until backend connects.');
      return;
    }
    setSaving(true);
    try {
      const updated = await authApi.updateSettings(settings);
      setSettings(updated);
      setSnackbar('Settings saved to MemoSphere.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading your privacy & alarm settings..." />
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

  return (
    <ScreenContainer>
      {/* Part C — Alarm & Missed-Call Settings UI (Scheduling comes on Day 5) */}
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>Alarm & Follow-Up Preferences</Text>
        <Text style={styles.caption}>
          Saved to your account. Actual alarm scheduling activates on Day 5.
        </Text>

        <Text style={styles.fieldLabel}>
          Meeting alarm lead time ({settings.meeting_lead_hours}h before)
        </Text>
        <View style={styles.chipWrap}>
          {MEETING_LEAD_HOUR_OPTIONS.map((hrs) => (
            <Chip
              key={hrs}
              selected={settings.meeting_lead_hours === hrs}
              onPress={() => setSettings((s) => ({ ...s, meeting_lead_hours: hrs }))}
            >
              {hrs}h
            </Chip>
          ))}
        </View>

        <Divider style={styles.divider} />

        <Text style={styles.fieldLabel}>
          Unreturned missed-call reminder (after {settings.missed_call_reminder_days}d)
        </Text>
        <View style={styles.chipWrap}>
          {MISSED_CALL_DAY_OPTIONS.map((days) => (
            <Chip
              key={days}
              selected={settings.missed_call_reminder_days === days}
              onPress={() =>
                setSettings((s) => ({ ...s, missed_call_reminder_days: days }))
              }
            >
              {days}d
            </Chip>
          ))}
        </View>
      </SurfaceCard>

      {/* Part B — Privacy Controls */}
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>Privacy Controls</Text>

        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.fieldLabel}>Screen observation preference</Text>
            <Text style={styles.caption}>
              Explicit Android consent is always requested before any capture starts.
            </Text>
          </View>
          <Switch
            value={settings.screen_observation_enabled}
            onValueChange={(val) =>
              setSettings((s) => ({ ...s, screen_observation_enabled: val }))
            }
          />
        </View>

        <Divider style={styles.divider} />

        <Text style={styles.fieldLabel}>Memory retention window</Text>
        <View style={styles.chipWrap}>
          {RETENTION_DAY_OPTIONS.map((opt) => (
            <Chip
              key={opt.value}
              selected={settings.memory_retention_days === opt.value}
              onPress={() =>
                setSettings((s) => ({ ...s, memory_retention_days: opt.value }))
              }
            >
              {opt.label}
            </Chip>
          ))}
        </View>

        <Divider style={styles.divider} />

        <Text style={styles.comingSoon}>
          Bulk Clear Memory: Coming later (activates once backend memory delete endpoint is wired).
        </Text>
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
  card: {
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.titleMedium,
  },
  fieldLabel: {
    ...theme.typography.titleSmall,
  },
  caption: {
    ...theme.typography.caption,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  divider: {
    marginVertical: theme.spacing.xs,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  switchInfo: {
    flex: 1,
    gap: 2,
  },
  comingSoon: {
    ...theme.typography.caption,
    fontStyle: 'italic',
  },
  saveBtn: {
    borderRadius: theme.radius.md,
  },
});
