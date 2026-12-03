import { axiosClient } from '../axiosClient';
import {
  AuthSessionResponse,
  AuthSessionResponseSchema,
  UserProfile,
  UserProfileSchema,
  UserSettings,
  UserSettingsSchema,
} from '../schemas/auth.schema';

export interface FocusTestResult {
  decision: 'deliver' | 'hold_for_briefing' | 'suppress' | 'paused';
  reason: string;
  delivered_today: number;
  max_daily_suggestions: number;
}

export interface PrivacySummaryResponse {
  master_pause_enabled: boolean;
  screen_observation_enabled: boolean;
  ocr_enabled: boolean;
  memory_retention_days: number;
  counts: {
    memories: number;
    alarms: number;
    projects: number;
    detections: number;
    timeline_events: number;
    assistant_messages: number;
  };
  disclosures: {
    screen_observation: string;
    local_ocr: string;
    gemini_ai: string;
    data_storage: string;
    deletion_policy: string;
  };
}

export const authApi = {
  async register(payload: {
    email: string;
    password: string;
    full_name?: string;
  }): Promise<AuthSessionResponse> {
    const { data } = await axiosClient.post('/auth/register', payload);
    return AuthSessionResponseSchema.parse(data);
  },

  async login(payload: { email: string; password: string }): Promise<AuthSessionResponse> {
    const { data } = await axiosClient.post('/auth/login', payload);
    return AuthSessionResponseSchema.parse(data);
  },

  async refresh(refreshToken: string): Promise<AuthSessionResponse> {
    const { data } = await axiosClient.post('/auth/refresh', {
      refresh_token: refreshToken,
    });
    return AuthSessionResponseSchema.parse(data);
  },

  async getMe(): Promise<UserProfile> {
    const { data } = await axiosClient.get('/users/me');
    return UserProfileSchema.parse(data);
  },

  async updateMe(payload: { full_name: string }): Promise<UserProfile> {
    const { data } = await axiosClient.patch('/users/me', payload);
    return UserProfileSchema.parse(data);
  },

  async logout(): Promise<void> {
    await axiosClient.post('/auth/logout');
  },

  async getSettings(): Promise<UserSettings> {
    const { data } = await axiosClient.get('/users/me/settings');
    return UserSettingsSchema.parse(data);
  },

  async updateSettings(payload: Partial<UserSettings>): Promise<UserSettings> {
    const { data } = await axiosClient.patch('/users/me/settings', payload);
    return UserSettingsSchema.parse(data);
  },

  async pauseSuggestions(duration: '1h' | 'tomorrow' | 'resume'): Promise<UserSettings> {
    const { data } = await axiosClient.post('/users/me/settings/pause', { duration });
    return UserSettingsSchema.parse(data);
  },

  async toggleMasterPause(paused: boolean): Promise<UserSettings> {
    const { data } = await axiosClient.post('/users/me/settings/pause-all', { paused });
    return UserSettingsSchema.parse(data);
  },

  async testFocusPolicy(sampleType: 'normal' | 'important'): Promise<FocusTestResult> {
    const { data } = await axiosClient.post('/users/me/settings/test-focus', {
      sample_type: sampleType,
    });
    return data as FocusTestResult;
  },

  async getPrivacySummary(): Promise<PrivacySummaryResponse> {
    const { data } = await axiosClient.get('/users/me/privacy');
    return data as PrivacySummaryResponse;
  },

  async exportMyData(): Promise<Record<string, unknown>> {
    const { data } = await axiosClient.get('/users/me/export');
    return data as Record<string, unknown>;
  },

  async deleteMyAccount(password: string, confirmation: string): Promise<{ status: string; message: string }> {
    const { data } = await axiosClient.delete('/users/me', {
      data: { password, confirmation },
    });
    return data;
  },
};
