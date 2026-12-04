import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { approvalsApi } from '../../../api/endpoints/approvals.api';
import { DetectionGroup } from '../../../api/schemas/detection.schema';
import { ApprovalActionResult } from '../../../api/schemas/approval.schema';
import { PREVIEW_DETECTIONS } from '../approvals.mock';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useApprovals() {
  const queryClient = useQueryClient();
  const previewMode = useAppModeStore((s) => s.previewMode);

  const queueQuery = useQuery<DetectionGroup[], ApiError>({
    queryKey: ['approvals', 'pending'],
    queryFn: () => approvalsApi.getPendingApprovals('pending'),
    enabled: !previewMode,
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['approvals'] });
    queryClient.invalidateQueries({ queryKey: ['memories'] });
    queryClient.invalidateQueries({ queryKey: ['alarms'] });
    queryClient.invalidateQueries({ queryKey: ['daily-briefing'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  // No optimistic updates on sensitive approvals — always wait for backend confirmation
  const approveMutation = useMutation<ApprovalActionResult, ApiError, string>({
    mutationFn: (suggestionId) => approvalsApi.approveSuggestion(suggestionId),
    onSuccess: invalidateAll,
  });

  const editMutation = useMutation<
    ApprovalActionResult,
    ApiError,
    { id: string; title: string; description: string }
  >({
    mutationFn: ({ id, title, description }) =>
      approvalsApi.editSuggestion(id, { title, description }),
    onSuccess: invalidateAll,
  });

  const rejectMutation = useMutation<
    ApprovalActionResult,
    ApiError,
    { id: string; reason?: string }
  >({
    mutationFn: ({ id, reason }) => approvalsApi.rejectSuggestion(id, reason),
    onSuccess: invalidateAll,
  });

  const seedMutation = useMutation<void, ApiError, void>({
    mutationFn: () => approvalsApi.seedTestData(),
    onSuccess: invalidateAll,
  });

  const busySuggestionId =
    (approveMutation.isPending ? approveMutation.variables : null) ||
    (editMutation.isPending ? editMutation.variables?.id : null) ||
    (rejectMutation.isPending ? rejectMutation.variables?.id : null);

  return {
    detections: previewMode ? PREVIEW_DETECTIONS : queueQuery.data ?? [],
    isPreviewMode: previewMode,
    isLoading: !previewMode && queueQuery.isPending,
    isRefreshing: !previewMode && queueQuery.isFetching,
    isError: !previewMode && queueQuery.isError,
    error: queueQuery.error,
    refetch: queueQuery.refetch,
    approveSuggestion: approveMutation.mutateAsync,
    editSuggestion: editMutation.mutateAsync,
    rejectSuggestion: rejectMutation.mutateAsync,
    seedTestData: seedMutation.mutateAsync,
    isSeeding: seedMutation.isPending,
    busySuggestionId,
  };
}
