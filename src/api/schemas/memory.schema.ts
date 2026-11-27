import { z } from 'zod';

export const MemoryItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  source: z.string(),
  memory_type: z.string(),
  contact: z.string().nullable().optional(),
  event_time: z.string().nullable().optional(),
  is_test_data: z.boolean().optional().default(false),
  created_at: z.string(),
  updated_at: z.string().optional(),
});

export type MemoryItem = z.infer<typeof MemoryItemSchema>;

export const MemoryListSchema = z.array(MemoryItemSchema);
