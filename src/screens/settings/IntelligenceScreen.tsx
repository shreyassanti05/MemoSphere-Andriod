import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Snackbar, Switch, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { authApi } from '../../api/endpoints/auth.api';
import {
  intelligenceApi,
  IntelligenceStatusResponse,
} from '../../api/endpoints/intelligence.api';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

export function IntelligenceScreen() {
  const { isPreviewSession } = useAuth();
  const [status, setStatus] = useState<IntelligenceStatusResponse | null>(null);
  const [loading, setLoading] = useState(!isPreviewSession);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [snackbar, setSnackbar] = useState('');

  const loadStatus = async () => {
    if (isPreviewSession) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await intelligenceApi.getStatus();
      setStatus(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load intelligence status.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [isPreviewSession]);

  const handleToggleOcr = async (enabled: boolean) => {
    if (!status || isPreviewSession) return;
    setBusy(true);
    try {
      await authApi.updateSettings({ ocr_enabled: enabled });
      await loadStatus();
      setSnackbar(enabled ? 'Backend-local OCR enabled.' : 'Backend-local OCR disabled.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update OCR setting.');
    } finally {
      setBusy(false);
    }
  };

  const handleReindex = async () => {
    if (isPreviewSession) return;
    setBusy(true);
    try {
      const res = await intelligenceApi.reindexEmbeddings();
      setSnackbar(res.message);
      await loadStatus();
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not reindex embeddings.');
    } finally {
      setBusy(false);
    }
  };

  const handleEvaluate = async () => {
    if (isPreviewSession) return;
    setBusy(true);
    try {
      const evalRes = await intelligenceApi.evaluatePriority();
      setStatus((prev) => (prev ? { ...prev, priority_learner: evalRes } : prev));
      setSnackbar(evalRes.summary);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not evaluate priority model.');
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchMode = async (mode: 'rules' | 'ml') => {
    if (isPreviewSession) return;
    setBusy(true);
    try {
      const res = await intelligenceApi.setPriorityMode(mode);
      setStatus((prev) => (prev ? { ...prev, priority_learner: res.evaluation } : prev));
      setSnackbar(res.message);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not switch priority mode.');
    } finally {
      setBusy(false);
    }
  };

  if (isPreviewSession) {
    return (
      <ScreenContainer>
        <SurfaceCard style={styles.card}>
          <Text style={styles.sectionTitle}>Local Intelligence Status</Text>
          <Text style={styles.caption}>
            Sign in to your FastAPI backend to inspect live OCR, Semantic Search, and Priority Learner status.
          </Text>
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Checking backend-local engines..." />
      </ScreenContainer>
    );
  }

  if (error || !status) {
    return (
      <ScreenContainer>
        <SurfaceCard>
          <ErrorState message={error || 'Unable to load status.'} onRetry={loadStatus} />
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  const { ocr, memory_search, priority_learner } = status;

  return (
    <ScreenContainer>
      {/* 1. Backend-Local OCR */}
      <SurfaceCard style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Backend-Local Screenshot OCR</Text>
          <Chip compact selected={ocr.available && ocr.user_enabled}>
            {ocr.available ? (ocr.user_enabled ? 'Active' : 'Disabled') : 'Fallback'}
          </Chip>
        </View>
        <Text style={styles.caption}>{ocr.note}</Text>
        <Text style={styles.metaLine}>Path: {ocr.data_path}</Text>
        <Text style={styles.metaLine}>
          Raw screenshots stored: No (in-memory only) • Max text cap: {ocr.max_chars} chars
        </Text>
        <Divider style={styles.divider} />
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={styles.fieldLabel}>Enable Screenshot OCR</Text>
            <Text style={styles.caption}>
              Pre-filters non-actionable screens locally before calling Gemini.
            </Text>
          </View>
          <Switch
            value={ocr.user_enabled}
            disabled={busy}
            onValueChange={handleToggleOcr}
          />
        </View>
      </SurfaceCard>

      {/* 2. Semantic Search */}
      <SurfaceCard style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Memory Search Engine</Text>
          <Chip compact selected={memory_search.semantic_available}>
            {memory_search.semantic_available ? 'MiniLM' : 'Keyword'}
          </Chip>
        </View>
        <Text style={styles.fieldLabel}>{memory_search.label}</Text>
        <Text style={styles.caption}>{memory_search.note}</Text>
        <Button
          mode="contained-tonal"
          compact
          icon="database-refresh-outline"
          disabled={busy || !memory_search.semantic_available}
          onPress={handleReindex}
          style={styles.actionBtn}
        >
          Reindex Stored Memories
        </Button>
      </SurfaceCard>

      {/* 3. Priority Learner */}
      <SurfaceCard style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.sectionTitle}>Priority Learner</Text>
          <Chip compact selected>
            Mode: {priority_learner.active_mode.toUpperCase()}
          </Chip>
        </View>
        <Text style={styles.caption}>{priority_learner.summary}</Text>
        <Text style={styles.metaLine}>
          Feedback: {priority_learner.approved_count} approved • {priority_learner.edited_count} edited •{' '}
          {priority_learner.rejected_count} rejected
        </Text>
        {priority_learner.rules_accuracy !== null && priority_learner.ml_accuracy !== null ? (
          <Text style={styles.metaLine}>
            Held-out accuracy — Rules: {Math.round(priority_learner.rules_accuracy * 100)}% • ML:{' '}
            {Math.round(priority_learner.ml_accuracy * 100)}%
          </Text>
        ) : null}

        <View style={styles.btnRow}>
          <Button
            mode="contained-tonal"
            compact
            disabled={busy}
            onPress={handleEvaluate}
          >
            Evaluate Model
          </Button>
          {priority_learner.active_mode === 'ml' ? (
            <Button
              mode="outlined"
              compact
              disabled={busy}
              onPress={() => handleSwitchMode('rules')}
            >
              Revert to Rules
            </Button>
          ) : (
            <Button
              mode="outlined"
              compact
              disabled={busy || !priority_learner.ready_to_evaluate || !priority_learner.sklearn_available}
              onPress={() => handleSwitchMode('ml')}
            >
              Switch to ML
            </Button>
          )}
        </View>
      </SurfaceCard>

      <Button mode="text" icon="refresh" onPress={loadStatus} disabled={busy}>
        Refresh Status
      </Button>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={3000}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.xs,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.titleMedium,
    flex: 1,
  },
  fieldLabel: {
    ...theme.typography.titleSmall,
  },
  caption: {
    ...theme.typography.caption,
  },
  metaLine: {
    fontSize: 12,
    color: theme.colors.textSecondary,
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
  actionBtn: {
    alignSelf: 'flex-start',
    marginTop: 4,
    borderRadius: theme.radius.md,
  },
  btnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: 4,
  },
});
