import { z } from 'zod';
import { SuggestedActionSchema } from './approval.schema';

export const DetectionGroupSchema = z.object({
  id: z.string(),
  source: z.string(),
  summary: z.string(),
  contact: z.string().nullable().optional(),
  classification_reason: z.string().nullable().optional(),
  pipeline_path: z.string().nullable().optional(),
  has_extracted_text: z.boolean().optional(),
  is_test_data: z.boolean().optional().default(false),
  detected_at: z.string(),
  suggested_actions: z.array(SuggestedActionSchema),
});

export type DetectionGroup = z.infer<typeof DetectionGroupSchema>;
export const DetectionGroupListSchema = z.array(DetectionGroupSchema);
