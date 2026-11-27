import { axiosClient } from '../axiosClient';
import {
  AlarmItem,
  AlarmItemSchema,
  AlarmListSchema,
  AlarmStatus,
  RepeatRule,
} from '../schemas/alarm.schema';

function parseOrThrow<T>(result: { success: boolean; data?: T }, fallbackMsg: string): T {
  if (!result.success) {
    throw { code: 'INVALID_RESPONSE', message: fallbackMsg };
  }
  return result.data as T;
}

export const alarmsApi = {
  async getAlarms(): Promise<AlarmItem[]> {
    const { data } = await axiosClient.get('/alarms');
    return parseOrThrow(
      AlarmListSchema.safeParse(data),
      'Alarms response did not match the expected format.'
    );
  },

  async createAlarm(payload: {
    label: string;
    trigger_at: string;
    repeat_rule: RepeatRule;
    enabled?: boolean;
    channel?: string;
    lead_hours?: number;
  }): Promise<AlarmItem> {
    const { data } = await axiosClient.post('/alarms', payload);
    return parseOrThrow(
      AlarmItemSchema.safeParse(data),
      'Created alarm response did not match the expected format.'
    );
  },

  async updateAlarm(
    alarmId: string,
    payload: {
      label?: string;
      trigger_at?: string;
      repeat_rule?: RepeatRule;
      enabled?: boolean;
      status?: AlarmStatus;
    }
  ): Promise<AlarmItem> {
    const { data } = await axiosClient.patch(`/alarms/${alarmId}`, payload);
    return parseOrThrow(
      AlarmItemSchema.safeParse(data),
      'Updated alarm response did not match the expected format.'
    );
  },

  async deleteAlarm(alarmId: string): Promise<void> {
    await axiosClient.delete(`/alarms/${alarmId}`);
  },
};
