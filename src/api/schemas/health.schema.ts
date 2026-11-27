import { z } from 'zod';

/**
 * Agreed Health-Check Contract (Day 2)
 * Coordinate with your friend's FastAPI backend (`GET /health`).
 * Accepts standard shapes like `{ "status": "ok" }` with optional metadata.
 */
export const HealthResponseSchema = z.object({
  status: z.string().min(1),
  service: z.string().optional(),
  version: z.string().optional(),
  timestamp: z.string().optional(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
