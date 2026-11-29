import React, { useEffect, useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Chip,
  Dialog,
  Divider,
  Portal,
  Searchbar,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import { useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { MemoryCard } from '../../components/memory/MemoryCard';
import { useMemories } from '../../features/memory/hooks/useMemories';
import { FollowUpStatus, MemoryItem } from '../../api/schemas/memory.schema';
import {
  ContactSummary,
  ContactTimelineResponse,
  memoryApi,
} from '../../api/endpoints/memory.api';
import { alarmsApi } from '../../api/endpoints/alarms.api';
import { assistantApi, SuggestedReply } from '../../api/endpoints/assistant.api';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

const SOURCE_FILTERS = ['all', 'email', 'whatsapp', 'call', 'calendar', 'screen'] as const;
const FOLLOWUP_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending Follow-Ups' },
  { key: 'postponed', label: 'Postponed' },
  { key: 'completed', label: 'Done' },
] as const;

const ALARM_PRESETS = [
  { label: '+5 min', minutes: 5 },
  { label: '+30 min', minutes: 30 },
  { label: '+1 hour', minutes: 60 },
  { label: '+24 hours', minutes: 1440 },
];

export function MemoryScreen() {
  const queryClient = useQueryClient();
  const [searchDraft, setSearchDraft] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [followUpFilter, setFollowUpFilter] = useState<string>('all');

  const [contacts, setContacts] = useState<ContactSummary[]>([]);
  const [searchModeLabel, setSearchModeLabel] = useState<string | null>(null);
  const [timelineTarget, setTimelineTarget] = useState<string | null>(null);
  const [timelineData, setTimelineData] = useState<ContactTimelineResponse | null>(null);
  const [timelineLoading, setTimelineLoading] = useState(false);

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
  } = useMemories({
    query: submittedQuery,
    source: sourceFilter,
    followUpFilter,
  });

  const loadContacts = async () => {
    if (isPreviewMode) return;
    try {
      const res = await memoryApi.getContacts();
      setContacts(res.contacts || []);
      setSearchModeLabel(res.search_mode?.label || null);
    } catch {}
  };

  useEffect(() => {
    loadContacts();
  }, [isPreviewMode, memories.length]);

  const handleOpenContactTimeline = async (contactName: string) => {
    if (isPreviewMode) {
      setSnackbar('Exit Preview Mode to view Contact Timelines.');
      return;
    }
    setTimelineTarget(contactName);
    setTimelineData(null);
    setTimelineLoading(true);
    try {
      const res = await memoryApi.getContactTimeline(contactName);
      setTimelineData(res);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not load contact timeline.');
      setTimelineTarget(null);
    } finally {
      setTimelineLoading(false);
    }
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
      setSnackbar(
        nextStatus === 'completed'
          ? `Marked "${mem.title}" as done.`
          : `Postponed "${mem.title}".`
      );
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not update follow-up status.');
    }
  };

  const handleOpenSetAlarm = (mem: MemoryItem) => {
    setAlarmTarget(mem);
    const defaultLabel = mem.contact
      ? `Reminder: ${mem.title} (${mem.contact})`
      : `Reminder: ${mem.title}`;
    setAlarmLabel(defaultLabel);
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

  const handleConfirmSetAlarm = async () => {
    if (!alarmTarget) return;
    if (isPreviewMode) {
      setAlarmTarget(null);
      setSnackbar('Exit Preview Mode to create real alarms.');
      return;
    }
    const mins = Math.max(1, parseInt(alarmMinutes, 10) || 30);
    const cleanLabel = alarmLabel.trim() || `Reminder: ${alarmTarget.title}`;
    const triggerIso = new Date(Date.now() + mins * 60_000).toISOString();

    setSavingAlarm(true);
    try {
      await alarmsApi.createAlarm({
        label: cleanLabel,
        trigger_at: triggerIso,
        repeat_rule: 'none',
        enabled: true,
        channel: alarmTarget.source,
      });
      queryClient.invalidateQueries({ queryKey: ['alarms'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      queryClient.invalidateQueries({ queryKey: ['daily-briefing'] });
      setAlarmTarget(null);
      setSnackbar(`Alarm set for "${cleanLabel}" in ${mins} min.`);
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
      setSnackbar('Exit Preview Mode to save edits to the real backend.');
      return;
    }
    if (editTitle.trim().length < 2 || editSummary.trim().length < 2) {
      setSnackbar('Title and summary must each be at least 2 characters.');
      return;
    }
    try {
      await updateMemory({
        id: editTarget.id,
        title: editTitle.trim(),
        summary: editSummary.trim(),
      });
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
      setSnackbar('Exit Preview Mode to permanently delete memories on the backend.');
      return;
    }
    try {
      await forgetMemory(forgetTarget.id);
      setForgetTarget(null);
      setSnackbar('Memory permanently forgotten (deleted with redacted audit log).');
    } catch (err) {
      const apiErr = err as ApiError;
      setForgetTarget(null);
      setSnackbar(apiErr?.message || 'Failed to forget memory. Item kept.');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Memory</Text>
        <Button
          mode="text"
          compact
          icon="refresh"
          onPress={() => {
            refetch();
            loadContacts();
          }}
        >
          Refresh
        </Button>
      </View>
      <Text style={styles.screenSubtitle}>
        Smart follow-ups, contacts, and saved commitments.
      </Text>

      <View style={styles.searchRow}>
        <Searchbar
          placeholder="Search memories..."
          value={searchDraft}
          onChangeText={(val) => {
            setSearchDraft(val);
            if (!val.trim()) setSubmittedQuery('');
          }}
          onSubmitEditing={() => setSubmittedQuery(searchDraft)}
          style={styles.searchBar}
        />
        <Button
          mode="contained-tonal"
          compact
          onPress={() => setSubmittedQuery(searchDraft)}
          style={styles.searchBtn}
        >
          Search
        </Button>
      </View>
      {searchModeLabel ? (
        <Text style={styles.searchModeCaption}>Search engine: {searchModeLabel}</Text>
      ) : null}

      {/* Follow-Up Status Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {FOLLOWUP_FILTERS.map((f) => (
          <Chip
            key={f.key}
            compact
            selected={followUpFilter === f.key}
            onPress={() => setFollowUpFilter(f.key)}
          >
            {f.label}
          </Chip>
        ))}
      </ScrollView>

      {/* Source Channel Filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {SOURCE_FILTERS.map((src) => (
          <Chip
            key={src}
            compact
            selected={sourceFilter === src}
            onPress={() => setSourceFilter(src)}
          >
            {src === 'all' ? 'All Sources' : src.charAt(0).toUpperCase() + src.slice(1)}
          </Chip>
        ))}
      </ScrollView>

      {/* Contact Timelines Strip */}
      {contacts.length > 0 ? (
        <View style={styles.contactStripWrap}>
          <Text style={styles.contactStripLabel}>Contact Timelines</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterRow}
          >
            {contacts.map((c) => (
              <Chip
                key={c.contact}
                compact
                icon="account-outline"
                onPress={() => handleOpenContactTimeline(c.contact)}
              >
                {c.contact} ({c.pending_follow_ups + c.confirmed_memories})
              </Chip>
            ))}
          </ScrollView>
        </View>
      ) : null}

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
              onOpenContactTimeline={handleOpenContactTimeline}
              onForget={setForgetTarget}
            />
          ))}
        </View>
      )}

      <Portal>
        {/* Contact Timeline Dialog */}
        <Dialog visible={Boolean(timelineTarget)} onDismiss={() => setTimelineTarget(null)}>
          <Dialog.Title>{timelineTarget}</Dialog.Title>
          <Dialog.ScrollArea style={styles.timelineScroll}>
            <ScrollView contentContainerStyle={styles.dialogContent}>
              {timelineLoading ? (
                <View style={styles.busyRow}>
                  <ActivityIndicator size="small" color={theme.colors.primary} />
                  <Text style={styles.detailMeta}>Loading contact timeline...</Text>
                </View>
              ) : timelineData ? (
                <>
                  <Text style={styles.timelineSection}>
                    Pending Follow-Ups ({timelineData.pending_follow_ups.length})
                  </Text>
                  {timelineData.pending_follow_ups.length === 0 ? (
                    <Text style={styles.detailMeta}>No pending follow-ups.</Text>
                  ) : (
                    timelineData.pending_follow_ups.map((m) => (
                      <View key={m.id} style={styles.replyCard}>
                        <Text style={styles.replyTone}>{m.follow_up_status}</Text>
                        <Text style={styles.detailSummary}>{m.title}</Text>
                        <Text style={styles.detailMeta}>{m.summary}</Text>
                      </View>
                    ))
                  )}

                  <Divider />

                  <Text style={styles.timelineSection}>
                    Confirmed Memories ({timelineData.confirmed_memories.length})
                  </Text>
                  {timelineData.confirmed_memories.length === 0 ? (
                    <Text style={styles.detailMeta}>No completed/confirmed memories yet.</Text>
                  ) : (
                    timelineData.confirmed_memories.map((m) => (
                      <View key={m.id} style={styles.replyCard}>
                        <Text style={styles.detailSummary}>{m.title}</Text>
                        <Text style={styles.detailMeta}>{m.summary}</Text>
                      </View>
                    ))
                  )}

                  <Divider />

                  <Text style={styles.timelineSection}>
                    Scheduled Alarms ({timelineData.scheduled_alarms.length})
                  </Text>
                  {timelineData.scheduled_alarms.length === 0 ? (
                    <Text style={styles.detailMeta}>No alarms linked to this contact.</Text>
                  ) : (
                    timelineData.scheduled_alarms.map((a) => (
                      <View key={a.id} style={styles.replyCard}>
                        <Text style={styles.detailSummary}>{a.label}</Text>
                        <Text style={styles.detailMeta}>
                          {new Date(a.trigger_at).toLocaleString()}
                        </Text>
                      </View>
                    ))
                  )}
                </>
              ) : null}
            </ScrollView>
          </Dialog.ScrollArea>
          <Dialog.Actions>
            <Button onPress={() => setTimelineTarget(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        {/* Reversible Change / Unlink Contact Dialog */}
        <Dialog visible={Boolean(contactEditTarget)} onDismiss={() => setContactEditTarget(null)}>
          <Dialog.Title>Change or Unlink Contact</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={styles.detailMeta}>
              Updates only the contact link — your original memory text stays untouched.
            </Text>
            {contactEditTarget?.contact_linked_by ? (
              <Text style={styles.detailMeta}>
                Current provenance: {contactEditTarget.contact_linked_by.replace('_', ' ')}
              </Text>
            ) : null}
            <TextInput
              label="Contact name"
              value={contactEditValue}
              onChangeText={setContactEditValue}
              mode="outlined"
              disabled={savingContact}
              placeholder="e.g., Ananya Mehta"
            />
          </Dialog.Content>
          <Dialog.Actions>
            {contactEditTarget?.contact ? (
              <Button
                textColor={theme.colors.danger}
                disabled={savingContact}
                onPress={() => handleSaveContactLink(true)}
              >
                Unlink
              </Button>
            ) : null}
            <Button disabled={savingContact} onPress={() => setContactEditTarget(null)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              loading={savingContact}
              disabled={savingContact}
              onPress={() => handleSaveContactLink(false)}
            >
              Save Link
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(replyTarget)} onDismiss={() => setReplyTarget(null)}>
          <Dialog.Title>Suggested Replies</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            {replyLoading ? (
              <View style={styles.busyRow}>
                <ActivityIndicator size="small" color={theme.colors.primary} />
                <Text style={styles.detailMeta}>Drafting smart replies...</Text>
              </View>
            ) : replyError ? (
              <Text style={styles.errorText}>{replyError}</Text>
            ) : (
              replyOptions.map((opt, i) => (
                <View key={`${opt.tone}-${i}`} style={styles.replyCard}>
                  <Text style={styles.replyTone}>{opt.tone}</Text>
                  <Text selectable style={styles.detailSummary}>{opt.text}</Text>
                  <Button
                    mode="contained-tonal"
                    icon="content-copy"
                    compact
                    onPress={() => handleShareReply(opt.text)}
                    style={styles.replyBtn}
                  >
                    Copy / Send to WhatsApp
                  </Button>
                </View>
              ))
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setReplyTarget(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(alarmTarget)} onDismiss={() => setAlarmTarget(null)}>
          <Dialog.Title>Set Alarm for Memory</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Alarm Reminder Text"
              value={alarmLabel}
              onChangeText={setAlarmLabel}
              mode="outlined"
              disabled={savingAlarm}
            />
            <Text style={styles.detailMeta}>Remind me in (minutes from now):</Text>
            <View style={styles.presetRow}>
              {ALARM_PRESETS.map((p) => (
                <Chip
                  key={p.minutes}
                  compact
                  selected={alarmMinutes === String(p.minutes)}
                  onPress={() => setAlarmMinutes(String(p.minutes))}
                >
                  {p.label}
                </Chip>
              ))}
            </View>
            <TextInput
              label="Custom minutes from now"
              value={alarmMinutes}
              onChangeText={setAlarmMinutes}
              keyboardType="number-pad"
              mode="outlined"
              disabled={savingAlarm}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={savingAlarm} onPress={() => setAlarmTarget(null)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              loading={savingAlarm}
              disabled={savingAlarm}
              onPress={handleConfirmSetAlarm}
            >
              Set Alarm
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(detailTarget)} onDismiss={() => setDetailTarget(null)}>
          <Dialog.Title>{detailTarget?.title}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={styles.detailMeta}>
              Source: {detailTarget?.source.toUpperCase()} • Status: {(detailTarget?.follow_up_status || 'pending').toUpperCase()}
            </Text>
            {detailTarget?.contact ? (
              <Text style={styles.detailMeta}>
                Contact: {detailTarget.contact}
                {detailTarget.contact_linked_by ? ` (${detailTarget.contact_linked_by.replace('_', ' ')})` : ''}
              </Text>
            ) : null}
            {detailTarget?.event_time ? (
              <Text style={styles.detailMeta}>Time: {detailTarget.event_time}</Text>
            ) : null}
            <Text style={styles.detailSummary}>{detailTarget?.summary}</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDetailTarget(null)}>Close</Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(editTarget)} onDismiss={() => setEditTarget(null)}>
          <Dialog.Title>Edit Memory</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Title"
              value={editTitle}
              onChangeText={setEditTitle}
              mode="outlined"
              disabled={isUpdating}
            />
            <TextInput
              label="Summary"
              value={editSummary}
              onChangeText={setEditSummary}
              mode="outlined"
              multiline
              numberOfLines={3}
              disabled={isUpdating}
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={isUpdating} onPress={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button mode="contained" loading={isUpdating} disabled={isUpdating} onPress={handleSaveEdit}>
              Save
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={Boolean(forgetTarget)} onDismiss={() => setForgetTarget(null)}>
          <Dialog.Title>Forget this memory?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.detailSummary}>
              This will permanently delete "{forgetTarget?.title}" from MemoSphere without keeping its sensitive content in the audit log.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={isForgetting} onPress={() => setForgetTarget(null)}>
              Cancel
            </Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.danger}
              loading={isForgetting}
              disabled={isForgetting}
              onPress={handleConfirmForget}
            >
              Forget
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2800}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  screenTitle: {
    ...theme.typography.titleLarge,
  },
  screenSubtitle: {
    ...theme.typography.body,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  searchBar: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSolid,
    borderRadius: theme.radius.md,
    elevation: 0,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  searchBtn: {
    borderRadius: theme.radius.md,
  },
  searchModeCaption: {
    ...theme.typography.caption,
    fontSize: 11,
  },
  filterScroll: {
    flexGrow: 0,
    maxHeight: 42,
  },
  filterRow: {
    gap: theme.spacing.sm,
    paddingVertical: 2,
    alignItems: 'center',
  },
  contactStripWrap: {
    gap: 4,
  },
  contactStripLabel: {
    ...theme.typography.caption,
    fontWeight: '700',
  },
  list: {
    gap: theme.spacing.md,
  },
  timelineScroll: {
    maxHeight: 360,
    paddingHorizontal: 0,
  },
  timelineSection: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primary,
    textTransform: 'uppercase',
  },
  dialogContent: {
    gap: theme.spacing.sm,
    paddingVertical: 4,
  },
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
  },
  errorText: {
    fontSize: 13,
    color: theme.colors.danger,
  },
  replyCard: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    gap: 4,
  },
  replyTone: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.primary,
    textTransform: 'uppercase',
  },
  replyBtn: {
    alignSelf: 'flex-start',
    borderRadius: theme.radius.sm,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  detailMeta: {
    ...theme.typography.caption,
    color: theme.colors.textSecondary,
  },
  detailSummary: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
});
