import { z } from 'zod';

export const RepeatRuleSchema = z.enum(['none', 'daily', 'weekdays', 'weekly']);
export type RepeatRule = z.infer<typeof RepeatRuleSchema>;

export const AlarmStatusSchema = z.enum([
  'scheduled',
  'due',
  'snoozed',
  'completed',
  'dismissed',
]);
export type AlarmStatus = z.infer<typeof AlarmStatusSchema>;

export const AlarmItemSchema = z.object({
  id: z.string(),
  label: z.string(),
  channel: z.string().default('manual'),
  contact: z.string().nullable().optional(),
  trigger_at: z.string(),
  lead_hours: z.number().int().min(0).default(0),
  repeat_rule: RepeatRuleSchema.default('none'),
  enabled: z.boolean().default(true),
  status: AlarmStatusSchema.default('scheduled'),
  created_at: z.string(),
  updated_at: z.string().optional(),
});

export type AlarmItem = z.infer<typeof AlarmItemSchema>;
export const AlarmListSchema = z.array(AlarmItemSchema);
