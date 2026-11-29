import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, IconButton, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SurfaceCard } from '../SurfaceCard';
import { DailyBriefing } from '../../api/endpoints/dashboard.api';
import { theme } from '../../theme';

interface DailyBriefingCardProps {
  briefing: DailyBriefing;
  onDismiss: () => void;
  onNavigateTab: (tab: 'Alarms' | 'Memory' | 'Approvals' | 'Assistant') => void;
}

export function DailyBriefingCard({
  briefing,
  onDismiss,
  onNavigateTab,
}: DailyBriefingCardProps) {
  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <MaterialCommunityIcons
            name="weather-sunset-up"
            size={20}
            color={theme.colors.primary}
          />
          <View>
            <Text style={styles.title}>Today's Briefing</Text>
            <Text style={styles.dateLabel}>{briefing.date_label}</Text>
          </View>
        </View>
        <IconButton
          icon="close"
          size={18}
          onPress={onDismiss}
          accessibilityLabel="Dismiss briefing"
        />
      </View>

      <Text style={styles.summary}>{briefing.summary}</Text>

      {briefing.held_count > 0 ? (
        <View style={styles.heldBanner}>
          <MaterialCommunityIcons name="moon-waning-crescent" size={14} color={theme.colors.primary} />
          <Text style={styles.heldText}>
            {briefing.held_count} item{briefing.held_count === 1 ? '' : 's'} held quietly for your briefing by Focus Controls
          </Text>
        </View>
      ) : null}

      {briefing.items.length > 0 ? (
        <View style={styles.itemsList}>
          {briefing.items.map((item, idx) => (
            <View key={`${item.kind}-${idx}`} style={styles.itemRow}>
              <View style={styles.itemText}>
                <Text style={styles.itemTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.itemReason}>{item.reason}</Text>
              </View>
              <Button
                mode="text"
                compact
                onPress={() => onNavigateTab(item.target_tab)}
              >
                Open
              </Button>
            </View>
          ))}
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surfaceSolid,
    borderColor: 'rgba(79, 70, 229, 0.22)',
    gap: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  title: {
    ...theme.typography.titleMedium,
  },
  dateLabel: {
    ...theme.typography.caption,
  },
  summary: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
  heldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: theme.radius.md,
  },
  heldText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  itemsList: {
    gap: theme.spacing.xs,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  itemText: {
    flex: 1,
  },
  itemTitle: {
    ...theme.typography.titleSmall,
    fontSize: 13,
  },
  itemReason: {
    ...theme.typography.caption,
    fontSize: 11,
  },
});
