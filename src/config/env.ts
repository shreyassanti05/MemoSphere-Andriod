import { z } from 'zod';

function deriveWsBase(apiUrl: string): string {
  const clean = apiUrl.trim().replace(/\/+$/, '');
  if (clean.startsWith('https://')) {
    return clean.replace(/^https:\/\//, 'wss://');
  }
  if (clean.startsWith('http://')) {
    return clean.replace(/^http:\/\//, 'ws://');
  }
  return 'ws://10.243.18.120:8000';
}

const envSchema = z.object({
  API_URL: z
    .string()
    .min(1, 'EXPO_PUBLIC_API_URL is required.')
    .url('EXPO_PUBLIC_API_URL must be a valid URL (e.g. https://memosphere-backend.onrender.com).')
    .refine(
      (url) => !url.includes('YOUR_COMPUTER_IP') && !url.includes('REPLACE-WITH-YOUR-RENDER-URL'),
      'Replace the placeholder URL in .env or eas.json with your real backend URL.'
    ),
  WS_URL: z
    .string()
    .min(1, 'EXPO_PUBLIC_WS_URL is required.')
    .refine(
      (url) => url.startsWith('ws://') || url.startsWith('wss://'),
      'EXPO_PUBLIC_WS_URL must start with ws:// or wss://.'
    ),
  USE_MOCK: z.boolean(),
});

const rawApiUrl = (
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

// Automatically derive wss:// or ws:// base URL from API_URL when EXPO_PUBLIC_WS_URL is omitted
const rawWsUrl = (process.env.EXPO_PUBLIC_WS_URL || deriveWsBase(rawApiUrl))
  .trim()
  .replace(/\/ws\/alerts\/?$/, '')
  .replace(/\/+$/, '');

const rawUseMock = (process.env.EXPO_PUBLIC_USE_MOCK || 'false').toLowerCase() === 'true';

const parsed = envSchema.safeParse({
  API_URL: rawApiUrl,
  WS_URL: rawWsUrl,
  USE_MOCK: rawUseMock,
});

export const ENV = {
  API_URL: parsed.success ? parsed.data.API_URL.replace(/\/+$/, '') : rawApiUrl,
  API_BASE_URL: parsed.success ? parsed.data.API_URL.replace(/\/+$/, '') : rawApiUrl,
  WS_URL: parsed.success ? parsed.data.WS_URL : rawWsUrl,
  USE_MOCK: parsed.success ? parsed.data.USE_MOCK : rawUseMock,
  APP_ENV: (rawApiUrl.startsWith('https://') ? 'production' : 'development') as
    | 'development'
    | 'staging'
    | 'production',
  configError: parsed.success
    ? null
    : parsed.error.issues.map((i) => i.message).join(' '),
};
