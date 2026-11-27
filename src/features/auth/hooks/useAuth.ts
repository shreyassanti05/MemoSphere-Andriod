import { useCallback, useState } from 'react';
import { authApi } from '../../../api/endpoints/auth.api';
import { secureStorage } from '../../../services/secureStorage';
import { useAuthStore } from '../../../store/useAuthStore';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { createPreviewUser } from '../auth.mock';
import { ApiError } from '../../../types/contracts';

export function useAuth() {
  const {
    status,
    user,
    hydrated,
    isPreviewSession,
    setAuthenticated,
    setUnauthenticated,
    updateUser,
  } = useAuthStore();
  const setPreviewMode = useAppModeStore((s) => s.setPreviewMode);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  /**
   * Startup session check:
   * Read saved token from SecureStore -> validate via GET /users/me ->
   * authenticated if valid, clear tokens & show Login if invalid.
   */
  const bootstrapSession = useCallback(async () => {
    const token = await secureStorage.getAccessToken();
    if (!token) {
      setUnauthenticated();
      return;
    }

    try {
      const profile = await authApi.getMe();
      setAuthenticated(profile, false);
    } catch {
      await secureStorage.clearTokens();
      setUnauthenticated();
    }
  }, [setAuthenticated, setUnauthenticated]);

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setIsSubmitting(true);
      setAuthError(null);
      try {
        const session = await authApi.login({ email: email.trim(), password });
        await secureStorage.saveTokens(session.access_token, session.refresh_token);
        const profile = session.user ?? (await authApi.getMe());
        setPreviewMode(false);
        setAuthenticated(profile, false);
        return true;
      } catch (err) {
        const apiErr = err as ApiError;
        setAuthError(apiErr?.message || 'Sign in failed. Please check your credentials.');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [setAuthenticated, setPreviewMode]
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string): Promise<boolean> => {
      setIsSubmitting(true);
      setAuthError(null);
      try {
        const session = await authApi.register({
          full_name: fullName.trim(),
          email: email.trim(),
          password,
        });
        await secureStorage.saveTokens(session.access_token, session.refresh_token);
        const profile = session.user ?? (await authApi.getMe());
        setPreviewMode(false);
        setAuthenticated(profile, false);
        return true;
      } catch (err) {
        const apiErr = err as ApiError;
        setAuthError(apiErr?.message || 'Registration failed. Please try again.');
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [setAuthenticated, setPreviewMode]
  );

  const enterPreviewSession = useCallback(
    (email: string) => {
      setAuthError(null);
      setPreviewMode(true);
      setAuthenticated(createPreviewUser(email), true);
    },
    [setAuthenticated, setPreviewMode]
  );

  const logout = useCallback(async () => {
    setIsSubmitting(true);
    try {
      if (!isPreviewSession) {
        await authApi.logout().catch(() => {});
      }
    } finally {
      await secureStorage.clearTokens();
      setUnauthenticated();
      setIsSubmitting(false);
    }
  }, [isPreviewSession, setUnauthenticated]);

  return {
    status,
    user,
    hydrated,
    isPreviewSession,
    isSubmitting,
    authError,
    clearAuthError: () => setAuthError(null),
    bootstrapSession,
    login,
    register,
    enterPreviewSession,
    logout,
    updateUser,
  };
}
