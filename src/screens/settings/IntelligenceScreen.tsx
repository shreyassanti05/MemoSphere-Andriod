import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Snackbar, Switch, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenContainer } from '../../components/ScreenContainer';
import { GlassCard } from '../../components/ui/GlassCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { authApi } from '../../api/endpoints/auth.api';
import {
  intelligenceApi,
  IntelligenceStatusResponse,
} from '../../api/endpoints/intelligence.api';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';

export function IntelligenceScreen() {
  const p = useAppPalette();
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
        <GlassCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
            Local Intelligence Engine
          </Text>
          <Text style={[styles.caption, { color: p.textSecondary }]}>
            Sign in to inspect live OCR, MiniLM Semantic Search, and Priority Learner status.
          </Text>
        </GlassCard>
      </ScreenContainer>
    );
  }

  if (loading) {
    return (
      <ScreenContainer>
        <GlassCard>
          <LoadingState message="Checking backend-local engines..." />
        </GlassCard>
      </ScreenContainer>
    );
  }

  if (error || !status) {
    return (
      <ScreenContainer>
        <GlassCard>
          <ErrorState message={error || 'Unable to load status.'} onRetry={loadStatus} />
        </GlassCard>
      </ScreenContainer>
    );
  }

  const { ocr, memory_search, priority_learner } = status;
  const labeled = priority_learner.approved_count + priority_learner.rejected_count;
  const pct = Math.min(
    100,
    Math.round((labeled / Math.max(1, priority_learner.min_required_decisions)) * 100)
  );

  return (
    <ScreenContainer>
      <GlassCard delay={30} glowColor="violet" style={styles.card}>
        <View style={styles.agentHeader}>
          <View
            style={[
              styles.agentIcon,
              {
                backgroundColor: p.accentSoft,
                borderColor: p.isDark ? 'rgba(192, 132, 252, 0.45)' : p.glassBorder,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="cpu-64-bit"
              size={22}
              color={p.isDark ? '#C084FC' : p.accent}
            />
            <View
              style={[
                styles.onlineDot,
                {
                  backgroundColor: p.success,
                  borderColor: p.isDark ? '#130F2D' : '#FFFFFF',
                },
              ]}
            />
          </View>
          <View style={styles.flex1}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
              MemoSphere Intelligence Engine
            </Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Hybrid CPU + Gemini Orchestration
            </Text>
          </View>
        </View>

        <View style={styles.metricsRow}>
          {[
            ['OCR', ocr.available ? (ocr.user_enabled ? 'RapidOCR' : 'Off') : 'Vision'],
            ['Search', memory_search.semantic_available ? 'MiniLM' : 'Keyword'],
            ['Priority', priority_learner.active_mode.toUpperCase()],
          ].map(([label, value]) => (
            <View
              key={label}
              style={[
                styles.metricBox,
                {
                  backgroundColor: p.metricBoxBg,
                  borderColor: p.glassBorder,
                },
              ]}
            >
              <Text style={[styles.metricLabel, { color: p.textMuted }]}>{label}</Text>
              <Text style={[styles.metricValue, { color: p.textPrimary }]}>{value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.progressHeader}>
          <Text style={[styles.caption, { color: p.textSecondary }]}>ML Training Readiness</Text>
          <Text style={[styles.progressPct, { color: p.accent }]}>{pct}%</Text>
        </View>
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: p.isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0' },
          ]}
        >
          <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: p.accent }]} />
        </View>
      </GlassCard>

      <GlassCard delay={100} glowColor="cyan" style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
            Backend-Local Screenshot OCR
          </Text>
          <Chip compact selected={ocr.available && ocr.user_enabled}>
            {ocr.available ? (ocr.user_enabled ? 'Active' : 'Disabled') : 'Fallback'}
          </Chip>
        </View>
        <Text style={[styles.caption, { color: p.textSecondary }]}>{ocr.note}</Text>
        <Text style={[styles.metaLine, { color: p.textMuted }]}>
          Raw screenshots stored: No (in-memory only) · Cap: {ocr.max_chars} chars
        </Text>
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <View style={styles.switchRow}>
          <View style={styles.switchInfo}>
            <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>Enable Screenshot OCR</Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Pre-filters non-actionable screens locally before calling Gemini.
            </Text>
          </View>
          <Switch value={ocr.user_enabled} disabled={busy} onValueChange={handleToggleOcr} />
        </View>
      </GlassCard>

      <GlassCard delay={170} glowColor="emerald" style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Memory Search Engine</Text>
          <Chip compact selected={memory_search.semantic_available}>
            {memory_search.semantic_available ? 'MiniLM' : 'Keyword'}
          </Chip>
        </View>
        <Text style={[styles.fieldLabel, { color: p.textPrimary }]}>{memory_search.label}</Text>
        <Text style={[styles.caption, { color: p.textSecondary }]}>{memory_search.note}</Text>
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
      </GlassCard>

      <GlassCard delay={240} glowColor="violet" style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Priority Learner</Text>
          <Chip compact selected>
            Mode: {priority_learner.active_mode.toUpperCase()}
          </Chip>
        </View>
        <Text style={[styles.caption, { color: p.textSecondary }]}>{priority_learner.summary}</Text>
        <Text style={[styles.metaLine, { color: p.textMuted }]}>
          Feedback: {priority_learner.approved_count} approved · {priority_learner.edited_count} edited ·{' '}
          {priority_learner.rejected_count} rejected
        </Text>
        {priority_learner.rules_accuracy !== null && priority_learner.ml_accuracy !== null ? (
          <Text style={[styles.metaLine, { color: p.textPrimary }]}>
            Held-out accuracy — Rules: {Math.round(priority_learner.rules_accuracy * 100)}% · ML:{' '}
            {Math.round(priority_learner.ml_accuracy * 100)}%
          </Text>
        ) : null}

        <View style={styles.btnRow}>
          <Button mode="contained-tonal" compact disabled={busy} onPress={handleEvaluate}>
            Evaluate & Train
          </Button>
          {priority_learner.active_mode === 'ml' ? (
            <Button mode="outlined" compact disabled={busy} onPress={() => handleSwitchMode('rules')}>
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
      </GlassCard>

      <Button
        mode="text"
        icon="refresh"
        textColor={p.isDark ? '#38BDF8' : p.accent}
        onPress={loadStatus}
        disabled={busy}
      >
        Refresh Live Telemetry
      </Button>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={3000}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  agentHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  agentIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
  },
  flex1: { flex: 1 },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metricBox: { flex: 1, borderWidth: 1, borderRadius: 12, padding: 10, gap: 2 },
  metricLabel: { fontSize: 11, fontWeight: '500' },
  metricValue: { fontSize: 14, fontWeight: '700' },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  progressPct: { fontSize: 12, fontWeight: '700' },
  progressTrack: { height: 7, borderRadius: 999, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700', flex: 1, lineHeight: 21 },
  fieldLabel: { fontSize: 14, fontWeight: '600', lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 17 },
  metaLine: { fontSize: 12, lineHeight: 17 },
  divider: { marginVertical: 2 },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  switchInfo: { flex: 1, gap: 2 },
  actionBtn: { alignSelf: 'flex-start', borderRadius: 12 },
  btnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
