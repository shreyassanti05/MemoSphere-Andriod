import axios, { AxiosError } from 'axios';
import { ENV } from '../../config/env';
import { secureStorage } from '../storage/secureStorage';
import { ApiError } from '../../types/contracts';

/**
 * Shared Axios instance for communicating with the MemoSphere FastAPI backend.
 * Base URL comes from environment configuration (never hard-coded secrets).
 */
export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Attach Bearer token automatically once real auth is wired in Day 2
apiClient.interceptors.request.use(async (config) => {
  const token = await secureStorage.getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalize API errors into a single predictable shape
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiError>) => {
    const normalizedError: ApiError = {
      code: error.response?.data?.code || (error.code === 'ECONNABORTED' ? 'TIMEOUT' : 'NETWORK_ERROR'),
      message:
        error.response?.data?.message ||
        (error.response
          ? `Server error (${error.response.status})`
          : 'Unable to reach MemoSphere backend. Check your network or API URL.'),
      request_id: error.response?.data?.request_id,
    };
    return Promise.reject(normalizedError);
  }
);
