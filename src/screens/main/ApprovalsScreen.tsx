import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Dialog, Portal, Snackbar, Text, TextInput } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { LoadingState } from '../../components/common/LoadingState';
import { ErrorState } from '../../components/common/ErrorState';
import { EmptyState } from '../../components/common/EmptyState';
import { DetectionGroupCard } from '../../components/approvals/DetectionGroupCard';
import { useApprovals } from '../../features/approvals/hooks/useApprovals';
import { SuggestedAction } from '../../api/schemas/approval.schema';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

export function ApprovalsScreen() {
  const {
    detections,
    isPreviewMode,
    isLoading,
    isError,
    error,
    refetch,
    approveSuggestion,
    editSuggestion,
    rejectSuggestion,
    seedTestData,
    isSeeding,
    busySuggestionId,
  } = useApprovals();

  const [approveTarget, setApproveTarget] = useState<SuggestedAction | null>(null);
  const [editTarget, setEditTarget] = useState<SuggestedAction | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [rejectTarget, setRejectTarget] = useState<SuggestedAction | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [snackbar, setSnackbar] = useState('');

  const handleConfirmApprove = async () => {
    if (!approveTarget) return;
    if (isPreviewMode) {
      setApproveTarget(null);
      setSnackbar('Exit Preview Mode to submit real approvals to the backend.');
      return;
    }
    const target = approveTarget;
    setApproveTarget(null);
    try {
      const res = await approveSuggestion(target.id);
      setSnackbar(res.message);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Approval failed. Suggestion remains pending.');
    }
  };

  const handleOpenEdit = (action: SuggestedAction) => {
    setEditTarget(action);
    setEditTitle(action.title);
    setEditDescription(action.description);
  };

  const handleSaveEdit = async () => {
    if (!editTarget) return;
    if (isPreviewMode) {
      setEditTarget(null);
      setSnackbar('Exit Preview Mode to save edits to the backend.');
      return;
    }
    if (editTitle.trim().length < 2 || editDescription.trim().length < 2) {
      setSnackbar('Title and details must be at least 2 characters.');
      return;
    }
    const target = editTarget;
    setEditTarget(null);
    try {
      const res = await editSuggestion({
        id: target.id,
        title: editTitle.trim(),
        description: editDescription.trim(),
      });
      setSnackbar(res.message);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not save edit.');
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (isPreviewMode) {
      setRejectTarget(null);
      setSnackbar('Exit Preview Mode to submit rejections to the backend.');
      return;
    }
    const target = rejectTarget;
    const reason = rejectReason;
    setRejectTarget(null);
    setRejectReason('');
    try {
      const res = await rejectSuggestion({ id: target.id, reason });
      setSnackbar(res.message);
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Rejection failed. Suggestion remains pending.');
    }
  };

  const handleSeedTestData = async () => {
    if (isPreviewMode) {
      setSnackbar('Exit Preview Mode to load test records into your SQLite backend.');
      return;
    }
    try {
      await seedTestData();
      setSnackbar('Loaded labelled test detections into your backend.');
    } catch (err) {
      const apiErr = err as ApiError;
      setSnackbar(apiErr?.message || 'Could not load test records.');
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Approvals</Text>
        <Button mode="text" compact icon="refresh" onPress={() => refetch()}>
          Refresh
        </Button>
      </View>
      <Text style={styles.screenSubtitle}>
        Review every suggested action before MemoSphere saves or schedules anything.
      </Text>

      {isLoading ? (
        <SurfaceCard>
          <LoadingState message="Loading pending approvals..." />
        </SurfaceCard>
      ) : isError ? (
        <SurfaceCard>
          <ErrorState message={error?.message} onRetry={() => refetch()} />
        </SurfaceCard>
      ) : detections.length === 0 ? (
        <SurfaceCard style={styles.emptyCard}>
          <EmptyState
            icon="shield-check-outline"
            title="No pending suggestions"
            subtitle="All caught up. When detections arrive, their suggested actions appear here."
          />
          {!isPreviewMode ? (
            <Button
              mode="contained-tonal"
              icon="flask-outline"
              loading={isSeeding}
              disabled={isSeeding}
              onPress={handleSeedTestData}
            >
              Load Labelled Test Detections
            </Button>
          ) : null}
        </SurfaceCard>
      ) : (
        <View style={styles.list}>
          {detections.map((group) => (
            <DetectionGroupCard
              key={group.id}
              group={group}
              busySuggestionId={busySuggestionId}
              onApprove={setApproveTarget}
              onEdit={handleOpenEdit}
              onReject={setRejectTarget}
            />
          ))}
        </View>
      )}

      <Portal>
        {/* Approve Confirmation Dialog */}
        <Dialog visible={Boolean(approveTarget)} onDismiss={() => setApproveTarget(null)}>
          <Dialog.Title>Approve suggested action?</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogBody}>
              Confirm approving "{approveTarget?.title}". No external message or email is sent automatically.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setApproveTarget(null)}>Cancel</Button>
            <Button mode="contained" onPress={handleConfirmApprove}>
              Confirm Approve
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Edit Suggestion Dialog (preserves separate Approve step) */}
        <Dialog visible={Boolean(editTarget)} onDismiss={() => setEditTarget(null)}>
          <Dialog.Title>Edit Suggested Action</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <TextInput
              label="Action Title"
              value={editTitle}
              onChangeText={setEditTitle}
              mode="outlined"
            />
            <TextInput
              label="Proposed Details"
              value={editDescription}
              onChangeText={setEditDescription}
              mode="outlined"
              multiline
              numberOfLines={3}
            />
            <Text style={styles.editNote}>
              Saving updates the pending suggestion. Tap Approve afterward to confirm execution.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setEditTarget(null)}>Cancel</Button>
            <Button mode="contained" onPress={handleSaveEdit}>
              Save Edit
            </Button>
          </Dialog.Actions>
        </Dialog>

        {/* Reject Confirmation Dialog */}
        <Dialog visible={Boolean(rejectTarget)} onDismiss={() => setRejectTarget(null)}>
          <Dialog.Title>Reject suggestion?</Dialog.Title>
          <Dialog.Content style={styles.dialogContent}>
            <Text style={styles.dialogBody}>
              "{rejectTarget?.title}" will be marked rejected and removed from your pending queue.
            </Text>
            <TextInput
              label="Reason (optional)"
              value={rejectReason}
              onChangeText={setRejectReason}
              mode="outlined"
            />
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setRejectTarget(null)}>Cancel</Button>
            <Button
              mode="contained"
              buttonColor={theme.colors.danger}
              onPress={handleConfirmReject}
            >
              Reject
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
  emptyCard: {
    gap: theme.spacing.sm,
  },
  list: {
    gap: theme.spacing.md,
  },
  dialogContent: {
    gap: theme.spacing.sm,
  },
  dialogBody: {
    ...theme.typography.body,
    color: theme.colors.textPrimary,
  },
  editNote: {
    ...theme.typography.caption,
  },
});
