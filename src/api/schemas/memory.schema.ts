import { z } from 'zod';

export const FollowUpStatusSchema = z.enum([
  'none',
  'pending',
  'completion_suspected',
  'completed',
  'postponed',
  'reopened',
  'cancelled',
]);
export type FollowUpStatus = z.infer<typeof FollowUpStatusSchema>;

export const LifeAreaSchema = z.enum([
  'work',
  'studies',
  'personal',
  'health',
  'family',
  'projects',
]);
export type LifeArea = z.infer<typeof LifeAreaSchema>;

export const MemoryItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  source: z.string(),
  memory_type: z.string(),
  contact: z.string().nullable().optional(),
  contact_linked_by: z.string().nullable().optional(),
  contact_linked_at: z.string().nullable().optional(),
  event_time: z.string().nullable().optional(),
  follow_up_status: FollowUpStatusSchema.optional().default('pending'),
  depends_on: z.string().nullable().optional(),
  life_area: z.string().nullable().optional(),
  project_id: z.string().nullable().optional(),
  embedding_model: z.string().nullable().optional(),
  is_test_data: z.boolean().optional().default(false),
  created_at: z.string(),
  updated_at: z.string().optional(),
});

export type MemoryItem = z.infer<typeof MemoryItemSchema>;
export const MemoryListSchema = z.array(MemoryItemSchema);
