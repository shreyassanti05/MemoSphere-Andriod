import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Snackbar, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenContainer } from '../../components/ScreenContainer';
import { GlassCard } from '../../components/ui/GlassCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { timelineApi, TimelineEvent } from '../../api/endpoints/timeline.api';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'detection', label: 'Detections' },
  { key: 'memory', label: 'Memories' },
  { key: 'reminder', label: 'Reminders' },
  { key: 'action', label: 'Actions' },
] as const;

function nodeMeta(
  cat: string,
  isDark: boolean
): {
  color: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
} {
  switch (cat) {
    case 'detection':
      return { color: isDark ? '#C084FC' : '#6D28D9', icon: 'radar' };
    case 'memory':
      return { color: isDark ? '#38BDF8' : '#2563EB', icon: 'brain' };
    case 'reminder':
      return { color: isDark ? '#F5B942' : '#B7791F', icon: 'alarm' };
    default:
      return { color: isDark ? '#34D399' : '#16866B', icon: 'check-decagram-outline' };
  }
}

export function TimelineScreen() {
  const p = useAppPalette();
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
      <Text style={[styles.subtitle, { color: p.textSecondary }]}>
        Transparent, append-only activity log in your local time. Deleted memories are strictly redacted.
      </Text>

      <ScrollView
        horizontal
        style={styles.filterScroll}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTERS.map((f) => {
          const active = category === f.key;
          return (
            <Pressable
              key={f.key}
              style={[
                styles.pill,
                {
                  backgroundColor: active
                    ? p.isDark
                      ? 'rgba(139, 92, 246, 0.35)'
                      : p.accent
                    : p.pillBg,
                  borderColor: active
                    ? p.isDark
                      ? '#C084FC'
                      : p.accent
                    : p.pillBorder,
                },
              ]}
              onPress={() => setCategory(f.key)}
            >
              <Text
                style={[
                  styles.pillText,
                  { color: active ? '#FFFFFF' : p.textPrimary },
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <GlassCard>
          <LoadingState message="Loading your context timeline..." />
        </GlassCard>
      ) : error ? (
        <GlassCard>
          <ErrorState message={error} onRetry={() => loadPage(0, false)} />
        </GlassCard>
      ) : events.length === 0 ? (
        <GlassCard>
          <EmptyState
            icon="timeline-clock-outline"
            title="No timeline events yet"
            subtitle="Detections, approvals, memories, and alarms will appear here transparently."
          />
        </GlassCard>
      ) : (
        <View style={styles.timelineWrap}>
          {events.map((evt, index) => {
            const meta = nodeMeta(evt.category, p.isDark);
            const localTime = new Date(evt.created_at).toLocaleString([], {
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });
            const isLast = index === events.length - 1;

            return (
              <View key={evt.id} style={styles.nodeRow}>
                <View style={styles.railCol}>
                  <View
                    style={[
                      styles.nodeCircle,
                      {
                        backgroundColor: p.isDark ? '#130F2D' : p.surfaceSolid,
                        borderColor: meta.color,
                      },
                    ]}
                  >
                    <MaterialCommunityIcons name={meta.icon} size={14} color={meta.color} />
                  </View>
                  {!isLast ? (
                    <View
                      style={[
                        styles.railLine,
                        {
                          backgroundColor: p.isDark
                            ? 'rgba(192, 132, 252, 0.25)'
                            : p.glassBorder,
                        },
                      ]}
                    />
                  ) : null}
                </View>

                <GlassCard
                  delay={Math.min(index * 45, 360)}
                  glowColor={evt.flagged_inaccurate ? 'none' : 'violet'}
                  style={[
                    styles.eventCard,
                    evt.flagged_inaccurate ? { borderColor: p.danger } : undefined,
                  ]}
                >
                  <View style={styles.topRow}>
                    <Text style={[styles.stagePill, { color: meta.color }]}>
                      {evt.stage.toUpperCase()} · {evt.source}
                    </Text>
                    <Text style={[styles.timeText, { color: p.textMuted }]}>{localTime}</Text>
                  </View>

                  <Text style={[styles.detail, { color: p.textPrimary }]}>{evt.detail}</Text>
                  <Text style={[styles.why, { color: p.textSecondary }]}>
                    Why: {evt.why_recorded}
                  </Text>

                  <View style={styles.footerRow}>
                    {evt.flagged_inaccurate ? (
                      <Text style={[styles.flaggedLabel, { color: p.danger }]}>
                        Flagged inaccurate
                      </Text>
                    ) : (
                      <View />
                    )}
                    <Button
                      mode="text"
                      compact
                      textColor={evt.flagged_inaccurate ? p.danger : p.textSecondary}
                      onPress={() => handleToggleFlag(evt)}
                    >
                      {evt.flagged_inaccurate ? 'Unflag' : 'Mark Inaccurate'}
                    </Button>
                  </View>
                </GlassCard>
              </View>
            );
          })}

          {hasMore ? (
            <Button
              mode="outlined"
              textColor={p.isDark ? '#E2E8F0' : p.accent}
              loading={loadingMore}
              disabled={loadingMore}
              onPress={() => loadPage(offset, true)}
              style={[
                styles.loadMoreBtn,
                { borderColor: p.isDark ? 'rgba(192, 132, 252, 0.4)' : p.glassBorder },
              ]}
            >
              Load More Events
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
  subtitle: { fontSize: 13, lineHeight: 19 },
  filterScroll: { flexGrow: 0, maxHeight: 40 },
  filterRow: { gap: 8, alignItems: 'center' },
  pill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  pillText: { fontSize: 12, fontWeight: '600' },
  timelineWrap: { gap: 4 },
  nodeRow: { flexDirection: 'row', gap: 10 },
  railCol: { width: 30, alignItems: 'center' },
  nodeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  railLine: { width: 2, flex: 1, marginVertical: 4 },
  eventCard: { flex: 1, marginBottom: 10, padding: 13, gap: 4 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  stagePill: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4, flex: 1 },
  timeText: { fontSize: 11 },
  detail: { fontSize: 14, fontWeight: '600', marginTop: 2, lineHeight: 19 },
  why: { fontSize: 12, lineHeight: 17 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  flaggedLabel: { fontSize: 11, fontWeight: '700' },
  loadMoreBtn: { borderRadius: 14, marginTop: 6 },
});
