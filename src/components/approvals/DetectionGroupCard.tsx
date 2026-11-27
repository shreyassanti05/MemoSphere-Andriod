import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { SuggestedActionRow } from './SuggestedActionRow';
import { DetectionGroup } from '../../api/schemas/detection.schema';
import { SuggestedAction } from '../../api/schemas/approval.schema';
import { theme } from '../../theme';

interface DetectionGroupCardProps {
  group: DetectionGroup;
  busySuggestionId: string | null;
  onApprove: (action: SuggestedAction) => void;
  onEdit: (action: SuggestedAction) => void;
  onReject: (action: SuggestedAction) => void;
}

export function DetectionGroupCard({
  group,
  busySuggestionId,
  onApprove,
  onEdit,
  onReject,
}: DetectionGroupCardProps) {
  const sourceColors = theme.colors.channels as Record<string, string>;
  const badgeColor = sourceColors[group.source.toLowerCase()] || theme.colors.primary;
  const detectedLabel = group.detected_at
    ? new Date(group.detected_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badges}>
          <View style={[styles.sourcePill, { backgroundColor: `${badgeColor}18` }]}>
            <Text style={[styles.sourceText, { color: badgeColor }]}>
              {group.source.toUpperCase()}
            </Text>
          </View>
          {group.is_test_data ? (
            <View style={styles.testPill}>
              <Text style={styles.testText}>Test data</Text>
            </View>
          ) : null}
        </View>
        {detectedLabel ? <Text style={styles.timeText}>{detectedLabel}</Text> : null}
      </View>

      {group.contact ? <Text style={styles.contact}>{group.contact}</Text> : null}
      <Text style={styles.summary}>{group.summary}</Text>

      <Text style={styles.subLabel}>
        Suggested Actions ({group.suggested_actions.length})
      </Text>

      <View style={styles.actionsList}>
        {group.suggested_actions.map((action) => (
          <SuggestedActionRow
            key={action.id}
            action={action}
            busy={busySuggestionId === action.id}
            onApprove={onApprove}
            onEdit={onEdit}
            onReject={onReject}
          />
        ))}
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badges: {
    flexDirection: 'row',
    gap: 6,
  },
  sourcePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
  },
  sourceText: {
    fontSize: 10,
    fontWeight: '700',
  },
  testPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.warningSoft,
  },
  testText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.warning,
  },
  timeText: {
    ...theme.typography.caption,
  },
  contact: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  summary: {
    ...theme.typography.body,
  },
  subLabel: {
    ...theme.typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  actionsList: {
    gap: theme.spacing.sm,
  },
});
