import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ENV } from '../config/env';
import { ApiError } from '../types/contracts';
import { secureStorage } from '../services/secureStorage';
import { useAuthStore } from '../store/useAuthStore';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

/**
 * Shared Axios Client for MemoSphere FastAPI Backend.
 * - Attaches Bearer access token from Expo SecureStore on protected requests
 * - Single-flight 401 refresh lock (prevents concurrent duplicate refresh calls)
 * - Clears tokens and forces unauthenticated state if refresh fails
 */
export const axiosClient = axios.create({
  baseURL: ENV.API_URL,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let refreshInFlight: Promise<string | null> | null = null;

async function attemptTokenRefresh(): Promise<string | null> {
  const refreshToken = await secureStorage.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const response = await axios.post(
      `${ENV.API_URL}/auth/refresh`,
      { refresh_token: refreshToken },
      { timeout: 10_000, headers: { 'Content-Type': 'application/json' } }
    );
    const newAccess = response.data?.access_token;
    const newRefresh = response.data?.refresh_token;
    if (typeof newAccess === 'string' && newAccess.length > 0) {
      await secureStorage.saveTokens(newAccess, newRefresh);
      return newAccess;
    }
    return null;
  } catch {
    return null;
  }
}

axiosClient.interceptors.request.use(async (config) => {
  const token = await secureStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<Partial<ApiError>>) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;
    const isAuthRoute =
      originalRequest?.url?.includes('/auth/login') ||
      originalRequest?.url?.includes('/auth/register') ||
      originalRequest?.url?.includes('/auth/refresh');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthRoute) {
      originalRequest._retry = true;

      if (!refreshInFlight) {
        refreshInFlight = attemptTokenRefresh().finally(() => {
          refreshInFlight = null;
        });
      }

      const freshToken = await refreshInFlight;
      if (freshToken) {
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${freshToken}`;
        }
        return axiosClient(originalRequest);
      }

      await secureStorage.clearTokens();
      useAuthStore.getState().setUnauthenticated();
    }

    const isTimeout = error.code === 'ECONNABORTED';
    const isNetwork = !error.response;

    const normalized: ApiError = {
      code:
        error.response?.data?.code ||
        (isTimeout
          ? 'TIMEOUT'
          : isNetwork
            ? 'NETWORK_ERROR'
            : status === 401
              ? 'UNAUTHORIZED'
              : `HTTP_${status}`),
      message:
        error.response?.data?.message ||
        (isTimeout
          ? 'MemoSphere took too long to respond. Please try again.'
          : isNetwork
            ? "Can't connect to MemoSphere. Check your connection and try again."
            : status === 401
              ? 'Invalid credentials or expired session. Please sign in again.'
              : `Server returned an error (${status}).`),
      request_id: error.response?.data?.request_id,
    };

    return Promise.reject(normalized);
  }
);
