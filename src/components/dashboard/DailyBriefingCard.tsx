import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, IconButton, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SurfaceCard } from '../SurfaceCard';
import { DailyBriefing } from '../../api/endpoints/dashboard.api';
import { useAppPalette } from '../../theme/useAppPalette';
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
  const p = useAppPalette();

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View style={[styles.iconBadge, { backgroundColor: p.accentSoft }]}>
            <MaterialCommunityIcons
              name="weather-sunset-up"
              size={18}
              color={p.isDark ? '#35D6E8' : '#0284C7'}
            />
          </View>
          <View>
            <Text style={[styles.title, { color: p.textPrimary }]}>Today&apos;s Briefing</Text>
            <Text style={[styles.date, { color: p.textMuted }]}>{briefing.date_label}</Text>
          </View>
        </View>
        <IconButton
          icon="close"
          size={18}
          iconColor={p.textMuted}
          onPress={onDismiss}
          accessibilityLabel="Dismiss briefing"
        />
      </View>

      <Text style={[styles.summary, { color: p.textPrimary }]}>{briefing.summary}</Text>

      {briefing.held_count > 0 ? (
        <View style={[styles.heldBanner, { backgroundColor: p.accentSoft }]}>
          <MaterialCommunityIcons name="shield-moon-outline" size={15} color={p.accent} />
          <Text style={[styles.heldText, { color: p.accent }]}>
            {briefing.held_count} item{briefing.held_count === 1 ? '' : 's'} held quietly by Focus Controls
          </Text>
        </View>
      ) : null}

      {briefing.items.length > 0 ? (
        <View style={styles.itemsList}>
          {briefing.items.map((item, idx) => (
            <View
              key={`${item.kind}-${idx}`}
              style={[
                styles.itemRow,
                { backgroundColor: p.metricBoxBg, borderColor: p.glassBorder },
              ]}
            >
              <View style={styles.itemInfo}>
                <Text style={[styles.itemTitle, { color: p.textPrimary }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.itemReason, { color: p.textSecondary }]} numberOfLines={1}>
                  {item.reason}
                </Text>
              </View>
              <Button
                mode="text"
                compact
                textColor={p.accent}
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
  card: { gap: theme.spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  titleWrap: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  iconBadge: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '700' },
  date: { fontSize: 12, fontWeight: '500' },
  summary: { fontSize: 14, lineHeight: 20 },
  heldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  heldText: { fontSize: 12, fontWeight: '600' },
  itemsList: { gap: 6, marginTop: 2 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  itemInfo: { flex: 1, paddingRight: 8 },
  itemTitle: { fontSize: 13, fontWeight: '600' },
  itemReason: { fontSize: 11 },
});
