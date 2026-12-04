import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, Snackbar, Text } from 'react-native-paper';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { projectsApi, WeeklyReviewResponse } from '../../api/endpoints/projects.api';
import { memoryApi } from '../../api/endpoints/memory.api';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

export function WeeklyReviewScreen() {
  const p = useAppPalette();
  const queryClient = useQueryClient();
  const { isPreviewSession } = useAuth();
  const [review, setReview] = useState<WeeklyReviewResponse | null>(null);
  const [loading, setLoading] = useState(!isPreviewSession);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState('');

  const loadReview = async () => {
    if (isPreviewSession) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await projectsApi.getWeeklyReview();
      setReview(data);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load weekly review.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReview();
  }, [isPreviewSession]);

  const handleMarkDone = async (id: string) => {
    try {
      await memoryApi.updateMemory(id, { follow_up_status: 'completed' });
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      await loadReview();
      setSnackbar('Marked as completed.');
    } catch {
      setSnackbar('Could not update item.');
    }
  };

  const handleRemoveMemory = async (id: string) => {
    try {
      await memoryApi.forgetMemory(id);
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      await loadReview();
      setSnackbar('Removed from memory (content redacted in audit log).');
    } catch {
      setSnackbar('Could not remove memory.');
    }
  };

  if (isPreviewSession) {
    return (
      <ScreenContainer>
        <SurfaceCard style={styles.card}>
          <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Weekly Review</Text>
          <Text style={[styles.caption, { color: p.textSecondary }]}>
            Sign in to view your weekly summary and priorities.
          </Text>
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingState message="Preparing your Weekly Review..." />
      </ScreenContainer>
    );
  }

  if (error || !review) {
    return (
      <ScreenContainer>
        <SurfaceCard>
          <ErrorState message={error || 'Unable to load review.'} onRetry={loadReview} />
        </SurfaceCard>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Week of {review.week_range}
        </Text>
        <View style={styles.statsRow}>
          {[
            ['Completed', review.counts.completed],
            ['Pending', review.counts.pending],
            ['Saved', review.counts.saved_this_week],
            ['Next wk', review.counts.alarms_next_week],
          ].map(([label, val]) => (
            <View key={String(label)} style={[styles.statPill, { backgroundColor: p.accentSoft }]}>
              <Text style={[styles.statNum, { color: p.accent }]}>{val}</Text>
              <Text style={[styles.caption, { color: p.textSecondary }]}>{label}</Text>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Suggested Priorities for Next Week
        </Text>
        {review.suggested_priorities.length === 0 ? (
          <Text style={[styles.caption, { color: p.textSecondary }]}>
            Your slate is clear for next week.
          </Text>
        ) : (
          review.suggested_priorities.map((item) => (
            <View
              key={item.id}
              style={[
                styles.itemBox,
                { backgroundColor: p.inputBg, borderColor: p.glassBorder },
              ]}
            >
              <Text style={[styles.itemTitle, { color: p.textPrimary }]}>{item.title}</Text>
              <Text style={[styles.caption, { color: p.textSecondary }]}>{item.reason}</Text>
            </View>
          ))
        )}
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Still Pending ({review.pending_items.length})
        </Text>
        {review.pending_items.length === 0 ? (
          <Text style={[styles.caption, { color: p.textSecondary }]}>No open follow-ups.</Text>
        ) : (
          review.pending_items.map((m) => (
            <View
              key={m.id}
              style={[
                styles.itemBox,
                { backgroundColor: p.inputBg, borderColor: p.glassBorder },
              ]}
            >
              <Text style={[styles.itemTitle, { color: p.textPrimary }]}>{m.title}</Text>
              <Text style={[styles.caption, { color: p.textSecondary }]}>{m.summary}</Text>
              <View style={styles.rowActions}>
                <Button mode="text" compact textColor={p.accent} onPress={() => handleMarkDone(m.id)}>
                  Mark Done
                </Button>
                <Button
                  mode="text"
                  compact
                  textColor={p.danger}
                  onPress={() => handleRemoveMemory(m.id)}
                >
                  Remove
                </Button>
              </View>
            </View>
          ))
        )}
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Completed This Week ({review.completed_items.length})
        </Text>
        {review.completed_items.length === 0 ? (
          <Text style={[styles.caption, { color: p.textSecondary }]}>
            No completed follow-ups logged this week yet.
          </Text>
        ) : (
          review.completed_items.map((m) => (
            <View
              key={m.id}
              style={[
                styles.itemBox,
                { backgroundColor: p.inputBg, borderColor: p.glassBorder },
              ]}
            >
              <Text style={[styles.itemTitle, { color: p.textPrimary }]}>{m.title}</Text>
              <Text style={[styles.caption, { color: p.textSecondary }]}>{m.summary}</Text>
            </View>
          ))
        )}
        <Divider style={{ backgroundColor: p.divider }} />
        <Button mode="text" icon="refresh" textColor={p.accent} onPress={loadReview}>
          Refresh Weekly Review
        </Button>
      </SurfaceCard>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2600}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.sm },
  sectionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  caption: { fontSize: 12, lineHeight: 17 },
  statsRow: { flexDirection: 'row', gap: theme.spacing.xs },
  statPill: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: theme.radius.md },
  statNum: { fontSize: 20, fontWeight: '700' },
  itemBox: { padding: 12, borderRadius: theme.radius.md, borderWidth: 1, gap: 4 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4 },
});
