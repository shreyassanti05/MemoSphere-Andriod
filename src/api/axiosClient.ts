import axios, { AxiosError } from 'axios';
import { ENV } from '../config/env';
import { ApiError } from '../types/contracts';

/**
 * Shared Axios Client for MemoSphere FastAPI Backend.
 * - Uses baseURL from validated env.ts
 * - Enforces a 10s timeout so hung requests surface clearly on mobile
 * - Normalizes errors into a consistent ApiError shape
 * - Auth token header attachment is reserved below for Day 3+ once auth endpoints are agreed
 */
export const axiosClient = axios.create({
  baseURL: ENV.API_URL,
  timeout: 10_000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Reserved auth hook — wire Expo SecureStore Bearer token here once backend auth is ready
axiosClient.interceptors.request.use((config) => {
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<Partial<ApiError>>) => {
    const isTimeout = error.code === 'ECONNABORTED';
    const isNetwork = !error.response;

    const normalized: ApiError = {
      code:
        error.response?.data?.code ||
        (isTimeout ? 'TIMEOUT' : isNetwork ? 'NETWORK_ERROR' : `HTTP_${error.response?.status}`),
      message:
        error.response?.data?.message ||
        (isTimeout
          ? 'MemoSphere took too long to respond. Please try again.'
          : isNetwork
            ? "Can't connect to MemoSphere. Check your connection and try again."
            : `Backend returned an error (${error.response?.status}).`),
      request_id: error.response?.data?.request_id,
    };

    return Promise.reject(normalized);
  }
);
