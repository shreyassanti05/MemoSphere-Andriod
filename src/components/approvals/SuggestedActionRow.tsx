import React from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { SuggestedAction } from '../../api/schemas/approval.schema';
import { useAppPalette } from '../../theme/useAppPalette';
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
  update_event_time: 'Update Existing Reminder',
  confirm_completion: 'Possible Completion',
  cancel_event: 'Cancel Event & Reminder',
};

export function SuggestedActionRow({
  action,
  busy,
  onApprove,
  onEdit,
  onReject,
}: SuggestedActionRowProps) {
  const p = useAppPalette();
  const label = ACTION_LABELS[action.action_type] || action.action_type;
  const isReply = action.action_type === 'draft_reply';

  const handleShareOrCopyReply = async () => {
    try {
      await Share.share({ message: action.description });
    } catch {}
  };

  return (
    <View style={[styles.row, { backgroundColor: p.metricBoxBg, borderColor: p.glassBorder }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.actionType, { color: p.accent }]}>{label}</Text>
        <View style={[styles.statusBadge, { backgroundColor: p.warningSoft }]}>
          <Text style={[styles.statusChip, { color: p.warning }]}>{action.status.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={[styles.title, { color: p.textPrimary }]}>{action.title}</Text>
      <Text
        selectable
        style={
          isReply
            ? [styles.replyQuote, { color: p.textPrimary, backgroundColor: p.surfaceSolid, borderLeftColor: p.success }]
            : [styles.desc, { color: p.textSecondary }]
        }
      >
        {action.description}
      </Text>

      {action.delivery_reason ? (
        <Text style={[styles.whyReason, { color: p.textMuted }]}>Why: {action.delivery_reason}</Text>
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
          buttonColor={p.accent}
          textColor="#FFFFFF"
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
          textColor={p.textPrimary}
          compact
          disabled={busy}
          onPress={() => onEdit(action)}
          style={[styles.flexBtn, { borderColor: p.glassBorder, backgroundColor: p.surfaceSolid }]}
        >
          Edit
        </Button>
        <Button
          mode="text"
          compact
          disabled={busy}
          textColor={p.danger}
          onPress={() => onReject(action)}
        >
          Reject
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderRadius: 14, borderWidth: 1, padding: theme.spacing.md, gap: 6 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actionType: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.pill },
  statusChip: { fontSize: 10, fontWeight: '700' },
  title: { fontSize: 15, fontWeight: '600' },
  desc: { fontSize: 13, lineHeight: 19 },
  whyReason: { fontSize: 12, fontStyle: 'italic' },
  replyQuote: { fontSize: 13, lineHeight: 19, padding: theme.spacing.sm, borderRadius: 8, borderLeftWidth: 3 },
  copyBtn: { alignSelf: 'flex-start', borderRadius: 10 },
  btnRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.xs },
  flexBtn: { flex: 1, borderRadius: 10 },
});
