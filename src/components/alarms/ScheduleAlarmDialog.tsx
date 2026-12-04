import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Chip, Dialog, Text, TextInput } from 'react-native-paper';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

interface ScheduleAlarmDialogProps {
  visible: boolean;
  initialLabel: string;
  saving?: boolean;
  onDismiss: () => void;
  onConfirm: (payload: { label: string; triggerIso: string; summaryText: string }) => void;
}

const OFFSET_PRESETS = [
  { label: '+5 min', minutes: 5 },
  { label: '+30 min', minutes: 30 },
  { label: '+1 hour', minutes: 60 },
  { label: '+24 hours', minutes: 1440 },
];

const TIME_PRESETS = [
  { label: '9:00 AM', value: '09:00' },
  { label: '1:00 PM', value: '13:00' },
  { label: '5:00 PM', value: '17:00' },
  { label: '8:00 PM', value: '20:00' },
];

function formatDateYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function defaultTimeHM(): string {
  const next = new Date(Date.now() + 60 * 60_000);
  const h = String(next.getHours()).padStart(2, '0');
  const m = String(next.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

function parseDateAndTime(dateStr: string, timeStr: string): Date | null {
  const dm = dateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!dm) return null;
  const year = Number(dm[1]);
  const month = Number(dm[2]);
  const day = Number(dm[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;

  const tm = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!tm) return null;
  let hour = Number(tm[1]);
  const minute = Number(tm[2]);
  const ampm = tm[3]?.toUpperCase();

  if (minute < 0 || minute > 59) return null;
  if (ampm) {
    if (hour < 1 || hour > 12) return null;
    if (ampm === 'PM' && hour !== 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
  } else if (hour < 0 || hour > 23) {
    return null;
  }

  const parsed = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

export function ScheduleAlarmDialog({
  visible,
  initialLabel,
  saving = false,
  onDismiss,
  onConfirm,
}: ScheduleAlarmDialogProps) {
  const p = useAppPalette();
  const [mode, setMode] = useState<'datetime' | 'offset'>('datetime');
  const [label, setLabel] = useState(initialLabel);
  const [dateInput, setDateInput] = useState(formatDateYMD(new Date()));
  const [timeInput, setTimeInput] = useState(defaultTimeHM());
  const [offsetMinutes, setOffsetMinutes] = useState('30');

  useEffect(() => {
    if (visible) {
      setLabel(initialLabel);
      setDateInput(formatDateYMD(new Date()));
      setTimeInput(defaultTimeHM());
      setOffsetMinutes('30');
      setMode('datetime');
    }
  }, [visible, initialLabel]);

  const setRelativeDay = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    setDateInput(formatDateYMD(d));
  };

  const preview = useMemo(() => {
    if (mode === 'offset') {
      const mins = Math.max(1, parseInt(offsetMinutes, 10) || 30);
      const dt = new Date(Date.now() + mins * 60_000);
      return {
        valid: true,
        iso: dt.toISOString(),
        display: dt.toLocaleString([], {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
        error: null as string | null,
      };
    }

    const parsed = parseDateAndTime(dateInput, timeInput);
    if (!parsed) {
      return {
        valid: false,
        iso: '',
        display: '',
        error: 'Use YYYY-MM-DD for date and HH:MM (or e.g. 4:30 PM) for time.',
      };
    }
    if (parsed.getTime() <= Date.now()) {
      return {
        valid: false,
        iso: '',
        display: '',
        error: 'Pick a future date and time.',
      };
    }
    return {
      valid: true,
      iso: parsed.toISOString(),
      display: parsed.toLocaleString([], {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      error: null as string | null,
    };
  }, [mode, dateInput, timeInput, offsetMinutes]);

  const handleSubmit = () => {
    if (!preview.valid) return;
    onConfirm({
      label: label.trim() || initialLabel || 'MemoSphere Reminder',
      triggerIso: preview.iso,
      summaryText: preview.display,
    });
  };

  const chipStyle = (active: boolean) => ({
    backgroundColor: active ? p.accent : p.dialogInputBg,
    borderColor: active ? p.accent : p.dialogBorder,
    borderWidth: 1,
  });
  const chipTextStyle = (active: boolean) => ({
    color: active ? p.pillActiveText : p.textPrimary,
    fontWeight: '600' as const,
    fontSize: 12,
  });

  const todayStr = formatDateYMD(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowStr = formatDateYMD(tomorrowDate);
  const plus2Date = new Date();
  plus2Date.setDate(plus2Date.getDate() + 2);
  const plus2Str = formatDateYMD(plus2Date);

  return (
    <Dialog
      visible={visible}
      onDismiss={onDismiss}
      style={{
        backgroundColor: p.dialogBg,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: p.dialogBorder,
      }}
    >
      <Dialog.Title style={{ color: p.textPrimary }}>Set Alarm</Dialog.Title>
      <Dialog.Content style={styles.content}>
        <TextInput
          label="Alarm Reminder Text"
          value={label}
          onChangeText={setLabel}
          mode="outlined"
          disabled={saving}
          textColor={p.textPrimary}
          outlineColor={p.dialogBorder}
          activeOutlineColor={p.accent}
          style={{ backgroundColor: p.dialogInputBg }}
        />

        {/* Mode toggle: Date & Time vs Quick Offset */}
        <View style={[styles.modeRow, { backgroundColor: p.dialogInputBg, borderColor: p.dialogBorder }]}>
          {(
            [
              ['datetime', 'Date & Time'],
              ['offset', 'Quick Minutes'],
            ] as const
          ).map(([key, title]) => {
            const active = mode === key;
            return (
              <Pressable
                key={key}
                onPress={() => setMode(key)}
                style={[
                  styles.modeBtn,
                  active ? { backgroundColor: p.accent } : undefined,
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? p.pillActiveText : p.textSecondary },
                  ]}
                >
                  {title}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {mode === 'datetime' ? (
          <>
            <View style={styles.presetRow}>
              <Chip
                compact
                selected={dateInput === todayStr}
                style={chipStyle(dateInput === todayStr)}
                textStyle={chipTextStyle(dateInput === todayStr)}
                onPress={() => setRelativeDay(0)}
              >
                Today
              </Chip>
              <Chip
                compact
                selected={dateInput === tomorrowStr}
                style={chipStyle(dateInput === tomorrowStr)}
                textStyle={chipTextStyle(dateInput === tomorrowStr)}
                onPress={() => setRelativeDay(1)}
              >
                Tomorrow
              </Chip>
              <Chip
                compact
                selected={dateInput === plus2Str}
                style={chipStyle(dateInput === plus2Str)}
                textStyle={chipTextStyle(dateInput === plus2Str)}
                onPress={() => setRelativeDay(2)}
              >
                +2 Days
              </Chip>
            </View>

            <View style={styles.twoCol}>
              <TextInput
                label="Date (YYYY-MM-DD)"
                value={dateInput}
                onChangeText={setDateInput}
                placeholder="2026-12-04"
                mode="outlined"
                disabled={saving}
                textColor={p.textPrimary}
                outlineColor={p.dialogBorder}
                activeOutlineColor={p.accent}
                style={[styles.flex1, { backgroundColor: p.dialogInputBg }]}
              />
              <TextInput
                label="Time (HH:MM / PM)"
                value={timeInput}
                onChangeText={setTimeInput}
                placeholder="17:30 or 5:30 PM"
                mode="outlined"
                disabled={saving}
                textColor={p.textPrimary}
                outlineColor={p.dialogBorder}
                activeOutlineColor={p.accent}
                style={[styles.flex1, { backgroundColor: p.dialogInputBg }]}
              />
            </View>

            <View style={styles.presetRow}>
              {TIME_PRESETS.map((tp) => {
                const active = timeInput.trim() === tp.value;
                return (
                  <Chip
                    key={tp.value}
                    compact
                    selected={active}
                    style={chipStyle(active)}
                    textStyle={chipTextStyle(active)}
                    onPress={() => setTimeInput(tp.value)}
                  >
                    {tp.label}
                  </Chip>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <View style={styles.presetRow}>
              {OFFSET_PRESETS.map((pr) => {
                const active = offsetMinutes === String(pr.minutes);
                return (
                  <Chip
                    key={pr.minutes}
                    compact
                    selected={active}
                    style={chipStyle(active)}
                    textStyle={chipTextStyle(active)}
                    onPress={() => setOffsetMinutes(String(pr.minutes))}
                  >
                    {pr.label}
                  </Chip>
                );
              })}
            </View>
            <TextInput
              label="Custom minutes from now"
              value={offsetMinutes}
              onChangeText={setOffsetMinutes}
              keyboardType="number-pad"
              mode="outlined"
              disabled={saving}
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
          </>
        )}

        {preview.valid ? (
          <View style={[styles.previewBox, { backgroundColor: p.accentSoft, borderColor: p.dialogBorder }]}>
            <Text style={[styles.previewText, { color: p.textPrimary }]}>
              Scheduled for: {preview.display}
            </Text>
          </View>
        ) : (
          <Text style={[styles.errorText, { color: p.danger }]}>{preview.error}</Text>
        )}
      </Dialog.Content>
      <Dialog.Actions>
        <Button disabled={saving} onPress={onDismiss}>
          Cancel
        </Button>
        <Button
          mode="contained"
          loading={saving}
          disabled={saving || !preview.valid}
          onPress={handleSubmit}
        >
          Set Alarm
        </Button>
      </Dialog.Actions>
    </Dialog>
  );
}

const styles = StyleSheet.create({
  content: { gap: theme.spacing.sm, paddingVertical: 4 },
  modeRow: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeText: { fontSize: 12, fontWeight: '700' },
  twoCol: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  previewBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  previewText: { fontSize: 12, fontWeight: '600' },
  errorText: { fontSize: 12, fontWeight: '600' },
});
