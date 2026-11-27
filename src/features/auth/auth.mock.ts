import { UserProfile, UserSettings } from '../../api/schemas/auth.schema';

/**
 * Strictly isolated Preview Mode adapter for when the FastAPI auth backend is offline.
 * Never treated as real authentication and never writes fake tokens to SecureStore.
 */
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
};
