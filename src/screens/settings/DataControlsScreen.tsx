import React, { useEffect, useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import {
  Button,
  Dialog,
  Divider,
  Portal,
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
import { authApi, PrivacySummaryResponse } from '../../api/endpoints/auth.api';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

export function DataControlsScreen() {
  const { isPreviewSession, logout } = useAuth();
  const [summary, setSummary] = useState<PrivacySummaryResponse | null>(null);
  const [loading, setLoading] = useState(!isPreviewSession);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmWord, setConfirmWord] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  const loadPrivacy = async () => {
    if (isPreviewSession) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await authApi.getPrivacySummary();
      setSummary(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Unable to load privacy controls.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrivacy();
  }, [isPreviewSession]);

  const handleToggleMasterPause = async (paused: boolean) => {
    if (isPreviewSession || !summary) return;
    setBusy(true);
    try {
      if (paused) {
        await stopScreenCapture().catch(() => {});
      }
      await authApi.toggleMasterPause(paused);
      await loadPrivacy();
      setSnackbar(
        paused
          ? 'MemoSphere paused (observation & interruptions stopped; scheduled alarms intact).'
          : 'MemoSphere resumed with your Focus Controls active.'
      );
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update Master Pause.');
    } finally {
      setBusy(false);
    }
  };

  const handleExportData = async () => {
    if (isPreviewSession) return;
    setBusy(true);
    try {
      const payload = await authApi.exportMyData();
      const jsonText = JSON.stringify(payload, null, 2);
      await Share.share({
        title: 'MemoSphere Data Export (JSON)',
        message: jsonText,
      });
      setSnackbar('Personal data snapshot exported (JSON).');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not export data.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeleteAccount = async () => {
    if (confirmWord.trim().toUpperCase() !== 'DELETE') {
      setSnackbar('Type DELETE exactly to confirm.');
      return;
    }
    if (!password) {
      setSnackbar('Enter your account password to reauthenticate.');
      return;
    }
    setDeleting(true);
    try {
      await stopScreenCapture().catch(() => {});
      await authApi.deleteMyAccount(password, confirmWord.trim().toUpperCase());
      setDeleteDialogOpen(false);
      setPassword('');
      setConfirmWord('');
      await logout();
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not delete account.');
    } finally {
      setDeleting(false);
    }
  };

  if (isPreviewSession) {
    return (
      <ScreenContainer>
        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionTitle}>Privacy & Data Controls</Text>
          <Text style={styles.caption}>
            Sign in to view your live privacy disclosures, export your data, or manage your account.
          </Text>
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Loading Privacy & Data Controls..." />
      </ScreenContainer>
    );
  }

  if (error || !summary) {
    return (
      <ScreenContainer>
        <SurfaceCard>
          <ErrorState message={error || 'Unable to load privacy settings.'} onRetry={loadPrivacy} />
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  const { disclosures, counts } = summary;

  return (
    <ScreenContainer>
      {/* Single Master Pause Control */}
      <SurfaceCard style={[styles.card, summary.master_pause_enabled ? styles.pausedCard : undefined]}>
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.sectionTitle}>Pause MemoSphere</Text>
            <Text style={styles.caption}>
              Stops live screen observation, ignores new captures, and holds interruptions quietly. Scheduled alarms remain active.
            </Text>
          </View>
          <Switch
            value={summary.master_pause_enabled}
            disabled={busy}
            onValueChange={handleToggleMasterPause}
          />
        </View>
      </SurfaceCard>

      {/* Disclosures */}
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>How MemoSphere Handles Your Data</Text>

        <Text style={styles.fieldLabel}>1. Screen Observation</Text>
        <Text style={styles.body}>{disclosures.screen_observation}</Text>
        <Divider />

        <Text style={styles.fieldLabel}>2. Backend-Local OCR</Text>
        <Text style={styles.body}>{disclosures.local_ocr}</Text>
        <Divider />

        <Text style={styles.fieldLabel}>3. Gemini AI Reasoning</Text>
        <Text style={styles.body}>{disclosures.gemini_ai}</Text>
        <Divider />

        <Text style={styles.fieldLabel}>4. Database Storage & Retention</Text>
        <Text style={styles.body}>{disclosures.data_storage}</Text>
        <Text style={styles.metaLine}>
          Stored in your account: {counts.memories} memories • {counts.alarms} alarms • {counts.projects} projects • {counts.timeline_events} timeline events • {counts.assistant_messages} chat messages
        </Text>
      </SurfaceCard>

      {/* Export My Data */}
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>Export My Data</Text>
        <Text style={styles.caption}>
          Generate a consistent JSON snapshot of your profile, settings, memories, alarms, projects, timeline, and assistant history (excludes password hashes and tokens).
        </Text>
        <Button
          mode="contained-tonal"
          icon="download-outline"
          loading={busy}
          disabled={busy}
          onPress={handleExportData}
          style={styles.btn}
        >
          Export Personal Data (JSON)
        </Button>
      </SurfaceCard>

      {/* Delete Account */}
      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: theme.colors.danger }]}>Delete Account</Text>
        <Text style={styles.caption}>{disclosures.deletion_policy}</Text>
        <Button
          mode="outlined"
          icon="account-remove-outline"
          textColor={theme.colors.danger}
          disabled={busy}
          onPress={() => setDeleteDialogOpen(true)}
          style={[styles.btn, { borderColor: theme.colors.danger }]}
        >
          Permanently Delete Account
        </Button>
      </SurfaceCard>

      <Portal>
        <Dialog visible={deleteDialogOpen} onDismiss={() => setDeleteDialogOpen(false)}>
          <Dialog.Title>Delete MemoSphere Account?</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={styles.caption}>
              This permanently removes your account, memories, alarms, projects, timeline logs, and active sessions. Enter your password and type DELETE to confirm.
            </Text>
            <TextInput
              label="Current Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              mode="outlined"
              disabled={deleting}
            />
            <TextInput
              label='Type "DELETE" to confirm'
              value={confirmWord}
              onChangeText={setConfirmWord}
              autoCapitalize="characters"
              mode="outlined"
              disabled={deleting}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={deleting} onPress={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.danger}
              loading={deleting}
              disabled={deleting}
              onPress={handleConfirmDeleteAccount}
            >
              Delete Forever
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
  card: { gap: theme.spacing.sm },
  pausedCard: {
    backgroundColor: theme.colors.warningSoft,
  },
  sectionTitle: { ...theme.typography.titleMedium },
  fieldLabel: { ...theme.typography.titleSmall },
  body: { ...theme.typography.body, fontSize: 13 },
  caption: { ...theme.typography.caption },
  metaLine: { fontSize: 12, fontWeight: '600', color: theme.colors.primary },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  switchInfo: { flex: 1, gap: 4 },
  btn: { borderRadius: theme.radius.md, marginTop: 4 },
  dialogContent: { gap: theme.spacing.sm },
});
