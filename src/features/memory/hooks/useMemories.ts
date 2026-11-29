import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { memoryApi } from '../../../api/endpoints/memory.api';
import { FollowUpStatus, MemoryItem } from '../../../api/schemas/memory.schema';
import { PREVIEW_MEMORIES } from '../memory.mock';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useMemories(filters: {
  query: string;
  source: string;
  followUpFilter?: string;
}) {
  const queryClient = useQueryClient();
  const previewMode = useAppModeStore((s) => s.previewMode);

  const listQuery = useQuery<MemoryItem[], ApiError>({
    queryKey: ['memories', filters.query, filters.source, filters.followUpFilter || 'all'],
    queryFn: () =>
      memoryApi.getMemories({
        query: filters.query,
        source: filters.source,
        follow_up_status: filters.followUpFilter,
      }),
    enabled: !previewMode,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['memories'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    queryClient.invalidateQueries({ queryKey: ['daily-briefing'] });
  };

  const updateMutation = useMutation<
    MemoryItem,
    ApiError,
    { id: string; title?: string; summary?: string; follow_up_status?: FollowUpStatus }
  >({
    mutationFn: ({ id, ...rest }) => memoryApi.updateMemory(id, rest),
    onSuccess: invalidate,
  });

  const forgetMutation = useMutation<void, ApiError, string>({
    mutationFn: (id) => memoryApi.forgetMemory(id),
    onSuccess: invalidate,
  });

  const previewFiltered = PREVIEW_MEMORIES.filter((m) => {
    const srcOk = filters.source === 'all' || m.source === filters.source;
    const q = filters.query.trim().toLowerCase();
    const qOk =
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.summary.toLowerCase().includes(q) ||
      (m.contact || '').toLowerCase().includes(q);
    return srcOk && qOk;
  });

  return {
    memories: previewMode ? previewFiltered : listQuery.data ?? [],
    isPreviewMode: previewMode,
    isLoading: !previewMode && listQuery.isPending,
    isRefreshing: !previewMode && listQuery.isFetching,
    isError: !previewMode && listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    updateMemory: updateMutation.mutateAsync,
    isUpdating: updateMutation.isPending,
    forgetMemory: forgetMutation.mutateAsync,
    isForgetting: forgetMutation.isPending,
    forgettingId: forgetMutation.isPending ? forgetMutation.variables : null,
  };
}
