import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  Dialog,
  Divider,
  IconButton,
  Menu,
  Portal,
  Snackbar,
  Switch,
  Text,
  TextInput,
} from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { ScheduleAlarmDialog } from '../../components/alarms/ScheduleAlarmDialog';
import {
  ContactTimelineResponse,
  memoryApi,
  MemoryEventHistoryEntry,
} from '../../api/endpoints/memory.api';
import { alarmsApi } from '../../api/endpoints/alarms.api';
import { FollowUpStatus, MemoryItem } from '../../api/schemas/memory.schema';
import { AlarmItem } from '../../api/schemas/alarm.schema';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<AppStackParamList, 'ContactDetails'>;

interface ActivityRow {
  id: string;
  timestamp: string;
  label: string;
  detail: string;
  source?: string;
  tone: 'accent' | 'warning' | 'success' | 'danger' | 'cyan';
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
}

const ALARM_PRESETS = [
  { label: '+15 min', minutes: 15 },
  { label: '+1 hour', minutes: 60 },
  { label: '+3 hours', minutes: 180 },
  { label: '+24 hours', minutes: 1440 },
];

function parseContactHeader(raw: string): { displayName: string; designation: string | null } {
  const match = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (match) {
    return { displayName: match[1].trim(), designation: match[2].trim() };
  }
  const dash = raw.split(/\s+[—–-]\s+/);
  if (dash.length === 2 && dash[0].trim().length >= 2 && dash[1].trim().length >= 2) {
    return { displayName: dash[0].trim(), designation: dash[1].trim() };
  }
  return { displayName: raw.trim(), designation: null };
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Date not recorded';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusMeta(status: FollowUpStatus) {
  switch (status) {
    case 'completed':
      return { label: 'Confirmed', tone: 'success' as const };
    case 'postponed':
      return { label: 'Postponed', tone: 'warning' as const };
    case 'completion_suspected':
      return { label: 'Possible Completion', tone: 'warning' as const };
    case 'reopened':
      return { label: 'Reopened', tone: 'accent' as const };
    case 'cancelled':
      return { label: 'Cancelled', tone: 'danger' as const };
    default:
      return { label: 'Pending', tone: 'accent' as const };
  }
}

export function ContactDetailsScreen({ route, navigation }: Props) {
  const p = useAppPalette();
  const dialogStyle = {
    backgroundColor: p.dialogBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: p.dialogBorder,
  };

  const queryClient = useQueryClient();

  const [contactName, setContactName] = useState(route.params.contactName);
  const [linkedBy, setLinkedBy] = useState(route.params.linkedBy || 'explicit_name');
  const [data, setData] = useState<ContactTimelineResponse | null>(null);
  const [historyMap, setHistoryMap] = useState<Record<string, MemoryEventHistoryEntry[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showLegend, setShowLegend] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(route.params.contactName);
  const [unlinkOpen, setUnlinkOpen] = useState(false);
  const [mutatingContact, setMutatingContact] = useState(false);

  const [detailMemory, setDetailMemory] = useState<MemoryItem | null>(null);
  const [alarmMemory, setAlarmMemory] = useState<MemoryItem | null>(null);
  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmMinutes, setAlarmMinutes] = useState('60');
  const [savingAlarm, setSavingAlarm] = useState(false);

  const [snackbar, setSnackbar] = useState('');

  const loadContact = useCallback(async (targetName: string) => {
    setLoading(true);
    setError(null);
    try {
      const timeline = await memoryApi.getContactTimeline(targetName);
      setData(timeline);

      const allMems = [...timeline.pending_follow_ups, ...timeline.confirmed_memories];
      const userLinked = allMems.some((m) => m.contact_linked_by === 'user_selected');
      if (userLinked) setLinkedBy('user_selected');

      // Fetch real Sprint 5B event history for each memory (gracefully ignores missing/empty)
      const histories = await Promise.all(
        allMems.slice(0, 12).map(async (m) => {
          try {
            const res = await memoryApi.getMemoryHistory(m.id);
            return [m.id, res.history || []] as const;
          } catch {
            return [m.id, []] as const;
          }
        })
      );
      const nextMap: Record<string, MemoryEventHistoryEntry[]> = {};
      for (const [id, entries] of histories) {
        nextMap[id] = [...entries];
      }
      setHistoryMap(nextMap);
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not load contact details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContact(contactName);
  }, [contactName, loadContact]);

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['memories'] });
    queryClient.invalidateQueries({ queryKey: ['alarms'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    queryClient.invalidateQueries({ queryKey: ['daily-briefing'] });
  };

  const handleUpdateFollowUp = async (mem: MemoryItem, nextStatus: FollowUpStatus) => {
    setBusyId(mem.id);
    try {
      await memoryApi.updateMemory(mem.id, { follow_up_status: nextStatus });
      invalidateAll();
      await loadContact(contactName);
      if (detailMemory?.id === mem.id) {
        setDetailMemory((prev) => (prev ? { ...prev, follow_up_status: nextStatus } : null));
      }
      setSnackbar(`Marked "${mem.title}" as ${statusMeta(nextStatus).label}.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update follow-up status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleAlarm = async (alarm: AlarmItem, enabled: boolean) => {
    setBusyId(alarm.id);
    try {
      await alarmsApi.updateAlarm(alarm.id, { enabled });
      invalidateAll();
      await loadContact(contactName);
      setSnackbar(enabled ? 'Alarm enabled.' : 'Alarm paused.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update alarm.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAlarm = async (alarm: AlarmItem) => {
    setBusyId(alarm.id);
    try {
      await alarmsApi.deleteAlarm(alarm.id);
      invalidateAll();
      await loadContact(contactName);
      setSnackbar('Alarm removed.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not delete alarm.');
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenSetAlarm = (mem: MemoryItem) => {
    setAlarmMemory(mem);
    setAlarmLabel(`${mem.title} (${contactName})`);
    setAlarmMinutes('60');
  };

  const handleCreateAlarm = async (payload: {
    label: string;
    triggerIso: string;
    summaryText: string;
  }) => {
    if (!alarmMemory) return;
    setSavingAlarm(true);
    try {
      await alarmsApi.createAlarm({
        label: payload.label,
        trigger_at: payload.triggerIso,
        repeat_rule: 'none',
        enabled: true,
        channel: alarmMemory.source,
      });
      invalidateAll();
      await loadContact(contactName);
      setAlarmMemory(null);
      setSnackbar(`Alarm scheduled for ${payload.summaryText}.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not schedule alarm.');
    } finally {
      setSavingAlarm(false);
    }
  };

  const handleRenameContact = async () => {
    const trimmed = renameValue.trim();
    if (trimmed.length < 2 || !data) {
      setSnackbar('Contact name must be at least 2 characters.');
      return;
    }
    setMutatingContact(true);
    try {
      const allMems = [...data.pending_follow_ups, ...data.confirmed_memories];
      await Promise.all(allMems.map((m) => memoryApi.updateMemoryContact(m.id, trimmed)));
      invalidateAll();
      setRenameOpen(false);
      setContactName(trimmed);
      setLinkedBy('user_selected');
      setSnackbar(`Contact renamed to ${trimmed}.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not rename contact.');
    } finally {
      setMutatingContact(false);
    }
  };

  const handleUnlinkContact = async () => {
    if (!data) return;
    setMutatingContact(true);
    try {
      const allMems = [...data.pending_follow_ups, ...data.confirmed_memories];
      await Promise.all(allMems.map((m) => memoryApi.updateMemoryContact(m.id, null)));
      invalidateAll();
      setUnlinkOpen(false);
      navigation.goBack();
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not unlink contact.');
    } finally {
      setMutatingContact(false);
    }
  };

  // Build real chronological Activity History from backend records (zero fabricated events)
  const activityRows = useMemo<ActivityRow[]>(() => {
    if (!data) return [];
    const rows: ActivityRow[] = [];
    const allMems = [...data.pending_follow_ups, ...data.confirmed_memories];

    for (const m of allMems) {
      const entries = historyMap[m.id] || [];
      if (entries.length > 0) {
        for (const h of entries) {
          const st = h.event_stage.toLowerCase();
          if (st.includes('resched') || st.includes('update')) {
            rows.push({
              id: `hist-${h.id}`,
              timestamp: h.created_at,
              label: 'Event updated',
              detail: `${m.title}${h.new_value ? ` → ${h.new_value}` : ''}`,
              source: m.source,
              tone: 'cyan',
              icon: 'calendar-edit',
            });
          } else if (st.includes('complet')) {
            rows.push({
              id: `hist-${h.id}`,
              timestamp: h.created_at,
              label: st.includes('suspect') ? 'Completion suspected' : 'Follow-up completed',
              detail: h.reason || m.title,
              source: m.source,
              tone: st.includes('suspect') ? 'warning' : 'success',
              icon: st.includes('suspect') ? 'help-circle-outline' : 'check-circle-outline',
            });
          } else if (st.includes('cancel')) {
            rows.push({
              id: `hist-${h.id}`,
              timestamp: h.created_at,
              label: 'Event cancelled',
              detail: h.reason || m.title,
              source: m.source,
              tone: 'danger',
              icon: 'close-circle-outline',
            });
          } else {
            rows.push({
              id: `hist-${h.id}`,
              timestamp: h.created_at,
              label: 'New information detected',
              detail: h.reason || m.title,
              source: m.source,
              tone: 'accent',
              icon: 'radar',
            });
          }
        }
      } else {
        const isPending =
          m.follow_up_status === 'pending' ||
          m.follow_up_status === 'reopened' ||
          m.follow_up_status === 'completion_suspected';
        rows.push({
          id: `mem-created-${m.id}`,
          timestamp: m.created_at,
          label: isPending
            ? 'Follow-up created'
            : m.follow_up_status === 'postponed'
              ? 'Follow-up postponed'
              : m.follow_up_status === 'completed'
                ? 'Memory confirmed'
                : 'New information detected',
          detail: m.title,
          source: m.source,
          tone:
            m.follow_up_status === 'completed'
              ? 'success'
              : m.follow_up_status === 'postponed'
                ? 'warning'
                : 'accent',
          icon:
            m.follow_up_status === 'completed'
              ? 'check-decagram-outline'
              : m.follow_up_status === 'postponed'
                ? 'clock-outline'
                : 'bookmark-outline',
        });
      }
    }

    for (const a of data.scheduled_alarms) {
      rows.push({
        id: `alarm-${a.id}`,
        timestamp: a.created_at || a.trigger_at,
        label: 'Alarm created',
        detail: `${a.label} (${formatDateTime(a.trigger_at)})`,
        source: a.channel || 'alarm',
        tone: 'cyan',
        icon: 'alarm',
      });
    }

    return rows.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [data, historyMap]);

  const toneColor = (tone: 'accent' | 'warning' | 'success' | 'danger' | 'cyan') => {
    switch (tone) {
      case 'success':
        return { fg: p.success, bg: p.successSoft };
      case 'warning':
        return { fg: p.warning, bg: p.warningSoft };
      case 'danger':
        return { fg: p.danger, bg: p.dangerSoft };
      case 'cyan':
        return { fg: p.accentSecondary, bg: p.accentSoft };
      default:
        return { fg: p.accent, bg: p.accentSoft };
    }
  };

  const { displayName, designation } = parseContactHeader(contactName);
  const initials = getInitials(displayName);
  const associationLabel =
    linkedBy === 'user_selected' ? 'Linked by you' : 'Associated from saved records';

  return (
    <ScreenContainer hasTabBar={false}>
      {/* A. Contact Header */}
      <View style={styles.topNavRow}>
        <IconButton
          icon="arrow-left"
          iconColor={p.textPrimary}
          size={24}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
        />
        <Text style={[styles.navTitle, { color: p.textPrimary }]} numberOfLines={1}>
          Contact Details
        </Text>
        <Menu
          visible={menuOpen}
          onDismiss={() => setMenuOpen(false)}
          anchor={
            <IconButton
              icon="dots-vertical"
              iconColor={p.textPrimary}
              size={22}
              onPress={() => setMenuOpen(true)}
            />
          }
        >
          <Menu.Item
            leadingIcon="pencil-outline"
            title="Edit contact name"
            onPress={() => {
              setMenuOpen(false);
              setRenameValue(contactName);
              setRenameOpen(true);
            }}
          />
          <Menu.Item
            leadingIcon="link-off"
            title="Unlink contact"
            onPress={() => {
              setMenuOpen(false);
              setUnlinkOpen(true);
            }}
          />
        </Menu>
      </View>

      <SurfaceCard style={styles.heroCard}>
        <View style={styles.heroRow}>
          <View
            style={[
              styles.avatarCircle,
              { backgroundColor: p.accentSoft, borderColor: p.accent },
            ]}
          >
            <Text style={[styles.avatarText, { color: p.accent }]}>{initials}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={[styles.contactName, { color: p.textPrimary }]}>{displayName}</Text>
            {designation ? (
              <Text style={[styles.designation, { color: p.textSecondary }]}>{designation}</Text>
            ) : null}
            <View style={[styles.assocPill, { backgroundColor: p.surfaceElevated }]}>
              <MaterialCommunityIcons name="link-variant" size={12} color={p.accentSecondary} />
              <Text style={[styles.assocText, { color: p.textSecondary }]}>{associationLabel}</Text>
            </View>
          </View>
        </View>
      </SurfaceCard>

      {loading ? (
        <SurfaceCard>
          <LoadingState message={`Loading records for ${displayName}...`} />
        </SurfaceCard>
      ) : error || !data ? (
        <SurfaceCard>
          <ErrorState
            message={error || 'Unable to load contact timeline.'}
            onRetry={() => loadContact(contactName)}
          />
        </SurfaceCard>
      ) : (
        <>
          {/* B. Overview Summary */}
          <View style={styles.summaryGrid}>
            <SurfaceCard style={styles.summaryTile}>
              <Text style={[styles.summaryCount, { color: p.warning }]}>
                {data.pending_follow_ups.length}
              </Text>
              <Text style={[styles.summaryLabel, { color: p.textSecondary }]}>
                Pending Follow-ups
              </Text>
            </SurfaceCard>
            <SurfaceCard style={styles.summaryTile}>
              <Text style={[styles.summaryCount, { color: p.success }]}>
                {data.confirmed_memories.length}
              </Text>
              <Text style={[styles.summaryLabel, { color: p.textSecondary }]}>
                Confirmed Memories
              </Text>
            </SurfaceCard>
            <SurfaceCard style={styles.summaryTile}>
              <Text style={[styles.summaryCount, { color: p.accentSecondary }]}>
                {data.scheduled_alarms.length}
              </Text>
              <Text style={[styles.summaryLabel, { color: p.textSecondary }]}>
                Scheduled Alarms
              </Text>
            </SurfaceCard>
          </View>

          <Pressable
            onPress={() => setShowLegend((v) => !v)}
            style={[styles.legendToggle, { backgroundColor: p.surface, borderColor: p.glassBorder }]}
          >
            <View style={styles.legendHeader}>
              <MaterialCommunityIcons name="information-outline" size={16} color={p.accent} />
              <Text style={[styles.legendTitle, { color: p.textPrimary }]}>
                What these statuses mean
              </Text>
              <MaterialCommunityIcons
                name={showLegend ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={p.textMuted}
              />
            </View>
            {showLegend ? (
              <View style={styles.legendBody}>
                <Text style={[styles.legendLine, { color: p.textSecondary }]}>
                  • Pending: Needs your review or action.
                </Text>
                <Text style={[styles.legendLine, { color: p.textSecondary }]}>
                  • Confirmed: Explicitly confirmed or completed by you.
                </Text>
                <Text style={[styles.legendLine, { color: p.textSecondary }]}>
                  • Postponed: Intentionally deferred for later.
                </Text>
                <Text style={[styles.legendLine, { color: p.textSecondary }]}>
                  • Scheduled: An active reminder alarm exists.
                </Text>
              </View>
            ) : null}
          </Pressable>

          {/* C. Needs Your Attention (Pending Follow-ups) */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
              Needs Your Attention
            </Text>
            <Text style={[styles.sectionCount, { color: p.textMuted }]}>
              {data.pending_follow_ups.length}
            </Text>
          </View>

          {data.pending_follow_ups.length === 0 ? (
            <SurfaceCard style={styles.emptyCard}>
              <MaterialCommunityIcons name="check-circle-outline" size={20} color={p.success} />
              <Text style={[styles.emptyText, { color: p.textSecondary }]}>
                No pending follow-ups.
              </Text>
            </SurfaceCard>
          ) : (
            data.pending_follow_ups.map((mem) => {
              const sm = statusMeta(mem.follow_up_status || 'pending');
              const stColors = toneColor(sm.tone);
              const isBusy = busyId === mem.id;
              return (
                <SurfaceCard key={mem.id} style={styles.recordCard}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.pillBadge, { backgroundColor: stColors.bg }]}>
                      <Text style={[styles.pillBadgeText, { color: stColors.fg }]}>{sm.label}</Text>
                    </View>
                    <View style={[styles.pillBadge, { backgroundColor: p.surfaceElevated }]}>
                      <Text style={[styles.pillBadgeText, { color: p.textSecondary }]}>
                        {mem.source.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={[styles.timeRight, { color: p.textMuted }]}>
                      {formatDateTime(mem.event_time || mem.created_at)}
                    </Text>
                  </View>

                  <Pressable onPress={() => setDetailMemory(mem)}>
                    <Text style={[styles.recordTitle, { color: p.textPrimary }]}>{mem.title}</Text>
                    <Text style={[styles.recordBody, { color: p.textSecondary }]} numberOfLines={3}>
                      {mem.summary}
                    </Text>
                  </Pressable>

                  <View style={[styles.actionBar, { borderTopColor: p.divider }]}>
                    <Button
                      mode="contained"
                      buttonColor={p.success}
                      textColor="#FFFFFF"
                      compact
                      disabled={isBusy}
                      onPress={() => handleUpdateFollowUp(mem, 'completed')}
                      style={styles.actionBtn}
                    >
                      Mark Done
                    </Button>
                    {mem.follow_up_status === 'postponed' ? (
                      <Button
                        mode="outlined"
                        textColor={p.accent}
                        compact
                        disabled={isBusy}
                        onPress={() => handleUpdateFollowUp(mem, 'pending')}
                        style={[styles.actionBtn, { borderColor: p.glassBorder }]}
                      >
                        Resume
                      </Button>
                    ) : (
                      <Button
                        mode="outlined"
                        textColor={p.warning}
                        compact
                        disabled={isBusy}
                        onPress={() => handleUpdateFollowUp(mem, 'postponed')}
                        style={[styles.actionBtn, { borderColor: p.glassBorder }]}
                      >
                        Postpone
                      </Button>
                    )}
                    <IconButton
                      icon="alarm-plus"
                      size={20}
                      iconColor={p.accentSecondary}
                      disabled={isBusy}
                      onPress={() => handleOpenSetAlarm(mem)}
                    />
                    <IconButton
                      icon="open-in-new"
                      size={18}
                      iconColor={p.textSecondary}
                      disabled={isBusy}
                      onPress={() => setDetailMemory(mem)}
                    />
                  </View>
                </SurfaceCard>
              );
            })
          )}

          {/* D. Confirmed Memories */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Confirmed Memories</Text>
            <Text style={[styles.sectionCount, { color: p.textMuted }]}>
              {data.confirmed_memories.length}
            </Text>
          </View>

          {data.confirmed_memories.length === 0 ? (
            <SurfaceCard style={styles.emptyCard}>
              <MaterialCommunityIcons name="bookmark-outline" size={20} color={p.textMuted} />
              <Text style={[styles.emptyText, { color: p.textSecondary }]}>
                No confirmed memories yet.
              </Text>
            </SurfaceCard>
          ) : (
            data.confirmed_memories.map((mem) => {
              const isBusy = busyId === mem.id;
              return (
                <SurfaceCard key={mem.id} style={styles.recordCard}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.pillBadge, { backgroundColor: p.successSoft }]}>
                      <Text style={[styles.pillBadgeText, { color: p.success }]}>Confirmed</Text>
                    </View>
                    <View style={[styles.pillBadge, { backgroundColor: p.surfaceElevated }]}>
                      <Text style={[styles.pillBadgeText, { color: p.textSecondary }]}>
                        {mem.source.toUpperCase()}
                      </Text>
                    </View>
                    <Text style={[styles.timeRight, { color: p.textMuted }]}>
                      {formatDateTime(mem.created_at)}
                    </Text>
                  </View>

                  <Pressable onPress={() => setDetailMemory(mem)}>
                    <Text style={[styles.recordTitle, { color: p.textPrimary }]}>{mem.title}</Text>
                    <Text style={[styles.recordBody, { color: p.textSecondary }]} numberOfLines={3}>
                      {mem.summary}
                    </Text>
                  </Pressable>

                  <View style={[styles.confirmedFooter, { borderTopColor: p.divider }]}>
                    <Text style={[styles.metaSmall, { color: p.textMuted }]}>
                      {mem.contact_linked_by === 'user_selected'
                        ? 'Linked by you'
                        : 'Auto-linked'}
                    </Text>
                    <View style={styles.rowInline}>
                      <Button
                        mode="text"
                        compact
                        textColor={p.accent}
                        disabled={isBusy}
                        onPress={() => handleUpdateFollowUp(mem, 'reopened')}
                      >
                        Reopen
                      </Button>
                      <Button
                        mode="text"
                        compact
                        textColor={p.textSecondary}
                        onPress={() => setDetailMemory(mem)}
                      >
                        Details
                      </Button>
                    </View>
                  </View>
                </SurfaceCard>
              );
            })
          )}

          {/* E. Scheduled Alarms */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Scheduled Alarms</Text>
            <Text style={[styles.sectionCount, { color: p.textMuted }]}>
              {data.scheduled_alarms.length}
            </Text>
          </View>

          {data.scheduled_alarms.length === 0 ? (
            <SurfaceCard style={styles.emptyCard}>
              <MaterialCommunityIcons name="alarm-off" size={20} color={p.textMuted} />
              <Text style={[styles.emptyText, { color: p.textSecondary }]}>
                No alarms linked to this contact.
              </Text>
            </SurfaceCard>
          ) : (
            data.scheduled_alarms.map((alarm) => {
              const isBusy = busyId === alarm.id;
              return (
                <SurfaceCard key={alarm.id} style={styles.alarmCard}>
                  <View style={styles.alarmRow}>
                    <View style={styles.flex1}>
                      <Text style={[styles.recordTitle, { color: p.textPrimary }]}>
                        {alarm.label}
                      </Text>
                      <Text style={[styles.metaSmall, { color: p.textSecondary }]}>
                        {formatDateTime(alarm.trigger_at)} · {alarm.status.toUpperCase()}
                      </Text>
                    </View>
                    <Switch
                      value={alarm.enabled}
                      disabled={isBusy}
                      onValueChange={(val) => handleToggleAlarm(alarm, val)}
                    />
                    <IconButton
                      icon="delete-outline"
                      size={20}
                      iconColor={p.danger}
                      disabled={isBusy}
                      onPress={() => handleDeleteAlarm(alarm)}
                    />
                  </View>
                </SurfaceCard>
              );
            })
          )}

          {/* F. Activity History */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Activity History</Text>
            <Text style={[styles.sectionCount, { color: p.textMuted }]}>{activityRows.length}</Text>
          </View>

          {activityRows.length === 0 ? (
            <SurfaceCard style={styles.emptyCard}>
              <MaterialCommunityIcons name="timeline-clock-outline" size={20} color={p.textMuted} />
              <Text style={[styles.emptyText, { color: p.textSecondary }]}>
                No recorded activity yet.
              </Text>
            </SurfaceCard>
          ) : (
            <SurfaceCard style={styles.historyCard}>
              {activityRows.map((row, idx) => {
                const tc = toneColor(row.tone);
                const isLast = idx === activityRows.length - 1;
                return (
                  <View key={row.id} style={styles.timelineItem}>
                    <View style={styles.railCol}>
                      <View style={[styles.railDot, { backgroundColor: tc.bg, borderColor: tc.fg }]}>
                        <MaterialCommunityIcons name={row.icon} size={13} color={tc.fg} />
                      </View>
                      {!isLast ? (
                        <View style={[styles.railLine, { backgroundColor: p.divider }]} />
                      ) : null}
                    </View>
                    <View style={styles.timelineContent}>
                      <View style={styles.timelineTop}>
                        <Text style={[styles.timelineLabel, { color: tc.fg }]}>{row.label}</Text>
                        <Text style={[styles.metaSmall, { color: p.textMuted }]}>
                          {formatDateTime(row.timestamp)}
                        </Text>
                      </View>
                      <Text style={[styles.recordBody, { color: p.textPrimary }]}>{row.detail}</Text>
                      {row.source ? (
                        <Text style={[styles.metaSmall, { color: p.textMuted }]}>
                          Source: {row.source.toUpperCase()}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              })}
            </SurfaceCard>
          )}
        </>
      )}

      {/* Compact Action Dialogs */}
      <Portal>
        <Dialog style={dialogStyle} visible={Boolean(detailMemory)} onDismiss={() => setDetailMemory(null)}>
          <Dialog.Title>{detailMemory?.title}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={[styles.metaSmall, { color: p.textSecondary }]}>
              Source: {detailMemory?.source.toUpperCase()} · Status:{' '}
              {statusMeta(detailMemory?.follow_up_status || 'pending').label}
            </Text>
            {detailMemory?.event_time ? (
              <Text style={[styles.metaSmall, { color: p.textSecondary }]}>
                Event time: {formatDateTime(detailMemory.event_time)}
              </Text>
            ) : null}
            <Text style={[styles.metaSmall, { color: p.textMuted }]}>
              Saved: {formatDateTime(detailMemory?.created_at)}
            </Text>
            <Divider style={{ backgroundColor: p.divider }} />
            <Text style={[styles.recordBody, { color: p.textPrimary }]}>
              {detailMemory?.summary}
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            {detailMemory && detailMemory.follow_up_status !== 'completed' ? (
              <Button
                textColor={p.success}
                onPress={() => {
                  const target = detailMemory;
                  setDetailMemory(null);
                  handleUpdateFollowUp(target, 'completed');
                }}
              >
                Mark Done
              </Button>
            ) : null}
            <Button onPress={() => setDetailMemory(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        <ScheduleAlarmDialog
          visible={Boolean(alarmMemory)}
          initialLabel={alarmLabel}
          saving={savingAlarm}
          onDismiss={() => setAlarmMemory(null)}
          onConfirm={handleCreateAlarm}
        />

        <Dialog style={dialogStyle} visible={renameOpen} onDismiss={() => setRenameOpen(false)}>
          <Dialog.Title>Edit Contact Name</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={[styles.metaSmall, { color: p.textSecondary }]}>
              Updates the contact label on all memories currently linked to {displayName}. Original memory text stays unchanged.
            </Text>
            <TextInput
              label="Contact name"
              value={renameValue}
              onChangeText={setRenameValue}
              mode="outlined"
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={mutatingContact} onPress={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              loading={mutatingContact}
              disabled={mutatingContact}
              onPress={handleRenameContact}
            >
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog style={dialogStyle} visible={unlinkOpen} onDismiss={() => setUnlinkOpen(false)}>
          <Dialog.Title>Unlink {displayName}?</Dialog.Title>
          <Dialog.Content>
            <Text style={[styles.recordBody, { color: p.textPrimary }]}>
              This removes the contact link from all associated memories while keeping every memory safely intact in your Memory Vault.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={mutatingContact} onPress={() => setUnlinkOpen(false)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              buttonColor={p.danger}
              loading={mutatingContact}
              disabled={mutatingContact}
              onPress={handleUnlinkContact}
            >
              Unlink
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2600}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topNavRow: { flexDirection: 'row', alignItems: 'center', marginHorizontal: -8 },
  backBtn: { margin: 0 },
  navTitle: { flex: 1, fontSize: 18, fontWeight: '700' },
  heroCard: { padding: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatarCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700' },
  heroInfo: { flex: 1, gap: 4 },
  contactName: { fontSize: 20, fontWeight: '700' },
  designation: { fontSize: 13, fontWeight: '500' },
  assocPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 2,
  },
  assocText: { fontSize: 11, fontWeight: '600' },
  summaryGrid: { flexDirection: 'row', gap: 10 },
  summaryTile: { flex: 1, padding: 12, alignItems: 'center', gap: 4 },
  summaryCount: { fontSize: 22, fontWeight: '700' },
  summaryLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center', lineHeight: 15 },
  legendToggle: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  legendHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  legendTitle: { flex: 1, fontSize: 13, fontWeight: '600' },
  legendBody: { gap: 4, paddingLeft: 2 },
  legendLine: { fontSize: 12, lineHeight: 17 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionCount: { fontSize: 13, fontWeight: '700' },
  emptyCard: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 14 },
  emptyText: { fontSize: 13, flex: 1 },
  recordCard: { gap: 8, padding: 14 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  pillBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  pillBadgeText: { fontSize: 10, fontWeight: '700' },
  timeRight: { marginLeft: 'auto', fontSize: 11 },
  recordTitle: { fontSize: 15, fontWeight: '700', lineHeight: 20 },
  recordBody: { fontSize: 13, lineHeight: 19, marginTop: 2 },
  actionBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    paddingTop: 8,
    marginTop: 4,
  },
  actionBtn: { borderRadius: 10 },
  confirmedFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 6,
    marginTop: 4,
  },
  rowInline: { flexDirection: 'row', alignItems: 'center' },
  metaSmall: { fontSize: 11, lineHeight: 16 },
  alarmCard: { padding: 14 },
  alarmRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex1: { flex: 1, gap: 2 },
  historyCard: { padding: 14, gap: 4 },
  timelineItem: { flexDirection: 'row', gap: 10 },
  railCol: { width: 28, alignItems: 'center' },
  railDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLine: { width: 2, flex: 1, minHeight: 18, marginVertical: 4 },
  timelineContent: { flex: 1, paddingBottom: 14, gap: 2 },
  timelineTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  timelineLabel: { fontSize: 12, fontWeight: '700' },
  dialogContent: { gap: theme.spacing.sm, paddingVertical: 4 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
