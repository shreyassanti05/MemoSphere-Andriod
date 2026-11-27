import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Switch, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { AlarmItem } from '../../api/schemas/alarm.schema';
import { theme } from '../../theme';

interface AlarmCardProps {
  alarm: AlarmItem;
  busy: boolean;
  onToggleEnabled: (alarm: AlarmItem, nextEnabled: boolean) => void;
  onEdit: (alarm: AlarmItem) => void;
  onDelete: (alarm: AlarmItem) => void;
}

const REPEAT_LABELS: Record<string, string> = {
  none: 'Once',
  daily: 'Daily',
  weekdays: 'Weekdays',
  weekly: 'Weekly',
};

export function AlarmCard({
  alarm,
  busy,
  onToggleEnabled,
  onEdit,
  onDelete,
}: AlarmCardProps) {
  const triggerDate = new Date(alarm.trigger_at);
  const timeText = Number.isNaN(triggerDate.getTime())
    ? alarm.trigger_at
    : triggerDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateText = Number.isNaN(triggerDate.getTime())
    ? ''
    : triggerDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <SurfaceCard style={[styles.card, !alarm.enabled ? styles.disabledCard : undefined]}>
      <View style={styles.topRow}>
        <View style={styles.timeBlock}>
          <Text style={styles.timeText}>{timeText}</Text>
          {dateText ? <Text style={styles.dateText}>{dateText}</Text> : null}
        </View>
        <Switch
          value={alarm.enabled}
          disabled={busy}
          onValueChange={(val) => onToggleEnabled(alarm, val)}
        />
      </View>

      <Text style={styles.label}>{alarm.label}</Text>

      <View style={styles.metaRow}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{REPEAT_LABELS[alarm.repeat_rule] || alarm.repeat_rule}</Text>
        </View>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{alarm.channel.toUpperCase()}</Text>
        </View>
        <View style={[styles.pill, styles.statusPill]}>
          <Text style={styles.statusText}>{alarm.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Button mode="text" compact disabled={busy} onPress={() => onEdit(alarm)}>
          Edit
        </Button>
        <Button
          mode="text"
          compact
          disabled={busy}
          textColor={theme.colors.danger}
          onPress={() => onDelete(alarm)}
        >
          Delete
        </Button>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.xs,
  },
  disabledCard: {
    opacity: 0.65,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timeBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing.sm,
  },
  timeText: {
    fontSize: 24,
    fontWeight: '700',
    color: theme.colors.textPrimary,
  },
  dateText: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  label: {
    ...theme.typography.titleSmall,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.background,
  },
  pillText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.textSecondary,
  },
  statusPill: {
    backgroundColor: theme.colors.primarySoft,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.xs,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
});
