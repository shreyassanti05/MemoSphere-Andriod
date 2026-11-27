import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { MemoryItem } from '../../api/schemas/memory.schema';
import { theme } from '../../theme';

interface MemoryCardProps {
  memory: MemoryItem;
  disabled?: boolean;
  onViewDetails: (memory: MemoryItem) => void;
  onEdit: (memory: MemoryItem) => void;
  onForget: (memory: MemoryItem) => void;
}

function getSourceColor(source: string): string {
  const map = theme.colors.channels as Record<string, string>;
  return map[source.toLowerCase()] || theme.colors.primary;
}

export function MemoryCard({
  memory,
  disabled = false,
  onViewDetails,
  onEdit,
  onForget,
}: MemoryCardProps) {
  const sourceColor = getSourceColor(memory.source);
  const formattedDate = memory.created_at
    ? new Date(memory.created_at).toLocaleDateString()
    : null;

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: `${sourceColor}18` }]}>
            <Text style={[styles.badgeText, { color: sourceColor }]}>
              {memory.source.toUpperCase()}
            </Text>
          </View>
          {memory.memory_type ? (
            <View style={styles.typeBadge}>
              <Text style={styles.typeText}>{memory.memory_type}</Text>
            </View>
          ) : null}
          {memory.is_test_data ? (
            <View style={styles.testBadge}>
              <Text style={styles.testText}>Test data</Text>
            </View>
          ) : null}
        </View>
        {formattedDate ? <Text style={styles.dateText}>{formattedDate}</Text> : null}
      </View>

      <Text style={styles.title}>{memory.title}</Text>
      {memory.contact ? <Text style={styles.contact}>{memory.contact}</Text> : null}
      <Text style={styles.summary} numberOfLines={3}>
        {memory.summary}
      </Text>
      {memory.event_time ? (
        <Text style={styles.eventTime}>Time: {memory.event_time}</Text>
      ) : null}

      <View style={styles.actionsRow}>
        <Button mode="text" compact disabled={disabled} onPress={() => onViewDetails(memory)}>
          Details
        </Button>
        <Button mode="text" compact disabled={disabled} onPress={() => onEdit(memory)}>
          Edit
        </Button>
        <Button
          mode="text"
          compact
          disabled={disabled}
          textColor={theme.colors.danger}
          onPress={() => onForget(memory)}
        >
          Forget
        </Button>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.background,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  testBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.warningSoft,
  },
  testText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.warning,
  },
  dateText: {
    ...theme.typography.caption,
    fontSize: 11,
  },
  title: {
    ...theme.typography.titleSmall,
    marginTop: 2,
  },
  contact: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  summary: {
    ...theme.typography.body,
  },
  eventTime: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.xs,
  },
});
