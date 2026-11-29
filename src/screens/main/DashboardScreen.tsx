import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, IconButton, Text } from 'react-native-paper';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppStackParamList, MainTabParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { DailyBriefingCard } from '../../components/dashboard/DailyBriefingCard';
import { ObserverPanel } from '../../features/observer/components/ObserverPanel';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useAppModeStore } from '../../store/useAppModeStore';
import { useBackendHealth, ConnectionStatus } from '../../hooks/useBackendHealth';
import { DailyBriefing, dashboardApi, DashboardSummary } from '../../api/endpoints/dashboard.api';
import { MOCK_DASHBOARD_OVERVIEW } from '../../features/dashboard/dashboard.mock';
import { ENV } from '../../config/env';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Dashboard'>,
  NativeStackScreenProps<AppStackParamList>
>;

const STATUS_META: Record<
  ConnectionStatus,
  { label: string; color: string; bg: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }
> = {
  connected: {
    label: 'Connected',
    color: theme.colors.success,
    bg: theme.colors.successSoft,
    icon: 'check-circle-outline',
  },
  connecting: {
    label: 'Connecting',
    color: theme.colors.primary,
    bg: theme.colors.primarySoft,
    icon: 'sync',
  },
  unavailable: {
    label: 'Unavailable',
    color: theme.colors.danger,
    bg: theme.colors.dangerSoft,
    icon: 'cloud-off-outline',
  },
  preview: {
    label: 'Preview mode',
    color: theme.colors.warning,
    bg: theme.colors.warningSoft,
    icon: 'flask-outline',
  },
};

export function DashboardScreen({ navigation }: Props) {
  const { user, isPreviewSession } = useAuth();
  const previewMode = useAppModeStore((s) => s.previewMode);
  const setPreviewMode = useAppModeStore((s) => s.setPreviewMode);
  const [briefingDismissed, setBriefingDismissed] = useState(false);

  const userTimezone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

  const { status, error, retry } = useBackendHealth();
  const meta = STATUS_META[status];

  const summaryQuery = useQuery<DashboardSummary, ApiError>({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardApi.getSummary,
    enabled: !previewMode && status === 'connected',
  });

  const briefingQuery = useQuery<DailyBriefing, ApiError>({
    queryKey: ['daily-briefing', userTimezone],
    queryFn: () => dashboardApi.getBriefing(userTimezone),
    enabled: !previewMode && status === 'connected' && !briefingDismissed,
  });

  const pendingCount = previewMode
    ? MOCK_DASHBOARD_OVERVIEW.pendingSuggestions
    : summaryQuery.data?.pending_suggestions ?? 0;
  const alarmsCount = previewMode
    ? MOCK_DASHBOARD_OVERVIEW.upcomingAlarms
    : summaryQuery.data?.upcoming_alarms ?? 0;
  const memoriesCount = previewMode
    ? MOCK_DASHBOARD_OVERVIEW.recentMemoriesCount
    : summaryQuery.data?.recent_memories_count ?? 0;

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>
            {user?.full_name ? `Hi, ${user.full_name.split(' ')[0]}` : 'Welcome back'}
          </Text>
          <Text style={styles.subGreeting} numberOfLines={1}>
            {user?.email || 'MemoSphere'}
            {isPreviewSession ? ' (Preview)' : ''}
          </Text>
        </View>
        <IconButton
          icon="cog-outline"
          mode="contained-tonal"
          onPress={() => navigation.navigate('Settings')}
          accessibilityLabel="Account and Settings"
        />
      </View>

      {!previewMode && !briefingDismissed && briefingQuery.data ? (
        <DailyBriefingCard
          briefing={briefingQuery.data}
          onDismiss={() => setBriefingDismissed(true)}
          onNavigateTab={(tab) => navigation.navigate(tab)}
        />
      ) : null}

      {/* Sprint 4 Quick Actions: Remember This, Projects, Weekly Review */}
      <View style={styles.quickRow}>
        <Button
          mode="contained-tonal"
          compact
          icon="bookmark-plus-outline"
          style={styles.quickBtn}
          onPress={() => navigation.navigate('Settings', { screen: 'Remember' })}
        >
          Remember
        </Button>
        <Button
          mode="contained-tonal"
          compact
          icon="folder-multiple-outline"
          style={styles.quickBtn}
          onPress={() => navigation.navigate('Settings', { screen: 'Projects' })}
        >
          Projects
        </Button>
        <Button
          mode="contained-tonal"
          compact
          icon="calendar-check-outline"
          style={styles.quickBtn}
          onPress={() => navigation.navigate('Settings', { screen: 'WeeklyReview' })}
        >
          Review
        </Button>
      </View>

      <SurfaceCard style={styles.statusCard}>
        <View style={styles.rowBetween}>
          <View style={styles.statusLeft}>
            <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
              <MaterialCommunityIcons name={meta.icon} size={15} color={meta.color} />
              <Text style={[styles.statusText, { color: meta.color }]}>
                {meta.label}
              </Text>
            </View>
            <Text style={styles.endpointHint} numberOfLines={1}>
              {previewMode ? 'Mock preview active' : ENV.API_URL}
            </Text>
          </View>

          <View style={styles.statusActions}>
            {!previewMode ? (
              <IconButton
                icon="refresh"
                size={18}
                onPress={() => {
                  retry();
                  summaryQuery.refetch();
                  setBriefingDismissed(false);
                  briefingQuery.refetch();
                }}
                accessibilityLabel="Refresh status and briefing"
              />
            ) : null}
            <Chip
              compact
              selected={previewMode}
              onPress={() => setPreviewMode(!previewMode)}
              textStyle={styles.chipText}
            >
              {previewMode ? 'Exit Preview' : 'Preview'}
            </Chip>
          </View>
        </View>

        {status === 'connecting' ? (
          <LoadingState message="Checking backend connection..." />
        ) : null}
      </SurfaceCard>

      {status === 'unavailable' ? (
        <OfflineBanner
          message={error?.message}
          onRetry={retry}
          onEnablePreview={() => setPreviewMode(true)}
        />
      ) : null}

      <SurfaceCard style={styles.assistantBanner}>
        <View style={styles.rowBetween}>
          <View style={styles.assistantInfo}>
            <Text style={styles.bannerTitle}>MemoSphere Assistant</Text>
            <Text style={styles.bannerSubtitle}>
              Ask about memories, pending follow-ups, projects, or schedules.
            </Text>
          </View>
          <MaterialCommunityIcons
            name="robot-outline"
            size={32}
            color={theme.colors.primary}
          />
        </View>
        <Button
          mode="contained"
          style={styles.bannerButton}
          onPress={() => navigation.navigate('Assistant')}
        >
          Open Assistant
        </Button>
      </SurfaceCard>

      <ObserverPanel onOpenApprovals={() => navigation.navigate('Approvals')} />

      <View style={styles.rowBetween}>
        <Text style={styles.sectionLabel}>Overview</Text>
        {previewMode ? (
          <Text style={styles.previewBadge}>Preview data</Text>
        ) : (
          <Text style={styles.statusCaption}>{meta.label}</Text>
        )}
      </View>

      <View style={styles.grid}>
        <SurfaceCard style={styles.statCard}>
          <MaterialCommunityIcons
            name="shield-check-outline"
            size={22}
            color={theme.colors.warning}
          />
          <Text style={styles.statNumber}>{pendingCount}</Text>
          <Text style={styles.statLabel}>Pending suggestions</Text>
          <Button
            mode="text"
            compact
            onPress={() => navigation.navigate('Approvals')}
          >
            View
          </Button>
        </SurfaceCard>

        <SurfaceCard style={styles.statCard}>
          <MaterialCommunityIcons
            name="alarm"
            size={22}
            color={theme.colors.danger}
          />
          <Text style={styles.statNumber}>{alarmsCount}</Text>
          <Text style={styles.statLabel}>Upcoming alarms</Text>
          <Button
            mode="text"
            compact
            onPress={() => navigation.navigate('Alarms')}
          >
            View
          </Button>
        </SurfaceCard>
      </View>

      <SurfaceCard>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.cardTitle}>Recent memories</Text>
            <Text style={styles.cardEmptyText}>
              {memoriesCount === 0
                ? 'No items yet.'
                : `${memoriesCount} saved memor${memoriesCount === 1 ? 'y' : 'ies'}`}
            </Text>
          </View>
          <Button
            mode="outlined"
            compact
            onPress={() => navigation.navigate('Memory')}
          >
            Open Memory
          </Button>
        </View>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
    paddingRight: theme.spacing.sm,
  },
  greeting: {
    ...theme.typography.titleLarge,
  },
  subGreeting: {
    ...theme.typography.body,
  },
  quickRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  quickBtn: {
    flex: 1,
    borderRadius: theme.radius.md,
  },
  statusCard: {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
  },
  statusLeft: {
    flex: 1,
    gap: 4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  endpointHint: {
    ...theme.typography.caption,
    fontSize: 11,
  },
  statusActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipText: {
    fontSize: 11,
  },
  assistantBanner: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: 'rgba(79, 70, 229, 0.18)',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  assistantInfo: {
    flex: 1,
  },
  bannerTitle: {
    ...theme.typography.titleMedium,
    color: theme.colors.primary,
  },
  bannerSubtitle: {
    ...theme.typography.body,
    marginTop: theme.spacing.xs,
  },
  bannerButton: {
    marginTop: theme.spacing.md,
    borderRadius: theme.radius.md,
  },
  sectionLabel: {
    ...theme.typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  previewBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.warning,
    backgroundColor: theme.colors.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  statusCaption: {
    ...theme.typography.caption,
  },
  grid: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: 'flex-start',
    gap: theme.spacing.xs,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: theme.colors.textPrimary,
    marginTop: theme.spacing.xs,
  },
  statLabel: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  cardTitle: {
    ...theme.typography.titleSmall,
  },
  cardEmptyText: {
    ...theme.typography.body,
    marginTop: theme.spacing.xs,
  },
});
