import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, Snackbar, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { timelineApi, TimelineEvent } from '../../api/endpoints/timeline.api';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'detection', label: 'Detections' },
  { key: 'memory', label: 'Memories' },
  { key: 'reminder', label: 'Reminders' },
  { key: 'action', label: 'Actions' },
] as const;

export function TimelineScreen() {
  const [category, setCategory] = useState<string>('all');
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState('');

  const loadPage = async (nextOffset: number, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const page = await timelineApi.list({ category, limit: 20, offset: nextOffset });
      setEvents((prev) => (append ? [...prev, ...page.events] : page.events));
      setHasMore(page.has_more);
      setOffset(nextOffset + page.events.length);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load timeline.');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    loadPage(0, false);
  }, [category]);

  const handleToggleFlag = async (evt: TimelineEvent) => {
    try {
      const res = await timelineApi.toggleFlag(evt.id);
      setEvents((prev) =>
        prev.map((e) =>
          e.id === evt.id ? { ...e, flagged_inaccurate: res.flagged_inaccurate } : e
        )
      );
      setSnackbar(
        res.flagged_inaccurate
          ? 'Marked as inaccurate for review.'
          : 'Removed inaccurate flag.'
      );
    } catch {
      setSnackbar('Could not update timeline flag.');
    }
  };

  return (
    <ScreenContainer>
      <Text style={styles.subtitle}>
        Everything MemoSphere detected, saved, or acted on — in your local time. Deleted memories never retain sensitive content.
      </Text>

      <ScrollView
        horizontal
        style={styles.filterScroll}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            compact
            selected={category === f.key}
            onPress={() => setCategory(f.key)}
          >
            {f.label}
          </Chip>
        ))}
      </ScrollView>

      {loading ? (
        <SurfaceCard>
          <LoadingState message="Loading your context timeline..." />
        </SurfaceCard>
      ) : error ? (
        <SurfaceCard>
          <ErrorState message={error} onRetry={() => loadPage(0, false)} />
        </SurfaceCard>
      ) : events.length === 0 ? (
        <SurfaceCard>
          <EmptyState
            icon="timeline-clock-outline"
            title="No timeline events yet"
            subtitle="Detections, approvals, memories, and alarms will appear here transparently."
          />
        </SurfaceCard>
      ) : (
        <View style={styles.list}>
          {events.map((evt) => {
            const localTime = new Date(evt.created_at).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            return (
              <SurfaceCard
                key={evt.id}
                style={[styles.eventCard, evt.flagged_inaccurate ? styles.flaggedCard : undefined]}
              >
                <View style={styles.topRow}>
                  <View style={styles.badgeRow}>
                    <Text style={styles.stagePill}>{evt.stage.toUpperCase()}</Text>
                    <Text style={styles.sourceText}>{evt.source}</Text>
                  </View>
                  <Text style={styles.timeText}>{localTime}</Text>
                </View>

                <Text style={styles.detail}>{evt.detail}</Text>
                <Text style={styles.why}>Why recorded: {evt.why_recorded}</Text>

                <View style={styles.footerRow}>
                  {evt.flagged_inaccurate ? (
                    <Text style={styles.flaggedLabel}>Flagged as inaccurate</Text>
                  ) : (
                    <View />
                  )}
                  <Button
                    mode="text"
                    compact
                    onPress={() => handleToggleFlag(evt)}
                  >
                    {evt.flagged_inaccurate ? 'Unflag' : 'Mark Inaccurate'}
                  </Button>
                </View>
              </SurfaceCard>
            );
          })}

          {hasMore ? (
            <Button
              mode="outlined"
              loading={loadingMore}
              disabled={loadingMore}
              onPress={() => loadPage(offset, true)}
            >
              Load More
            </Button>
          ) : null}
        </View>
      )}

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2400}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    ...theme.typography.body,
  },
  filterScroll: {
    flexGrow: 0,
    maxHeight: 42,
  },
  filterRow: {
    gap: theme.spacing.sm,
    alignItems: 'center',
    paddingVertical: 2,
  },
  list: {
    gap: theme.spacing.sm,
  },
  eventCard: {
    gap: 4,
  },
  flaggedCard: {
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stagePill: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.primary,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  sourceText: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  timeText: {
    ...theme.typography.caption,
    fontSize: 11,
  },
  detail: {
    ...theme.typography.titleSmall,
    fontSize: 13,
    marginTop: 2,
  },
  why: {
    ...theme.typography.caption,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  flaggedLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.danger,
  },
});
