import { z } from 'zod';

const envSchema = z.object({
  API_URL: z
    .string()
    .min(1, 'EXPO_PUBLIC_API_URL is required.')
    .url('EXPO_PUBLIC_API_URL must be a valid URL (e.g. http://192.168.1.100:8000).')
    .refine(
      (url) => !url.includes('YOUR_COMPUTER_IP'),
      'Replace YOUR_COMPUTER_IP in .env with your PC LAN IP address.'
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

// Support EXPO_PUBLIC_API_URL (Day 2 standard) and EXPO_PUBLIC_API_BASE_URL (Day 1 fallback)
const rawApiUrl = (
  process.env.EXPO_PUBLIC_API_URL ||
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  ''
).trim();

const rawWsUrl = (process.env.EXPO_PUBLIC_WS_URL || 'ws://192.168.1.100:8000').trim();
const rawUseMock = (process.env.EXPO_PUBLIC_USE_MOCK || 'false').toLowerCase() === 'true';

const parsed = envSchema.safeParse({
  API_URL: rawApiUrl,
  WS_URL: rawWsUrl,
  USE_MOCK: rawUseMock,
});

export const ENV = {
  API_URL: parsed.success ? parsed.data.API_URL.replace(/\/+$/, '') : rawApiUrl,
  // Kept as alias so Day 1 imports stay 100% compatible
  API_BASE_URL: parsed.success ? parsed.data.API_URL.replace(/\/+$/, '') : rawApiUrl,
  WS_URL: parsed.success ? parsed.data.WS_URL : rawWsUrl,
  USE_MOCK: parsed.success ? parsed.data.USE_MOCK : rawUseMock,
  configError: parsed.success
    ? null
    : parsed.error.issues.map((i) => i.message).join(' '),
};
