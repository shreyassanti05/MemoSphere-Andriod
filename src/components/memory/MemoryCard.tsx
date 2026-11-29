import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { FollowUpStatus, MemoryItem } from '../../api/schemas/memory.schema';
import { theme } from '../../theme';

interface MemoryCardProps {
  memory: MemoryItem;
  disabled?: boolean;
  onViewDetails: (memory: MemoryItem) => void;
  onSetAlarm: (memory: MemoryItem) => void;
  onSuggestReply: (memory: MemoryItem) => void;
  onUpdateFollowUp: (memory: MemoryItem, status: FollowUpStatus) => void;
  onEdit: (memory: MemoryItem) => void;
  onEditContact?: (memory: MemoryItem) => void;
  onOpenContactTimeline?: (contact: string) => void;
  onForget: (memory: MemoryItem) => void;
}

function getSourceColor(source: string): string {
  const map = theme.colors.channels as Record<string, string>;
  return map[source.toLowerCase()] || theme.colors.primary;
}

function formatLocalTimestamp(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MemoryCard({
  memory,
  disabled = false,
  onViewDetails,
  onSetAlarm,
  onSuggestReply,
  onUpdateFollowUp,
  onEdit,
  onEditContact,
  onOpenContactTimeline,
  onForget,
}: MemoryCardProps) {
  const sourceColor = getSourceColor(memory.source);
  const formattedDate = formatLocalTimestamp(memory.created_at);
  const status = memory.follow_up_status || 'pending';

  return (
    <SurfaceCard style={[styles.card, status === 'completed' ? styles.completedCard : undefined]}>
      <View style={styles.topRow}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: `${sourceColor}18` }]}>
            <Text style={[styles.badgeText, { color: sourceColor }]}>
              {memory.source.toUpperCase()}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              status === 'completed'
                ? styles.doneBadge
                : status === 'postponed'
                  ? styles.postponedBadge
                  : styles.pendingBadge,
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color:
                    status === 'completed'
                      ? theme.colors.success
                      : status === 'postponed'
                        ? theme.colors.warning
                        : theme.colors.primary,
                },
              ]}
            >
              {status.toUpperCase()}
            </Text>
          </View>
          {memory.is_test_data ? (
            <View style={styles.postponedBadge}>
              <Text style={[styles.badgeText, { color: theme.colors.warning }]}>Test data</Text>
            </View>
          ) : null}
        </View>
        {formattedDate ? <Text style={styles.dateText}>{formattedDate}</Text> : null}
      </View>

      <Text style={[styles.title, status === 'completed' ? styles.doneTitle : undefined]}>
        {memory.title}
      </Text>
      {memory.contact ? (
        <Pressable
          onPress={() => onOpenContactTimeline && onOpenContactTimeline(memory.contact as string)}
        >
          <Text style={styles.contact}>
            {memory.contact}
            {memory.contact_linked_by === 'user_selected' ? ' (linked by you)' : ''}
          </Text>
        </Pressable>
      ) : null}
      <Text style={styles.summary} numberOfLines={3}>
        {memory.summary}
      </Text>
      {memory.event_time ? (
        <Text style={styles.eventTime}>Time: {memory.event_time}</Text>
      ) : null}

      <View style={styles.primaryActionsRow}>
        <Button
          mode="contained-tonal"
          icon="alarm-plus"
          compact
          disabled={disabled}
          onPress={() => onSetAlarm(memory)}
          style={styles.pillBtn}
        >
          Set Alarm
        </Button>
        <Button
          mode="contained-tonal"
          icon="reply-outline"
          compact
          disabled={disabled}
          onPress={() => onSuggestReply(memory)}
          style={styles.pillBtn}
        >
          Suggest Reply
        </Button>
      </View>

      <View style={styles.secondaryActionsRow}>
        {status !== 'completed' ? (
          <Button
            mode="text"
            compact
            disabled={disabled}
            textColor={theme.colors.success}
            onPress={() => onUpdateFollowUp(memory, 'completed')}
          >
            Done
          </Button>
        ) : null}
        {status === 'pending' ? (
          <Button
            mode="text"
            compact
            disabled={disabled}
            textColor={theme.colors.warning}
            onPress={() => onUpdateFollowUp(memory, 'postponed')}
          >
            Postpone
          </Button>
        ) : null}
        {onEditContact ? (
          <Button
            mode="text"
            compact
            disabled={disabled}
            onPress={() => onEditContact(memory)}
          >
            Contact
          </Button>
        ) : null}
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
  completedCard: {
    opacity: 0.72,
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
  pendingBadge: {
    backgroundColor: theme.colors.primarySoft,
  },
  doneBadge: {
    backgroundColor: theme.colors.successSoft,
  },
  postponedBadge: {
    backgroundColor: theme.colors.warningSoft,
  },
  dateText: {
    ...theme.typography.caption,
    fontSize: 11,
  },
  title: {
    ...theme.typography.titleSmall,
    marginTop: 2,
  },
  doneTitle: {
    textDecorationLine: 'line-through',
    color: theme.colors.textSecondary,
  },
  contact: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
    textDecorationLine: 'underline',
  },
  summary: {
    ...theme.typography.body,
  },
  eventTime: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  primaryActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.sm,
  },
  pillBtn: {
    flex: 1,
    borderRadius: theme.radius.md,
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 2,
  },
});
