/**
 * Centralized non-sensitive constants and SecureStore key names.
 * Never store actual token values or API secrets here.
 */
export const SECURE_STORAGE_KEYS = {
  ACCESS_TOKEN: 'memosphere_access_token',
  REFRESH_TOKEN: 'memosphere_refresh_token',
} as const;

export const MEETING_LEAD_HOUR_OPTIONS = [1, 2, 5, 6, 12, 24] as const;
export const MISSED_CALL_DAY_OPTIONS = [1, 2, 3, 5, 7] as const;
export const RETENTION_DAY_OPTIONS = [
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
  { label: 'Keep until deleted', value: 0 },
] as const;
