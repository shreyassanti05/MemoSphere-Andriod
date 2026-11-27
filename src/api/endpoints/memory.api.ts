import { axiosClient } from '../axiosClient';
import { MemoryItem, MemoryItemSchema, MemoryListSchema } from '../schemas/memory.schema';

function parseOrThrow<T>(result: { success: boolean; data?: T }, fallbackMsg: string): T {
  if (!result.success) {
    throw { code: 'INVALID_RESPONSE', message: fallbackMsg };
  }
  return result.data as T;
}

export const memoryApi = {
  async getMemories(params?: { query?: string; source?: string }): Promise<MemoryItem[]> {
    const queryParams: Record<string, string> = {};
    if (params?.query?.trim()) queryParams.query = params.query.trim();
    if (params?.source && params.source !== 'all') queryParams.source = params.source;

    const { data } = await axiosClient.get('/memories', { params: queryParams });
    return parseOrThrow(
      MemoryListSchema.safeParse(data),
      'Memory list response did not match the expected format.'
    );
  },

  async searchMemories(query: string, source?: string): Promise<MemoryItem[]> {
    return memoryApi.getMemories({ query, source });
  },

  async getMemory(memoryId: string): Promise<MemoryItem> {
    const { data } = await axiosClient.get(`/memories/${memoryId}`);
    return parseOrThrow(
      MemoryItemSchema.safeParse(data),
      'Memory detail response did not match the expected format.'
    );
  },

  async updateMemory(
    memoryId: string,
    payload: { title?: string; summary?: string; contact?: string }
  ): Promise<MemoryItem> {
    const { data } = await axiosClient.patch(`/memories/${memoryId}`, payload);
    return parseOrThrow(
      MemoryItemSchema.safeParse(data),
      'Updated memory response did not match the expected format.'
    );
  },

  async forgetMemory(memoryId: string): Promise<void> {
    await axiosClient.delete(`/memories/${memoryId}`);
  },
};
