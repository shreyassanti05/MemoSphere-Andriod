import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Chip,
  Dialog,
  Portal,
  Searchbar,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps, useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppStackParamList, MainTabParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { MemoryCard } from '../../components/memory/MemoryCard';
import { ScheduleAlarmDialog } from '../../components/alarms/ScheduleAlarmDialog';
import { useMemories } from '../../features/memory/hooks/useMemories';
import { FollowUpStatus, MemoryItem } from '../../api/schemas/memory.schema';
import { ContactSummary, memoryApi } from '../../api/endpoints/memory.api';
import { alarmsApi } from '../../api/endpoints/alarms.api';
import { assistantApi, SuggestedReply } from '../../api/endpoints/assistant.api';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Memory'>,
  NativeStackScreenProps<AppStackParamList>
>;

const SOURCE_FILTERS = ['all', 'email', 'whatsapp', 'call', 'calendar', 'screen'] as const;
const FOLLOWUP_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'postponed', label: 'Postponed' },
  { key: 'completed', label: 'Confirmed' },
] as const;

const ALARM_PRESETS = [
  { label: '+5 min', minutes: 5 },
  { label: '+30 min', minutes: 30 },
  { label: '+1 hour', minutes: 60 },
  { label: '+24 hours', minutes: 1440 },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function MemoryScreen({ navigation }: Props) {
  const p = useAppPalette();
  const dialogStyle = {
    backgroundColor: p.dialogBg,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: p.dialogBorder,
  };

  const queryClient = useQueryClient();
  const [searchDraft, setSearchDraft] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [followUpFilter, setFollowUpFilter] = useState<string>('all');

  const [contacts, setContacts] = useState<ContactSummary[]>([]);
  const [searchModeLabel, setSearchModeLabel] = useState<string | null>(null);

  const [contactEditTarget, setContactEditTarget] = useState<MemoryItem | null>(null);
  const [contactEditValue, setContactEditValue] = useState('');
  const [savingContact, setSavingContact] = useState(false);

  const [detailTarget, setDetailTarget] = useState<MemoryItem | null>(null);
  const [editTarget, setEditTarget] = useState<MemoryItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [forgetTarget, setForgetTarget] = useState<MemoryItem | null>(null);

  const [alarmTarget, setAlarmTarget] = useState<MemoryItem | null>(null);
  const [alarmLabel, setAlarmLabel] = useState('');
  const [alarmMinutes, setAlarmMinutes] = useState('30');
  const [savingAlarm, setSavingAlarm] = useState(false);

  const [replyTarget, setReplyTarget] = useState<MemoryItem | null>(null);
  const [replyLoading, setReplyLoading] = useState(false);
  const [replyOptions, setReplyOptions] = useState<SuggestedReply[]>([]);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState('');

  const {
    memories,
    isPreviewMode,
    isLoading,
    isError,
    error,
    refetch,
    updateMemory,
    isUpdating,
    forgetMemory,
    isForgetting,
    forgettingId,
  } = useMemories({ query: submittedQuery, source: sourceFilter, followUpFilter });

  const loadContacts = useCallback(async () => {
    if (isPreviewMode) return;
    try {
      const res = await memoryApi.getContacts();
      setContacts(res.contacts || []);
      setSearchModeLabel(res.search_mode?.label || null);
    } catch {}
  }, [isPreviewMode]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts, memories.length]);

  useFocusEffect(
    useCallback(() => {
      if (!isPreviewMode) {
        refetch();
        loadContacts();
      }
    }, [isPreviewMode, refetch, loadContacts])
  );

  const handleOpenContactTimeline = (contactName: string, linkedBy?: string) => {
    if (isPreviewMode) {
      setSnackbar('Exit Preview Mode to view Contact Details.');
      return;
    }
    navigation.navigate('ContactDetails', { contactName, linkedBy });
  };

  const handleOpenEditContact = (mem: MemoryItem) => {
    setContactEditTarget(mem);
    setContactEditValue(mem.contact || '');
  };

  const handleSaveContactLink = async (unlink = false) => {
    if (!contactEditTarget) return;
    if (isPreviewMode) {
      setContactEditTarget(null);
      setSnackbar('Exit Preview Mode to update contact links.');
      return;
    }
    setSavingContact(true);
    try {
      const nextVal = unlink ? null : contactEditValue.trim() || null;
      await memoryApi.updateMemoryContact(contactEditTarget.id, nextVal);
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      await loadContacts();
      setContactEditTarget(null);
      setSnackbar(nextVal ? `Linked to ${nextVal}.` : 'Contact unlinked (memory text unchanged).');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update contact link.');
    } finally {
      setSavingContact(false);
    }
  };

  const handleOpenEdit = (mem: MemoryItem) => {
    setEditTarget(mem);
    setEditTitle(mem.title);
    setEditSummary(mem.summary);
  };

  const handleUpdateFollowUp = async (mem: MemoryItem, nextStatus: FollowUpStatus) => {
    if (isPreviewMode) {
      setSnackbar('Exit Preview Mode to update follow-up status.');
      return;
    }
    try {
      await updateMemory({ id: mem.id, follow_up_status: nextStatus });
      await loadContacts();
      setSnackbar(`Updated "${mem.title}" to ${nextStatus}.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update follow-up status.');
    }
  };

  const handleOpenSetAlarm = (mem: MemoryItem) => {
    setAlarmTarget(mem);
    setAlarmLabel(mem.contact ? `Reminder: ${mem.title} (${mem.contact})` : `Reminder: ${mem.title}`);
    setAlarmMinutes('30');
  };

  const handleOpenSuggestReply = async (mem: MemoryItem) => {
    setReplyTarget(mem);
    setReplyOptions([]);
    setReplyError(null);
    setReplyLoading(true);
    try {
      const replies = await assistantApi.suggestReplies({
        channel: mem.source,
        title: mem.title,
        summary: mem.summary,
        contact: mem.contact,
      });
      setReplyOptions(replies);
    } catch (err) {
      const apiErr = err as ApiError;
      setReplyError(apiErr?.message || 'Could not generate replies right now.');
    } finally {
      setReplyLoading(false);
    }
  };

  const handleShareReply = async (text: string) => {
    try {
      await Share.share({ message: text });
    } catch {}
  };

  const handleConfirmSetAlarm = async (payload: {
    label: string;
    triggerIso: string;
    summaryText: string;
  }) => {
    if (!alarmTarget) return;
    if (isPreviewMode) {
      setAlarmTarget(null);
      setSnackbar('Exit Preview Mode to create real alarms.');
      return;
    }
    setSavingAlarm(true);
    try {
      await alarmsApi.createAlarm({
        label: payload.label,
        trigger_at: payload.triggerIso,
        repeat_rule: 'none',
        enabled: true,
        channel: alarmTarget.source,
      });
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['daily-briefing'] });
      await loadContacts();
      setAlarmTarget(null);
      setSnackbar(`Alarm set for ${payload.summaryText}.`);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not schedule alarm.');
    } finally {
      setSavingAlarm(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    if (isPreviewMode) {
      setEditTarget(null);
      setSnackbar('Exit Preview Mode to save edits.');
      return;
    }
    if (editTitle.trim().length < 2 || editSummary.trim().length < 2) {
      setSnackbar('Title and summary must each be at least 2 characters.');
      return;
    }
    try {
      await updateMemory({ id: editTarget.id, title: editTitle.trim(), summary: editSummary.trim() });
      setEditTarget(null);
      setSnackbar('Memory updated.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Failed to update memory.');
    }
  };

  const handleConfirmForget = async () => {
    if (!forgetTarget) return;
    if (isPreviewMode) {
      setForgetTarget(null);
      setSnackbar('Exit Preview Mode to permanently delete memories.');
      return;
    }
    try {
      await forgetMemory(forgetTarget.id);
      await loadContacts();
      setForgetTarget(null);
      setSnackbar('Memory permanently forgotten (content redacted in audit log).');
    } catch (err) {
      const apiErr = err as ApiError;
      setForgetTarget(null);
      setSnackbar(apiErr?.message || 'Failed to forget memory.');
    }
  };

  const chipStyle = (active: boolean) => ({
    backgroundColor: active ? p.accent : p.surfaceSolid,
    borderColor: active ? p.accent : p.glassBorder,
    borderWidth: 1,
  });
  const chipTextStyle = (active: boolean) => ({
    color: active ? '#FFFFFF' : p.textPrimary,
    fontWeight: '600' as const,
    fontSize: 12,
  });

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={[styles.screenTitle, { color: p.textPrimary }]}>Memory</Text>
        <Button
          mode="text"
          compact
          textColor={p.accent}
          icon="refresh"
          onPress={() => {
            refetch();
            loadContacts();
          }}
        >
          Refresh
        </Button>
      </View>
      <Text style={[styles.screenSubtitle, { color: p.textSecondary }]}>
        Search saved commitments, filter by follow-up status, or inspect any contact timeline.
      </Text>

      <View style={styles.searchRow}>
        <Searchbar
          placeholder="Search memories, people, or topics..."
          placeholderTextColor={p.textMuted}
          inputStyle={{ color: p.textPrimary }}
          iconColor={p.textSecondary}
          value={searchDraft}
          onChangeText={(val) => {
            setSearchDraft(val);
            if (!val.trim()) setSubmittedQuery('');
          }}
          onSubmitEditing={() => setSubmittedQuery(searchDraft)}
          style={[styles.searchBar, { backgroundColor: p.inputBg, borderColor: p.glassBorder }]}
        />
        <Button
          mode="contained"
          buttonColor={p.accent}
          textColor="#FFFFFF"
          compact
          onPress={() => setSubmittedQuery(searchDraft)}
          style={styles.searchBtn}
        >
          Search
        </Button>
      </View>

      {searchModeLabel ? (
        <View style={styles.searchModeRow}>
          <MaterialCommunityIcons name="magnify-scan" size={14} color={p.accentSecondary} />
          <Text style={[styles.searchModeCaption, { color: p.textMuted }]}>
            {searchModeLabel}
          </Text>
        </View>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FOLLOWUP_FILTERS.map((f) => {
          const active = followUpFilter === f.key;
          return (
            <Chip
              key={f.key}
              compact
              selected={active}
              style={chipStyle(active)}
              textStyle={chipTextStyle(active)}
              onPress={() => setFollowUpFilter(f.key)}
            >
              {f.label}
            </Chip>
          );
        })}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {SOURCE_FILTERS.map((src) => {
          const active = sourceFilter === src;
          return (
            <Chip
              key={src}
              compact
              selected={active}
              style={chipStyle(active)}
              textStyle={chipTextStyle(active)}
              onPress={() => setSourceFilter(src)}
            >
              {src === 'all' ? 'All Sources' : src.charAt(0).toUpperCase() + src.slice(1)}
            </Chip>
          );
        })}
      </ScrollView>

      {/* Contact Timelines — Interactive Navigation Cards */}
      {contacts.length > 0 ? (
        <SurfaceCard style={styles.contactsSection}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Contact Timelines</Text>
            <Text style={[styles.sectionCount, { color: p.textMuted }]}>{contacts.length}</Text>
          </View>
          <Text style={[styles.contactDesc, { color: p.textSecondary }]}>
            View important conversations, pending follow-ups and saved information associated with each contact.
          </Text>

          <View style={styles.contactList}>
            {contacts.map((c, idx) => {
              const totalRecords = c.pending_follow_ups + c.confirmed_memories + c.scheduled_alarms;
              return (
                <Pressable
                  key={c.contact}
                  onPress={() => handleOpenContactTimeline(c.contact, c.linked_by)}
                  style={({ pressed }) => [
                    styles.contactRow,
                    {
                      backgroundColor: pressed ? p.accentSoft : p.surfaceElevated,
                      borderColor: p.glassBorder,
                    },
                    idx === contacts.length - 1 ? undefined : { marginBottom: 8 },
                  ]}
                >
                  <View style={[styles.contactAvatar, { backgroundColor: p.accentSoft }]}>
                    <Text style={[styles.contactAvatarText, { color: p.accent }]}>
                      {getInitials(c.contact)}
                    </Text>
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={[styles.contactName, { color: p.textPrimary }]} numberOfLines={1}>
                      {c.contact}
                    </Text>
                    <Text style={[styles.contactMeta, { color: p.textSecondary }]} numberOfLines={1}>
                      {totalRecords} {totalRecords === 1 ? 'record' : 'records'}
                      {c.pending_follow_ups > 0 ? ` · ${c.pending_follow_ups} pending` : ''}
                      {c.scheduled_alarms > 0 ? ` · ${c.scheduled_alarms} alarm${c.scheduled_alarms > 1 ? 's' : ''}` : ''}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={20} color={p.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </SurfaceCard>
      ) : null}

      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Saved Memories</Text>
        <Text style={[styles.sectionCount, { color: p.textMuted }]}>{memories.length}</Text>
      </View>

      {isLoading ? (
        <SurfaceCard>
          <LoadingState message="Loading memories..." />
        </SurfaceCard>
      ) : isError ? (
        <SurfaceCard>
          <ErrorState message={error?.message} onRetry={() => refetch()} />
        </SurfaceCard>
      ) : memories.length === 0 ? (
        <SurfaceCard>
          <EmptyState
            icon="brain"
            title="No memories yet"
            subtitle={
              submittedQuery || sourceFilter !== 'all' || followUpFilter !== 'all'
                ? 'No memories matched your current filters.'
                : 'Approve a suggestion in Approvals to save it into your Unified Memory.'
            }
          />
        </SurfaceCard>
      ) : (
        <View style={styles.list}>
          {memories.map((mem) => (
            <MemoryCard
              key={mem.id}
              memory={mem}
              disabled={forgettingId === mem.id}
              onViewDetails={setDetailTarget}
              onSetAlarm={handleOpenSetAlarm}
              onSuggestReply={handleOpenSuggestReply}
              onUpdateFollowUp={handleUpdateFollowUp}
              onEdit={handleOpenEdit}
              onEditContact={handleOpenEditContact}
              onOpenContactTimeline={(name) =>
                handleOpenContactTimeline(name, mem.contact_linked_by || undefined)
              }
              onForget={setForgetTarget}
            />
          ))}
        </View>
      )}

      <Portal>
        <Dialog style={dialogStyle} visible={Boolean(contactEditTarget)} onDismiss={() => setContactEditTarget(null)}>
          <Dialog.Title>Change or Unlink Contact</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={[styles.detailMeta, { color: p.textSecondary }]}>
              Updates only the contact link — your original memory text stays untouched.
            </Text>
            <TextInput
              label="Contact name"
              value={contactEditValue}
              onChangeText={setContactEditValue}
              mode="outlined"
              disabled={savingContact}
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            {contactEditTarget?.contact ? (
              <Button textColor={p.danger} disabled={savingContact} onPress={() => handleSaveContactLink(true)}>
                Unlink
              </Button>
            ) : null}
            <Button disabled={savingContact} onPress={() => setContactEditTarget(null)}>Cancel</Button>
            <Button mode="contained" loading={savingContact} disabled={savingContact} onPress={() => handleSaveContactLink(false)}>
              Save Link
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog style={dialogStyle} visible={Boolean(replyTarget)} onDismiss={() => setReplyTarget(null)}>
          <Dialog.Title>Suggested Replies</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            {replyLoading ? (
              <View style={styles.busyRow}>
                <ActivityIndicator size="small" color={p.accent} />
                <Text style={[styles.detailMeta, { color: p.textSecondary }]}>Drafting smart replies...</Text>
              </View>
            ) : replyError ? (
              <Text style={{ fontSize: 13, color: p.danger }}>{replyError}</Text>
            ) : (
              replyOptions.map((opt, i) => (
                <View key={`${opt.tone}-${i}`} style={[styles.replyCard, { backgroundColor: p.metricBoxBg }]}>
                  <Text style={[styles.replyTone, { color: p.accent }]}>{opt.tone}</Text>
                  <Text selectable style={[styles.detailSummary, { color: p.textPrimary }]}>{opt.text}</Text>
                  <Button mode="contained-tonal" icon="content-copy" compact onPress={() => handleShareReply(opt.text)} style={styles.replyBtn}>
                    Copy / Send
                  </Button>
                </View>
              ))
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setReplyTarget(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        <ScheduleAlarmDialog
          visible={Boolean(alarmTarget)}
          initialLabel={alarmLabel}
          saving={savingAlarm}
          onDismiss={() => setAlarmTarget(null)}
          onConfirm={handleConfirmSetAlarm}
        />

        <Dialog style={dialogStyle} visible={Boolean(detailTarget)} onDismiss={() => setDetailTarget(null)}>
          <Dialog.Title>{detailTarget?.title}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={[styles.detailMeta, { color: p.textSecondary }]}>
              Source: {detailTarget?.source.toUpperCase()} · Status: {(detailTarget?.follow_up_status || 'pending').toUpperCase()}
            </Text>
            {detailTarget?.contact ? (
              <Text style={[styles.detailMeta, { color: p.textSecondary }]}>Contact: {detailTarget.contact}</Text>
            ) : null}
            {detailTarget?.event_time ? (
              <Text style={[styles.detailMeta, { color: p.textSecondary }]}>Time: {detailTarget.event_time}</Text>
            ) : null}
            <Text style={[styles.detailSummary, { color: p.textPrimary }]}>{detailTarget?.summary}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDetailTarget(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog style={dialogStyle} visible={Boolean(editTarget)} onDismiss={() => setEditTarget(null)}>
          <Dialog.Title>Edit Memory</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Title"
              value={editTitle}
              onChangeText={setEditTitle}
              mode="outlined"
              disabled={isUpdating}
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
            <TextInput
              label="Summary"
              value={editSummary}
              onChangeText={setEditSummary}
              mode="outlined"
              multiline
              numberOfLines={3}
              disabled={isUpdating}
              textColor={p.textPrimary}
              outlineColor={p.dialogBorder}
              activeOutlineColor={p.accent}
              style={{ backgroundColor: p.dialogInputBg }}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={isUpdating} onPress={() => setEditTarget(null)}>Cancel</Button>
            <Button mode="contained" loading={isUpdating} disabled={isUpdating} onPress={handleSaveEdit}>Save</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog style={dialogStyle} visible={Boolean(forgetTarget)} onDismiss={() => setForgetTarget(null)}>
          <Dialog.Title>Forget this memory?</Dialog.Title>
          <Dialog.Content>
            <Text style={[styles.detailSummary, { color: p.textPrimary }]}>
              This will permanently delete "{forgetTarget?.title}" from MemoSphere without keeping its sensitive content in the audit log.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={isForgetting} onPress={() => setForgetTarget(null)}>Cancel</Button>
            <Button mode="contained" buttonColor={p.danger} loading={isForgetting} disabled={isForgetting} onPress={handleConfirmForget}>
              Forget
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Portal>
        <Snackbar
          visible={Boolean(snackbar)}
          onDismiss={() => setSnackbar('')}
          duration={2800}
          wrapperStyle={{ bottom: 92, zIndex: 999 }}
          style={{
            backgroundColor: p.isDark ? '#1B2740' : '#17233B',
            borderRadius: 14,
            borderWidth: 1,
            borderColor: p.dialogBorder,
          }}
        >
          <Text style={{ color: '#F3F6FF', fontSize: 13 }}>{snackbar}</Text>
        </Snackbar>
      </Portal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  screenTitle: { fontSize: 26, fontWeight: '700', letterSpacing: -0.3 },
  screenSubtitle: { fontSize: 13, lineHeight: 19 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  searchBar: { flex: 1, borderRadius: 14, elevation: 0, borderWidth: 1 },
  searchBtn: { borderRadius: 12 },
  searchModeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  searchModeCaption: { fontSize: 11, fontWeight: '500' },
  filterScroll: { flexGrow: 0, maxHeight: 42 },
  filterRow: { gap: theme.spacing.sm, paddingVertical: 2, alignItems: 'center' },
  contactsSection: { gap: 8, padding: 14 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  sectionCount: { fontSize: 12, fontWeight: '700' },
  contactDesc: { fontSize: 12, lineHeight: 17 },
  contactList: { marginTop: 4 },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  contactAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactAvatarText: { fontSize: 13, fontWeight: '700' },
  contactInfo: { flex: 1, gap: 2 },
  contactName: { fontSize: 14, fontWeight: '700' },
  contactMeta: { fontSize: 12 },
  list: { gap: theme.spacing.md },
  dialogContent: { gap: theme.spacing.sm, paddingVertical: 4 },
  busyRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.md },
  replyCard: { padding: theme.spacing.sm, borderRadius: 12, gap: 4 },
  replyTone: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  replyBtn: { alignSelf: 'flex-start', borderRadius: 10 },
  presetRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  detailMeta: { fontSize: 12 },
  detailSummary: { fontSize: 14, lineHeight: 20 },
});
