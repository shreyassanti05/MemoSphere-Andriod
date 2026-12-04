import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { FollowUpStatus, MemoryItem } from '../../api/schemas/memory.schema';
import { useAppPalette } from '../../theme/useAppPalette';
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

function getSourceColor(source: string, fallback: string): string {
  const map = theme.colors.channels as Record<string, string>;
  return map[source.toLowerCase()] || fallback;
}

function formatLocalTimestamp(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function formatStatusLabel(status: string): string {
  if (status === 'completion_suspected') return 'POSSIBLE COMPLETION';
  return status.toUpperCase();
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
  const p = useAppPalette();
  const sourceColor = getSourceColor(memory.source, p.accent);
  const formattedDate = formatLocalTimestamp(memory.created_at);
  const status = memory.follow_up_status || 'pending';
  const isClosed = status === 'completed' || status === 'cancelled';

  const statusBg =
    status === 'completed'
      ? p.successSoft
      : status === 'cancelled'
        ? p.dangerSoft
        : status === 'postponed' || status === 'completion_suspected'
          ? p.warningSoft
          : p.accentSoft;
  const statusFg =
    status === 'completed'
      ? p.success
      : status === 'cancelled'
        ? p.danger
        : status === 'postponed' || status === 'completion_suspected'
          ? p.warning
          : p.accent;

  return (
    <SurfaceCard style={[styles.card, isClosed ? styles.completedCard : undefined]}>
      <View style={styles.topRow}>
        <View style={styles.badgeRow}>
          <View style={[styles.badge, { backgroundColor: `${sourceColor}1C` }]}>
            <Text style={[styles.badgeText, { color: sourceColor }]}>{memory.source.toUpperCase()}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: statusBg }]}>
            <Text style={[styles.badgeText, { color: statusFg }]}>{formatStatusLabel(status)}</Text>
          </View>
          {memory.is_test_data ? (
            <View style={[styles.badge, { backgroundColor: p.warningSoft }]}>
              <Text style={[styles.badgeText, { color: p.warning }]}>Test data</Text>
            </View>
          ) : null}
        </View>
        {formattedDate ? <Text style={[styles.dateText, { color: p.textMuted }]}>{formattedDate}</Text> : null}
      </View>

      {status === 'completion_suspected' ? (
        <View style={[styles.suspectedBanner, { backgroundColor: p.warningSoft }]}>
          <Text style={[styles.suspectedText, { color: p.textPrimary }]}>
            This follow-up may already be completed. Confirm Done or keep it Pending.
          </Text>
          <View style={styles.suspectedBtns}>
            <Button mode="contained-tonal" compact disabled={disabled} onPress={() => onUpdateFollowUp(memory, 'completed')}>
              Confirm Done
            </Button>
            <Button mode="text" compact disabled={disabled} onPress={() => onUpdateFollowUp(memory, 'pending')}>
              Keep Pending
            </Button>
          </View>
        </View>
      ) : null}

      <Text
        style={[
          styles.title,
          { color: isClosed ? p.textMuted : p.textPrimary },
          isClosed ? styles.doneTitle : undefined,
        ]}
      >
        {memory.title}
      </Text>
      {memory.contact ? (
        <Pressable onPress={() => onOpenContactTimeline && onOpenContactTimeline(memory.contact as string)}>
          <Text style={[styles.contact, { color: p.accent }]}>
            {memory.contact}
            {memory.contact_linked_by === 'user_selected' ? ' (linked by you)' : ''}
          </Text>
        </Pressable>
      ) : null}
      <Text style={[styles.summary, { color: p.textSecondary }]} numberOfLines={3}>
        {memory.summary}
      </Text>
      {memory.event_time ? (
        <Text style={[styles.eventTime, { color: p.textMuted }]}>Time: {memory.event_time}</Text>
      ) : null}

      <View style={[styles.primaryActionsRow, { borderTopColor: p.divider }]}>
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
        {status === 'completed' || status === 'cancelled' ? (
          <Button mode="text" compact textColor={p.accent} disabled={disabled} onPress={() => onUpdateFollowUp(memory, 'reopened')}>
            Reopen
          </Button>
        ) : (
          <Button mode="text" compact disabled={disabled} textColor={p.success} onPress={() => onUpdateFollowUp(memory, 'completed')}>
            Done
          </Button>
        )}
        {status === 'pending' || status === 'reopened' ? (
          <Button mode="text" compact disabled={disabled} textColor={p.warning} onPress={() => onUpdateFollowUp(memory, 'postponed')}>
            Postpone
          </Button>
        ) : null}
        {onEditContact ? (
          <Button mode="text" compact textColor={p.accent} disabled={disabled} onPress={() => onEditContact(memory)}>
            Contact
          </Button>
        ) : null}
        <Button mode="text" compact textColor={p.textSecondary} disabled={disabled} onPress={() => onViewDetails(memory)}>
          Details
        </Button>
        <Button mode="text" compact textColor={p.textSecondary} disabled={disabled} onPress={() => onEdit(memory)}>
          Edit
        </Button>
        <Button mode="text" compact disabled={disabled} textColor={p.danger} onPress={() => onForget(memory)}>
          Forget
        </Button>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.xs },
  completedCard: { opacity: 0.78 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.xs },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.pill },
  badgeText: { fontSize: 10, fontWeight: '700' },
  suspectedBanner: { padding: theme.spacing.sm, borderRadius: 10, gap: 4 },
  suspectedText: { fontSize: 12, fontWeight: '600' },
  suspectedBtns: { flexDirection: 'row', gap: theme.spacing.xs },
  dateText: { fontSize: 11, fontWeight: '600' },
  title: { fontSize: 15, fontWeight: '700', marginTop: 2 },
  doneTitle: { textDecorationLine: 'line-through' },
  contact: { fontSize: 12, fontWeight: '600', textDecorationLine: 'underline' },
  summary: { fontSize: 13, lineHeight: 19 },
  eventTime: { fontSize: 12, fontWeight: '600' },
  primaryActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
    borderTopWidth: 1,
    paddingTop: theme.spacing.sm,
  },
  pillBtn: { flex: 1, borderRadius: 12 },
  secondaryActionsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 2 },
});
