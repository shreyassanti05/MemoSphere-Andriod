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
});
export type UserSettings = z.infer<typeof UserSettingsSchema>;
