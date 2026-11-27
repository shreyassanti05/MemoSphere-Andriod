import { z } from 'zod';
import { DetectionGroupSchema } from './detection.schema';

export const ChatMessageItemSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  created_at: z.string(),
});
export type ChatMessageItem = z.infer<typeof ChatMessageItemSchema>;

export const AssistantChatResponseSchema = z.object({
  reply: z.string(),
  conversation_id: z.string(),
  message_id: z.string(),
  created_at: z.string(),
  powered_by: z.string().optional(),
});
export type AssistantChatResponse = z.infer<typeof AssistantChatResponseSchema>;

export const ObserverAnalyzeResponseSchema = z.object({
  found: z.boolean(),
  detection: DetectionGroupSchema.nullable().optional(),
  message: z.string(),
});
export type ObserverAnalyzeResponse = z.infer<typeof ObserverAnalyzeResponseSchema>;
