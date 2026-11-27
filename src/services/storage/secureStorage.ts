import * as SecureStore from 'expo-secure-store';

/**
 * Secure token storage wrapper using Expo SecureStore.
 * Reserved for access/refresh tokens only (never store secrets in AsyncStorage).
 */
const KEYS = {
  ACCESS_TOKEN: 'memosphere_access_token',
  REFRESH_TOKEN: 'memosphere_refresh_token',
} as const;

export const secureStorage = {
  async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEYS.ACCESS_TOKEN);
    } catch {
      return null;
    }
  },

  async setTokens(accessToken: string, refreshToken: string): Promise<void> {
    await SecureStore.setItemAsync(KEYS.ACCESS_TOKEN, accessToken);
    await SecureStore.setItemAsync(KEYS.REFRESH_TOKEN, refreshToken);
  },

  async clearTokens(): Promise<void> {
    await SecureStore.deleteItemAsync(KEYS.ACCESS_TOKEN);
    await SecureStore.deleteItemAsync(KEYS.REFRESH_TOKEN);
  },
};
