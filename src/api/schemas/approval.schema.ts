import { z } from 'zod';

export const ApprovalStatusSchema = z.enum([
  'pending',
  'approved',
  'rejected',
  'executing',
  'completed',
  'failed',
]);
export type ApprovalStatus = z.infer<typeof ApprovalStatusSchema>;

export const SuggestedActionSchema = z.object({
  id: z.string(),
  detection_id: z.string(),
  action_type: z.string(),
  title: z.string(),
  description: z.string(),
  proposed_payload: z.record(z.string(), z.unknown()).default({}),
  edited_payload: z.record(z.string(), z.unknown()).nullable().optional(),
  status: ApprovalStatusSchema,
  delivery_state: z.string().optional().default('delivered'),
  delivery_reason: z.string().nullable().optional(),
  rejection_reason: z.string().nullable().optional(),
  executed_memory_id: z.string().nullable().optional(),
  created_at: z.string(),
  updated_at: z.string().optional(),
});
export type SuggestedAction = z.infer<typeof SuggestedActionSchema>;

export const ApprovalActionResultSchema = z.object({
  suggestion: SuggestedActionSchema,
  message: z.string(),
});
export type ApprovalActionResult = z.infer<typeof ApprovalActionResultSchema>;
