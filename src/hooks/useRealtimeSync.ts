import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { useQueryClient } from '@tanstack/react-query';
import { wsClient, WsConnectionState } from '../api/wsClient';
import { useAuthStore } from '../store/useAuthStore';
import { useAppModeStore } from '../store/useAppModeStore';
import { useAlarmModalStore } from '../store/useAlarmModalStore';

/**
 * Keeps the Android app synchronized with FastAPI WebSocket events and foreground
 * alarm notifications. Automatically refetches backend state on reconnect.
 */
export function useRealtimeSync() {
  const queryClient = useQueryClient();
  const status = useAuthStore((s) => s.status);
  const previewMode = useAppModeStore((s) => s.previewMode);
  const openAlarmModal = useAlarmModalStore((s) => s.openAlarmModal);
  const [wsState, setWsState] = useState<WsConnectionState>(wsClient.getState());

  useEffect(() => {
    const unsubState = wsClient.subscribeState((next) => {
      setWsState(next);
      if (next === 'connected') {
        // Fetch authoritative state on connect / reconnect so no events are missed
        queryClient.invalidateQueries({ queryKey: ['alarms'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      }
    });

    const unsubEvents = wsClient.subscribeEvents((msg) => {
      if (
        msg.type === 'alarm_created' ||
        msg.type === 'alarm_updated' ||
        msg.type === 'alarm_deleted'
      ) {
        queryClient.invalidateQueries({ queryKey: ['alarms'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      } else if (msg.type === 'approval_updated') {
        queryClient.invalidateQueries({ queryKey: ['approvals'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      }
    });

    if (status === 'authenticated' && !previewMode) {
      wsClient.connect();
    } else {
      wsClient.disconnect();
    }

    const appSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active' && status === 'authenticated' && !previewMode) {
        wsClient.connect();
        queryClient.invalidateQueries({ queryKey: ['alarms'] });
      }
    });

    // Show in-app ActiveAlarmModal when a notification arrives in foreground or is tapped
    const notifRecvSub = Notifications.addNotificationReceivedListener((notification) => {
      const data = notification.request.content.data as Record<string, unknown> | undefined;
      openAlarmModal({
        alarmId: String(data?.alarmId || 'alarm'),
        label: String(data?.label || notification.request.content.body || 'MemoSphere Alarm'),
        triggerAt: data?.trigger_at ? String(data.trigger_at) : undefined,
      });
    });

    const notifTapSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      openAlarmModal({
        alarmId: String(data?.alarmId || 'alarm'),
        label: String(data?.label || response.notification.request.content.body || 'MemoSphere Alarm'),
        triggerAt: data?.trigger_at ? String(data.trigger_at) : undefined,
      });
    });

    return () => {
      unsubState();
      unsubEvents();
      appSub.remove();
      notifRecvSub.remove();
      notifTapSub.remove();
      wsClient.disconnect();
    };
  }, [status, previewMode, queryClient, openAlarmModal]);

  return { wsState };
}
