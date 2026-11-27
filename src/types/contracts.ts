import { z } from 'zod';

/**
 * Shared MemoSphere API Contracts (Day 1 Alignment File)
 * Share this file with your friend building the desktop app so both clients
 * and the shared FastAPI backend use identical field names and statuses.
 */

// 1. Common API Error Format
export const ApiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  request_id: z.string().optional(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

// 2. User & Authentication Response
export const UserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  full_name: z.string().nullable().optional(),
  created_at: z.string(),
});
export type User = z.infer<typeof UserSchema>;

export const AuthResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.literal('bearer'),
  user: UserSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

// 3. Channels & Suggestion Statuses
export const ChannelSchema = z.enum(['screen', 'email', 'whatsapp', 'call', 'calendar']);
export type Channel = z.infer<typeof ChannelSchema>;

export const SuggestionStatusSchema = z.enum(['pending', 'approved', 'edited', 'rejected', 'dismissed']);
export type SuggestionStatus = z.infer<typeof SuggestionStatusSchema>;

export const SuggestedActionTypeSchema = z.enum([
  'create_alarm',
  'save_memory',
  'create_task',
  'draft_reply',
]);
export type SuggestedActionType = z.infer<typeof SuggestedActionTypeSchema>;

// 4. Suggestion Structure (1 Detection -> N Suggested Actions)
export const SuggestionSchema = z.object({
  id: z.string(),
  detection_id: z.string(),
  channel: ChannelSchema,
  action_type: SuggestedActionTypeSchema,
  title: z.string(),
  summary: z.string(),
  contact: z.string().nullable().optional(),
  status: SuggestionStatusSchema,
  proposed_payload: z.record(z.string(), z.unknown()),
  created_at: z.string(),
});
export type Suggestion = z.infer<typeof SuggestionSchema>;

// 5. Approval Request & Response
export const ApprovalDecisionRequestSchema = z.object({
  decision: z.enum(['approved', 'edited', 'rejected', 'dismissed']),
  edited_payload: z.record(z.string(), z.unknown()).optional(),
});
export type ApprovalDecisionRequest = z.infer<typeof ApprovalDecisionRequestSchema>;

export const ApprovalDecisionResponseSchema = z.object({
  suggestion_id: z.string(),
  status: SuggestionStatusSchema,
  executed_action_id: z.string().nullable().optional(),
  updated_at: z.string(),
});
export type ApprovalDecisionResponse = z.infer<typeof ApprovalDecisionResponseSchema>;

// 6. Alarm Structure
export const AlarmStatusSchema = z.enum(['scheduled', 'due', 'snoozed', 'completed', 'dismissed']);
export type AlarmStatus = z.infer<typeof AlarmStatusSchema>;

export const AlarmSchema = z.object({
  id: z.string(),
  title: z.string(),
  channel: ChannelSchema,
  contact: z.string().nullable().optional(),
  event_time: z.string(),       // ISO-8601 UTC timestamp
  trigger_time: z.string(),     // ISO-8601 UTC timestamp (e.g., 5h before event_time)
  lead_hours: z.number().int().min(0),
  status: AlarmStatusSchema,
  created_at: z.string(),
});
export type Alarm = z.infer<typeof AlarmSchema>;

// 7. Memory Structure
export const MemorySchema = z.object({
  id: z.string(),
  channel: ChannelSchema,
  title: z.string(),
  summary: z.string(),
  contact: z.string().nullable().optional(),
  event_time: z.string().nullable().optional(),
  created_at: z.string(),
});
export type Memory = z.infer<typeof MemorySchema>;

// 8. Assistant Chat Message Structure
export const AssistantMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['user', 'assistant']),
  content: z.string(),
  created_at: z.string(),
});
export type AssistantMessage = z.infer<typeof AssistantMessageSchema>;
