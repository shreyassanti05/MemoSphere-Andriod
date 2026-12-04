import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Switch, Text } from 'react-native-paper';
import { SurfaceCard } from '../SurfaceCard';
import { AlarmItem } from '../../api/schemas/alarm.schema';
import { useAppPalette } from '../../theme/useAppPalette';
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
  const p = useAppPalette();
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
          <Text style={[styles.timeText, { color: p.textPrimary }]}>{timeText}</Text>
          {dateText ? <Text style={[styles.dateText, { color: p.textSecondary }]}>{dateText}</Text> : null}
        </View>
        <Switch
          value={alarm.enabled}
          disabled={busy}
          onValueChange={(val) => onToggleEnabled(alarm, val)}
        />
      </View>

      <Text style={[styles.label, { color: p.textPrimary }]}>{alarm.label}</Text>

      <View style={styles.metaRow}>
        <View style={[styles.pill, { backgroundColor: p.metricBoxBg }]}>
          <Text style={[styles.pillText, { color: p.textSecondary }]}>
            {REPEAT_LABELS[alarm.repeat_rule] || alarm.repeat_rule}
          </Text>
        </View>
        <View style={[styles.pill, { backgroundColor: p.metricBoxBg }]}>
          <Text style={[styles.pillText, { color: p.textSecondary }]}>{alarm.channel.toUpperCase()}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: p.accentSoft }]}>
          <Text style={[styles.pillText, { color: p.accent }]}>{alarm.status.toUpperCase()}</Text>
        </View>
      </View>

      <View style={[styles.actionsRow, { borderTopColor: p.divider }]}>
        <Button mode="text" compact textColor={p.accent} disabled={busy} onPress={() => onEdit(alarm)}>
          Edit
        </Button>
        <Button mode="text" compact disabled={busy} textColor={p.danger} onPress={() => onDelete(alarm)}>
          Delete
        </Button>
      </View>
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: theme.spacing.xs },
  disabledCard: { opacity: 0.65 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timeBlock: { flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.sm },
  timeText: { fontSize: 24, fontWeight: '700' },
  dateText: { fontSize: 12, fontWeight: '500' },
  label: { fontSize: 15, fontWeight: '600' },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.pill },
  pillText: { fontSize: 10, fontWeight: '700' },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.xs,
    borderTopWidth: 1,
    paddingTop: theme.spacing.xs,
    marginTop: theme.spacing.xs,
  },
});
