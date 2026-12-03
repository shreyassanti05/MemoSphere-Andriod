import { UserProfile, UserSettings } from '../../api/schemas/auth.schema';

export function createPreviewUser(email: string): UserProfile {
  return {
    id: 'preview-user',
    email: email.trim() || 'preview@memosphere.app',
    full_name: 'MemoSphere Preview User',
    created_at: new Date().toISOString(),
  };
}

export const PREVIEW_DEFAULT_SETTINGS: UserSettings = {
  meeting_lead_hours: 5,
  missed_call_reminder_days: 2,
  screen_observation_enabled: false,
  memory_retention_days: 90,
  timezone: 'Asia/Kolkata',
  quiet_hours_enabled: false,
  quiet_start_hour: 22,
  quiet_end_hour: 7,
  max_daily_suggestions: 10,
  important_only_mode: false,
  paused_until: null,
  ocr_enabled: true,
  ocr_max_chars: 2000,
  priority_mode: 'rules',
  master_pause_enabled: false,
  master_pause_updated_at: null,
};
