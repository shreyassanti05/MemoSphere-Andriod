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
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

export function DataControlsScreen() {
  const p = useAppPalette();
  const dialogStyle = {
    backgroundColor: p.dialogBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: p.dialogBorder,
  };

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
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
            Privacy & Data Controls
          </Text>
          <Text style={[styles.caption, { color: p.textSecondary }]}>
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
      <SurfaceCard
        style={[
          styles.card,
          summary.master_pause_enabled ? { backgroundColor: p.warningSoft } : undefined,
        ]}
      >
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Pause MemoSphere</Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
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

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          How MemoSphere Handles Your Data
        </Text>

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>1. Screen Observation</Text>
        <Text style={[styles.body, { color: p.textSecondary }]}>
          {disclosures.screen_observation}
        </Text>
        <Divider style={{ backgroundColor: p.divider }} />

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>2. Backend-Local OCR</Text>
        <Text style={[styles.body, { color: p.textSecondary }]}>{disclosures.local_ocr}</Text>
        <Divider style={{ backgroundColor: p.divider }} />

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>3. Gemini AI Reasoning</Text>
        <Text style={[styles.body, { color: p.textSecondary }]}>{disclosures.gemini_ai}</Text>
        <Divider style={{ backgroundColor: p.divider }} />

        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>
          4. Database Storage & Retention
        </Text>
        <Text style={[styles.body, { color: p.textSecondary }]}>{disclosures.data_storage}</Text>
        <Text style={[styles.metaLine, { color: p.accent }]}>
          Stored in your account: {counts.memories} memories · {counts.alarms} alarms · {counts.projects} projects · {counts.timeline_events} timeline events · {counts.assistant_messages} chat messages
        </Text>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Export My Data</Text>
        <Text style={[styles.caption, { color: p.textSecondary }]}>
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

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.danger }]}>Delete Account</Text>
        <Text style={[styles.caption, { color: p.textSecondary }]}>
          {disclosures.deletion_policy}
        </Text>
        <Button
          mode="outlined"
          icon="account-remove-outline"
          textColor={p.danger}
          disabled={busy}
          onPress={() => setDeleteDialogOpen(true)}
          style={[styles.btn, { borderColor: p.danger }]}
        >
          Permanently Delete Account
        </Button>
      </SurfaceCard>

      <Portal>
        <Dialog style={dialogStyle} visible={deleteDialogOpen} onDismiss={() => setDeleteDialogOpen(false)}>
          <Dialog.Title>Delete MemoSphere Account?</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              This permanently removes your account, memories, alarms, projects, timeline logs, and active sessions. Enter your password and type DELETE to confirm.
            </Text>
            <TextInput
              label="Current Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              mode="outlined"
              disabled={deleting}
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
            <TextInput
              label='Type "DELETE" to confirm'
              value={confirmWord}
              onChangeText={setConfirmWord}
              autoCapitalize="characters"
              mode="outlined"
              disabled={deleting}
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={deleting} onPress={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              buttonColor={p.danger}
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
  sectionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  fieldLabel: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  body: { fontSize: 13, lineHeight: 19 },
  caption: { fontSize: 12, lineHeight: 17 },
  metaLine: { fontSize: 12, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
  switchInfo: { flex: 1, gap: 4 },
  btn: { borderRadius: theme.radius.md, marginTop: 4 },
  dialogContent: { gap: theme.spacing.sm },
});
