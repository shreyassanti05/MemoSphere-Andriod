import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, IconButton, Text } from 'react-native-paper';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { MainTabParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuthStore } from '../../store/useAuthStore';
import { theme } from '../../theme';

type Props = BottomTabScreenProps<MainTabParamList, 'Dashboard'>;

export function DashboardScreen({ navigation }: Props) {
  const userEmail = useAuthStore((s) => s.userEmail);
  const mockLogout = useAuthStore((s) => s.mockLogout);

  return (
    <ScreenContainer>
      {/* Header & Greeting */}
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.greeting}>Welcome back</Text>
          <Text style={styles.subGreeting} numberOfLines={1}>
            {userEmail || 'MemoSphere Preview'}
          </Text>
        </View>
        <IconButton
          icon="logout"
          mode="contained-tonal"
          onPress={mockLogout}
          accessibilityLabel="Sign out"
        />
      </View>

      {/* Assistant Entry Point */}
      <SurfaceCard style={styles.assistantBanner}>
        <View style={styles.rowBetween}>
          <View style={styles.assistantInfo}>
            <Text style={styles.bannerTitle}>MemoSphere Assistant</Text>
            <Text style={styles.bannerSubtitle}>
              Ask about memories, pending follow-ups, or schedules.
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

      {/* Summary Cards (Explicit Placeholder Values for Day 1) */}
      <Text style={styles.sectionLabel}>Overview (Placeholder — Not Connected Yet)</Text>
      <View style={styles.grid}>
        <SurfaceCard style={styles.statCard}>
          <MaterialCommunityIcons
            name="shield-check-outline"
            size={22}
            color={theme.colors.warning}
          />
          <Text style={styles.statNumber}>0</Text>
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
          <Text style={styles.statNumber}>0</Text>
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
            <Text style={styles.cardEmptyText}>No items yet.</Text>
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
  assistantBanner: {
    backgroundColor: theme.colors.primarySoft,
    borderColor: 'rgba(79, 70, 229, 0.18)',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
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
    marginTop: theme.spacing.xs,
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
