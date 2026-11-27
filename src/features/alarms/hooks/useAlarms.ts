import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { alarmsApi } from '../../../api/endpoints/alarms.api';
import { AlarmItem, AlarmStatus, RepeatRule } from '../../../api/schemas/alarm.schema';
import { syncAlarmNotifications } from '../../../services/notifications';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useAlarms() {
  const queryClient = useQueryClient();
  const previewMode = useAppModeStore((s) => s.previewMode);

  const listQuery = useQuery<AlarmItem[], ApiError>({
    queryKey: ['alarms'],
    queryFn: alarmsApi.getAlarms,
    enabled: !previewMode,
  });

  // Sync local Android notifications whenever backend alarms change
  useEffect(() => {
    if (!previewMode && listQuery.data) {
      syncAlarmNotifications(listQuery.data).catch(() => {});
    }
  }, [previewMode, listQuery.data]);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['alarms'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  const createMutation = useMutation<
    AlarmItem,
    ApiError,
    { label: string; trigger_at: string; repeat_rule: RepeatRule; enabled?: boolean }
  >({
    mutationFn: (payload) => alarmsApi.createAlarm(payload),
    onSuccess: invalidate,
  });

  const updateMutation = useMutation<
    AlarmItem,
    ApiError,
    {
      id: string;
      label?: string;
      trigger_at?: string;
      repeat_rule?: RepeatRule;
      enabled?: boolean;
      status?: AlarmStatus;
    }
  >({
    mutationFn: ({ id, ...rest }) => alarmsApi.updateAlarm(id, rest),
    onSuccess: invalidate,
  });

  const deleteMutation = useMutation<void, ApiError, string>({
    mutationFn: (id) => alarmsApi.deleteAlarm(id),
    onSuccess: invalidate,
  });

  const busyAlarmId =
    (updateMutation.isPending ? updateMutation.variables?.id : null) ||
    (deleteMutation.isPending ? deleteMutation.variables : null);

  return {
    alarms: previewMode ? [] : listQuery.data ?? [],
    isPreviewMode: previewMode,
    isLoading: !previewMode && listQuery.isPending,
    isError: !previewMode && listQuery.isError,
    error: listQuery.error,
    refetch: listQuery.refetch,
    createAlarm: createMutation.mutateAsync,
    isCreating: createMutation.isPending,
    updateAlarm: updateMutation.mutateAsync,
    deleteAlarm: deleteMutation.mutateAsync,
    busyAlarmId,
  };
}
