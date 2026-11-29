import { z } from 'zod';
import { axiosClient } from '../axiosClient';
import {
  AlarmItem,
  AlarmItemSchema,
  AlarmListSchema,
  AlarmStatus,
  RepeatRule,
} from '../schemas/alarm.schema';

export const AlarmConflictSchema = z.object({
  id: z.string(),
  label: z.string(),
  trigger_at: z.string(),
});
export type AlarmConflict = z.infer<typeof AlarmConflictSchema>;

export const NaturalParseResultSchema = z.object({
  label: z.string(),
  trigger_at: z.string().nullable(),
  local_display: z.string().nullable(),
  needs_clarification: z.boolean(),
  clarification_reason: z.string().nullable(),
  conflicts: z.array(AlarmConflictSchema).default([]),
});
export type NaturalParseResult = z.infer<typeof NaturalParseResultSchema>;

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

  async parseNatural(payload: { text: string; timezone: string }): Promise<NaturalParseResult> {
    const { data } = await axiosClient.post('/alarms/parse-natural', payload);
    return parseOrThrow(
      NaturalParseResultSchema.safeParse(data),
      'Natural reminder parser returned an unexpected format.'
    );
  },

  async checkConflicts(triggerAtIso: string): Promise<AlarmConflict[]> {
    const { data } = await axiosClient.post('/alarms/check-conflicts', {
      trigger_at: triggerAtIso,
    });
    const parsed = z.object({ conflicts: z.array(AlarmConflictSchema) }).safeParse(data);
    return parsed.success ? parsed.data.conflicts : [];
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
