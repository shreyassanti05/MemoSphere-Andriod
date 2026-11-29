import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { SuggestedActionRow } from './SuggestedActionRow';
import { DetectionGroup } from '../../api/schemas/detection.schema';
import { SuggestedAction } from '../../api/schemas/approval.schema';
import { intelligenceApi } from '../../api/endpoints/intelligence.api';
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
  const [ocrCleared, setOcrCleared] = useState(false);
  const sourceColors = theme.colors.channels as Record<string, string>;
  const badgeColor = sourceColors[group.source.toLowerCase()] || theme.colors.primary;
  const detectedLabel = group.detected_at
    ? new Date(group.detected_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  const handleClearOcr = async () => {
    try {
      await intelligenceApi.clearExtractedOcrText(group.id);
      setOcrCleared(true);
    } catch {}
  };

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

      {group.classification_reason ? (
        <View style={styles.whyBox}>
          <Text style={styles.whyText}>
            Why classified: {group.classification_reason}
          </Text>
          {group.has_extracted_text && !ocrCleared ? (
            <Button mode="text" compact onPress={handleClearOcr} style={styles.clearOcrBtn}>
              Delete extracted OCR text
            </Button>
          ) : ocrCleared ? (
            <Text style={styles.clearedText}>Extracted OCR text cleared.</Text>
          ) : null}
        </View>
      ) : null}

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
  whyBox: {
    backgroundColor: theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    gap: 2,
  },
  whyText: {
    fontSize: 11,
    color: theme.colors.primary,
    fontWeight: '600',
  },
  clearOcrBtn: {
    alignSelf: 'flex-start',
    marginTop: -2,
  },
  clearedText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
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
