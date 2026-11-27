import { useQuery } from '@tanstack/react-query';
import { healthApi } from '../api/endpoints/health.api';
import { useAppModeStore } from '../store/useAppModeStore';
import { ApiError } from '../types/contracts';
import { HealthResponse } from '../api/schemas/health.schema';

export type ConnectionStatus = 'connected' | 'connecting' | 'unavailable' | 'preview';

export function useBackendHealth() {
  const previewMode = useAppModeStore((s) => s.previewMode);

  const query = useQuery<HealthResponse, ApiError>({
    queryKey: ['backend-health'],
    queryFn: healthApi.checkHealth,
    enabled: !previewMode,
    retry: 1,
  });

  let status: ConnectionStatus = 'connecting';
  if (previewMode) {
    status = 'preview';
  } else if (query.isPending || query.isFetching) {
    status = 'connecting';
  } else if (query.isError) {
    status = 'unavailable';
  } else if (query.isSuccess) {
    status = 'connected';
  }

  return {
    status,
    data: query.data,
    error: query.error,
    isRefreshing: query.isFetching,
    retry: () => query.refetch(),
  };
}
