import { z } from 'zod';

export const UserProfileSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  full_name: z.string().nullable().optional(),
  created_at: z.string().optional(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const AuthSessionResponseSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).optional(),
  token_type: z.string().default('bearer'),
  user: UserProfileSchema.optional(),
});
export type AuthSessionResponse = z.infer<typeof AuthSessionResponseSchema>;

export const UserSettingsSchema = z.object({
  meeting_lead_hours: z.number().int().min(1).max(48).default(5),
  missed_call_reminder_days: z.number().int().min(1).max(14).default(2),
  screen_observation_enabled: z.boolean().default(false),
  memory_retention_days: z.number().int().min(0).max(365).default(90),
  timezone: z.string().default('Asia/Kolkata'),
  quiet_hours_enabled: z.boolean().default(false),
  quiet_start_hour: z.number().int().min(0).max(23).default(22),
  quiet_end_hour: z.number().int().min(0).max(23).default(7),
  max_daily_suggestions: z.number().int().min(1).max(100).default(10),
  important_only_mode: z.boolean().default(false),
  paused_until: z.string().nullable().optional(),
  ocr_enabled: z.boolean().default(true),
  ocr_max_chars: z.number().int().min(200).max(10000).default(2000),
  priority_mode: z.enum(['rules', 'ml']).default('rules'),
  master_pause_enabled: z.boolean().default(false),
  master_pause_updated_at: z.string().nullable().optional(),
});
export type UserSettings = z.infer<typeof UserSettingsSchema>;
