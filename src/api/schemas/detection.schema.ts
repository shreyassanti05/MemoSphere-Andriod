import { z } from 'zod';
import { SuggestedActionSchema } from './approval.schema';

export const DetectionOccurrenceSchema = z.object({
  id: z.string(),
  source: z.string(),
  similarity_score: z.number().optional().default(1),
  matched_reason: z.string(),
  detected_at: z.string(),
});
export type DetectionOccurrence = z.infer<typeof DetectionOccurrenceSchema>;

export const DetectionGroupSchema = z.object({
  id: z.string(),
  source: z.string(),
  summary: z.string(),
  contact: z.string().nullable().optional(),
  classification_reason: z.string().nullable().optional(),
  pipeline_path: z.string().nullable().optional(),
  has_extracted_text: z.boolean().optional(),
  occurrence_count: z.number().int().optional(),
  first_seen_at: z.string().nullable().optional(),
  last_seen_at: z.string().nullable().optional(),
  extracted_entities: z.record(z.string(), z.unknown()).nullable().optional(),
  occurrences: z.array(DetectionOccurrenceSchema).optional(),
  is_test_data: z.boolean().optional().default(false),
  detected_at: z.string(),
  suggested_actions: z.array(SuggestedActionSchema),
});

export type DetectionGroup = z.infer<typeof DetectionGroupSchema>;
export const DetectionGroupListSchema = z.array(DetectionGroupSchema);
