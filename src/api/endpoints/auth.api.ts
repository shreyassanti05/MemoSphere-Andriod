import { axiosClient } from '../axiosClient';
import {
  AuthSessionResponse,
  AuthSessionResponseSchema,
  UserProfile,
  UserProfileSchema,
  UserSettings,
  UserSettingsSchema,
} from '../schemas/auth.schema';

/**
 * Backend Authentication, Profile & Settings API module.
 * Align exact route paths with your friend's FastAPI backend if any differ.
 */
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
};
