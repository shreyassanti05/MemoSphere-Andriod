import { apiClient } from './client';
import { AssistantMessage, AssistantMessageSchema } from '../../types/contracts';

export const assistantApi = {
  async sendMessage(prompt: string): Promise<AssistantMessage> {
    const { data } = await apiClient.post('/assistant/chat', { prompt });
    return AssistantMessageSchema.parse(data);
  },
};
