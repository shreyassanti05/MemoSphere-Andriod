import { apiClient } from './client';
import { Memory, MemorySchema } from '../../types/contracts';
import { z } from 'zod';

export const memoryApi = {
  async list(query?: string): Promise<Memory[]> {
    const { data } = await apiClient.get('/memories', {
      params: query ? { q: query } : undefined,
    });
    return z.array(MemorySchema).parse(data);
  },

  async remove(memoryId: string): Promise<void> {
    await apiClient.delete(`/memories/${memoryId}`);
  },
};
