import { axiosClient } from '../axiosClient';
import {
  AssistantChatResponse,
  AssistantChatResponseSchema,
  ChatMessageItem,
  ChatMessageItemSchema,
} from '../schemas/assistant.schema';
import { z } from 'zod';

const SuggestedReplySchema = z.object({
  tone: z.string(),
  text: z.string(),
});
export type SuggestedReply = z.infer<typeof SuggestedReplySchema>;

export const assistantApi = {
  async sendMessage(payload: {
    message: string;
    conversation_id?: string | null;
  }): Promise<AssistantChatResponse> {
    const body: { message: string; conversation_id?: string } = {
      message: payload.message,
    };
    if (payload.conversation_id) {
      body.conversation_id = payload.conversation_id;
    }
    const { data } = await axiosClient.post('/assistant/chat', body, {
      timeout: 30_000,
    });
    const parsed = AssistantChatResponseSchema.safeParse(data);
    if (!parsed.success) {
      throw { code: 'INVALID_RESPONSE', message: 'Assistant returned an unexpected format.' };
    }
    return parsed.data;
  },

  async getHistory(conversationId?: string): Promise<ChatMessageItem[]> {
    const { data } = await axiosClient.get('/assistant/history', {
      params: conversationId ? { conversation_id: conversationId } : undefined,
    });
    const parsed = z.array(ChatMessageItemSchema).safeParse(data);
    if (!parsed.success) {
      return [];
    }
    return parsed.data;
  },

  async suggestReplies(payload: {
    channel: string;
    title: string;
    summary: string;
    contact?: string | null;
  }): Promise<SuggestedReply[]> {
    const { data } = await axiosClient.post('/assistant/suggest-reply', payload, {
      timeout: 25_000,
    });
    const parsed = z.object({ replies: z.array(SuggestedReplySchema) }).safeParse(data);
    if (!parsed.success) {
      throw { code: 'INVALID_RESPONSE', message: 'Could not parse suggested replies.' };
    }
    return parsed.data.replies;
  },
};
