import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { SuggestedActionRow } from './SuggestedActionRow';
import { DetectionGroup } from '../../api/schemas/detection.schema';
import { SuggestedAction } from '../../api/schemas/approval.schema';
import { intelligenceApi } from '../../api/endpoints/intelligence.api';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

interface DetectionGroupCardProps {
  group: DetectionGroup;
  busySuggestionId: string | null;
  onApprove: (action: SuggestedAction) => void;
  onEdit: (action: SuggestedAction) => void;
  onReject: (action: SuggestedAction) => void;
}

function fmtShortTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function DetectionGroupCard({
  group,
  busySuggestionId,
  onApprove,
  onEdit,
  onReject,
}: DetectionGroupCardProps) {
  const p = useAppPalette();
  const [ocrCleared, setOcrCleared] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const sourceColors = theme.colors.channels as Record<string, string>;
  const badgeColor = sourceColors[group.source.toLowerCase()] || p.accent;
  const detectedLabel = fmtShortTime(group.last_seen_at || group.detected_at);
  const occCount = group.occurrence_count ?? 1;
  const firstSeen = fmtShortTime(group.first_seen_at || group.detected_at);
  const lastSeen = fmtShortTime(group.last_seen_at || group.detected_at);

  const entities = (group.extracted_entities || {}) as Record<string, unknown>;
  const entityTags: string[] = [];
  if (typeof entities.date_signal === 'string' && entities.date_signal) entityTags.push(`Date: ${entities.date_signal}`);
  if (typeof entities.time_signal === 'string' && entities.time_signal) entityTags.push(`Time: ${entities.time_signal}`);
  if (typeof entities.amount === 'string' && entities.amount) entityTags.push(`Amount: ${entities.amount}`);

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
          <View style={[styles.sourcePill, { backgroundColor: `${badgeColor}1C` }]}>
            <Text style={[styles.sourceText, { color: badgeColor }]}>{group.source.toUpperCase()}</Text>
          </View>
          {occCount > 1 ? (
            <View style={[styles.sourcePill, { backgroundColor: p.accentSoft }]}>
              <Text style={[styles.sourceText, { color: p.accent }]}>Seen {occCount} times</Text>
            </View>
          ) : null}
          {group.is_test_data ? (
            <View style={[styles.sourcePill, { backgroundColor: p.warningSoft }]}>
              <Text style={[styles.sourceText, { color: p.warning }]}>Test data</Text>
            </View>
          ) : null}
        </View>
        {detectedLabel ? <Text style={[styles.timeText, { color: p.textMuted }]}>{detectedLabel}</Text> : null}
      </View>

      {occCount > 1 ? (
        <View style={[styles.dupBanner, { backgroundColor: p.metricBoxBg, borderColor: p.glassBorder }]}>
          <Text style={[styles.dupBannerText, { color: p.textSecondary }]}>
            Grouped {occCount} repeated observations (First: {firstSeen} • Last: {lastSeen}). No duplicate memory or alarm created.
          </Text>
          {group.occurrences && group.occurrences.length > 0 ? (
            <Button mode="text" compact textColor={p.accent} onPress={() => setShowHistory((v) => !v)} style={styles.historyToggle}>
              {showHistory ? 'Hide observation history' : `View observation history (${group.occurrences.length})`}
            </Button>
          ) : null}
          {showHistory && group.occurrences ? (
            <View style={styles.historyList}>
              {group.occurrences.map((occ) => (
                <Text key={occ.id} style={[styles.historyItem, { color: p.textSecondary }]}>
                  • {fmtShortTime(occ.detected_at)} ({occ.source}) — {occ.matched_reason}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {group.contact ? <Text style={[styles.contact, { color: p.textPrimary }]}>{group.contact}</Text> : null}
      <Text style={[styles.summary, { color: p.textSecondary }]}>{group.summary}</Text>

      {entityTags.length > 0 ? (
        <View style={styles.entityRow}>
          {entityTags.map((tag) => (
            <View key={tag} style={[styles.entityPill, { backgroundColor: p.metricBoxBg, borderColor: p.glassBorder }]}>
              <Text style={[styles.entityText, { color: p.textSecondary }]}>{tag}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {group.classification_reason ? (
        <View style={[styles.whyBox, { backgroundColor: p.accentSoft }]}>
          <Text style={[styles.whyText, { color: p.accent }]}>
            Why classified: {group.classification_reason}
          </Text>
          {group.has_extracted_text && !ocrCleared ? (
            <Button mode="text" compact textColor={p.accent} onPress={handleClearOcr} style={styles.clearOcrBtn}>
              Delete extracted OCR text
            </Button>
          ) : ocrCleared ? (
            <Text style={[styles.clearedText, { color: p.textMuted }]}>Extracted OCR text cleared.</Text>
          ) : null}
        </View>
      ) : null}

      <Text style={[styles.subLabel, { color: p.textMuted }]}>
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
  card: { gap: theme.spacing.sm },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  sourcePill: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: theme.radius.pill },
  sourceText: { fontSize: 10, fontWeight: '700' },
  dupBanner: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, gap: 2 },
  dupBannerText: { fontSize: 11, lineHeight: 16 },
  historyToggle: { alignSelf: 'flex-start', marginTop: -2 },
  historyList: { gap: 3, paddingTop: 2 },
  historyItem: { fontSize: 11 },
  timeText: { fontSize: 11, fontWeight: '600' },
  contact: { fontSize: 13, fontWeight: '700' },
  summary: { fontSize: 14, lineHeight: 20 },
  entityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  entityPill: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill },
  entityText: { fontSize: 11, fontWeight: '600' },
  whyBox: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, gap: 2 },
  whyText: { fontSize: 11, fontWeight: '600' },
  clearOcrBtn: { alignSelf: 'flex-start', marginTop: -2 },
  clearedText: { fontSize: 11 },
  subLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 4 },
  actionsList: { gap: theme.spacing.sm },
});
