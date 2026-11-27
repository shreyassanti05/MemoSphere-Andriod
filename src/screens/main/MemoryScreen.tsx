import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Button,
  Chip,
  Dialog,
  Portal,
  Searchbar,
  Snackbar,
  Text,
  TextInput,
} from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { MemoryCard } from '../../components/memory/MemoryCard';
import { useMemories } from '../../features/memory/hooks/useMemories';
import { MemoryItem } from '../../api/schemas/memory.schema';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

const SOURCE_FILTERS = ['all', 'email', 'whatsapp', 'call', 'calendar', 'screen'] as const;

export function MemoryScreen() {
  const [searchDraft, setSearchDraft] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<string>('all');

  const [detailTarget, setDetailTarget] = useState<MemoryItem | null>(null);
  const [editTarget, setEditTarget] = useState<MemoryItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [forgetTarget, setForgetTarget] = useState<MemoryItem | null>(null);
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
  } = useMemories({ query: submittedQuery, source: sourceFilter });

  const handleOpenEdit = (mem: MemoryItem) => {
    setEditTarget(mem);
    setEditTitle(mem.title);
    setEditSummary(mem.summary);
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
      setSnackbar('Memory permanently forgotten.');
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
        <Button mode="text" compact icon="refresh" onPress={() => refetch()}>
          Refresh
        </Button>
      </View>
      <Text style={styles.screenSubtitle}>
        Unified cross-channel contacts, commitments, and saved context.
      </Text>

      {/* Submitted search avoids spamming backend on every keystroke */}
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

      {/* Channel Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {SOURCE_FILTERS.map((src) => (
          <Chip
            key={src}
            compact
            selected={sourceFilter === src}
            onPress={() => setSourceFilter(src)}
          >
            {src === 'all' ? 'All' : src.charAt(0).toUpperCase() + src.slice(1)}
          </Chip>
        ))}
      </ScrollView>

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
              submittedQuery || sourceFilter !== 'all'
                ? 'No memories matched your current search or channel filter.'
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
              onEdit={handleOpenEdit}
              onForget={setForgetTarget}
            />
          ))}
        </View>
      )}

      <Portal>
        {/* Memory Detail Dialog */}
        <Dialog visible={Boolean(detailTarget)} onDismiss={() => setDetailTarget(null)}>
          <Dialog.Title>{detailTarget?.title}</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={styles.detailMeta}>
              Source: {detailTarget?.source.toUpperCase()} • Type: {detailTarget?.memory_type}
            </Text>
            {detailTarget?.contact ? (
              <Text style={styles.detailMeta}>Contact: {detailTarget.contact}</Text>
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

        {/* Edit Memory Dialog */}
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

        {/* Forget Confirmation Dialog */}
        <Dialog visible={Boolean(forgetTarget)} onDismiss={() => setForgetTarget(null)}>
          <Dialog.Title>Forget this memory?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.detailSummary}>
              This will permanently delete "{forgetTarget?.title}" from MemoSphere. This cannot be undone.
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
  filterRow: {
    gap: theme.spacing.sm,
    paddingVertical: 2,
  },
  list: {
    gap: theme.spacing.md,
  },
  dialogContent: {
    gap: theme.spacing.sm,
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
