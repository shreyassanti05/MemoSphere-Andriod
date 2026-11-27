import * as SecureStore from 'expo-secure-store';
import { SECURE_STORAGE_KEYS } from '../config/constants';

/**
 * Secure token storage backed by Expo SecureStore (Android Keystore).
 * Tokens must NEVER be stored in AsyncStorage, logs, or EXPO_PUBLIC_ env vars.
 */
export const secureStorage = {
  async saveAccessToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN, token);
  },

  async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN);
    } catch {
      return null;
    }
  },

  async saveRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN, token);
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN);
    } catch {
      return null;
    }
  },

  async saveTokens(accessToken: string, refreshToken?: string | null): Promise<void> {
    await SecureStore.setItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    if (refreshToken) {
      await SecureStore.setItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
  },

  async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(SECURE_STORAGE_KEYS.ACCESS_TOKEN).catch(() => {}),
      SecureStore.deleteItemAsync(SECURE_STORAGE_KEYS.REFRESH_TOKEN).catch(() => {}),
    ]);
  },
};
