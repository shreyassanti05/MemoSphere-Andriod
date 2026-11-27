import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { memoryApi } from '../../../api/endpoints/memory.api';
import { MemoryItem } from '../../../api/schemas/memory.schema';
import { PREVIEW_MEMORIES } from '../memory.mock';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useMemories(filters: { query: string; source: string }) {
  const queryClient = useQueryClient();
  const previewMode = useAppModeStore((s) => s.previewMode);

  const listQuery = useQuery<MemoryItem[], ApiError>({
    queryKey: ['memories', filters.query, filters.source],
    queryFn: () => memoryApi.getMemories(filters),
    enabled: !previewMode,
  });

  const updateMutation = useMutation<
    MemoryItem,
    ApiError,
    { id: string; title: string; summary: string }
  >({
    mutationFn: ({ id, title, summary }) =>
      memoryApi.updateMemory(id, { title, summary }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });

  const forgetMutation = useMutation<void, ApiError, string>({
    mutationFn: (id) => memoryApi.forgetMemory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['memories'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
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
