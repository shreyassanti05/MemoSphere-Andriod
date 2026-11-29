import React from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SuggestedAction } from '../../api/schemas/approval.schema';
import { theme } from '../../theme';

interface SuggestedActionRowProps {
  action: SuggestedAction;
  busy: boolean;
  onApprove: (action: SuggestedAction) => void;
  onEdit: (action: SuggestedAction) => void;
  onReject: (action: SuggestedAction) => void;
}

const ACTION_LABELS: Record<string, string> = {
  save_memory: 'Save Memory',
  create_alarm: 'Create Reminder',
  create_task: 'Add Task',
  draft_reply: 'Suggested Reply',
};

export function SuggestedActionRow({
  action,
  busy,
  onApprove,
  onEdit,
  onReject,
}: SuggestedActionRowProps) {
  const label = ACTION_LABELS[action.action_type] || action.action_type;
  const isReply = action.action_type === 'draft_reply';

  const handleShareOrCopyReply = async () => {
    try {
      await Share.share({ message: action.description });
    } catch {}
  };

  return (
    <View style={styles.row}>
      <View style={styles.headerRow}>
        <Text style={styles.actionType}>{label}</Text>
        <Text style={styles.statusChip}>{action.status.toUpperCase()}</Text>
      </View>

      <Text style={styles.title}>{action.title}</Text>
      <Text selectable style={isReply ? styles.replyQuote : styles.desc}>
        {action.description}
      </Text>

      {action.delivery_reason ? (
        <Text style={styles.whyReason}>Why: {action.delivery_reason}</Text>
      ) : null}

      {isReply ? (
        <Button
          mode="contained-tonal"
          icon="content-copy"
          compact
          onPress={handleShareOrCopyReply}
          style={styles.copyBtn}
        >
          Copy / Send to WhatsApp
        </Button>
      ) : null}

      <View style={styles.btnRow}>
        <Button
          mode="contained"
          compact
          loading={busy}
          disabled={busy}
          onPress={() => onApprove(action)}
          style={styles.flexBtn}
        >
          Approve
        </Button>
        <Button
          mode="outlined"
          compact
          disabled={busy}
          onPress={() => onEdit(action)}
          style={styles.flexBtn}
        >
          Edit
        </Button>
        <Button
          mode="text"
          compact
          disabled={busy}
          textColor={theme.colors.danger}
          onPress={() => onReject(action)}
        >
          Reject
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    gap: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionType: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
    textTransform: 'uppercase',
  },
  statusChip: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.warning,
    backgroundColor: theme.colors.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  title: {
    ...theme.typography.titleSmall,
  },
  desc: {
    ...theme.typography.body,
  },
  whyReason: {
    ...theme.typography.caption,
    fontStyle: 'italic',
  },
  replyQuote: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
    backgroundColor: theme.colors.surfaceSolid,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.channels.whatsapp,
  },
  copyBtn: {
    alignSelf: 'flex-start',
    borderRadius: theme.radius.sm,
  },
  btnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  flexBtn: {
    flex: 1,
    borderRadius: theme.radius.sm,
  },
});
