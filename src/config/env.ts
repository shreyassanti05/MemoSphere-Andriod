import { z } from 'zod';

const envSchema = z.object({
  API_BASE_URL: z.string().url().default('http://192.168.1.100:8000/api/v1'),
  WS_URL: z.string().min(1).default('ws://192.168.1.100:8000/ws/alerts'),
  APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
});

const rawEnv = {
  API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.1.100:8000/api/v1',
  WS_URL: process.env.EXPO_PUBLIC_WS_URL || 'ws://192.168.1.100:8000/ws/alerts',
  APP_ENV: (process.env.EXPO_PUBLIC_APP_ENV as 'development' | 'staging' | 'production') || 'development',
};

const parsed = envSchema.safeParse(rawEnv);

export const ENV = parsed.success
  ? parsed.data
  : {
      API_BASE_URL: 'http://192.168.1.100:8000/api/v1',
      WS_URL: 'ws://192.168.1.100:8000/ws/alerts',
      APP_ENV: 'development' as const,
    };
