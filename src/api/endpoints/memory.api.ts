import { axiosClient } from '../axiosClient';
import {
  FollowUpStatus,
  LifeArea,
  MemoryItem,
  MemoryItemSchema,
  MemoryListSchema,
} from '../schemas/memory.schema';
import { AlarmItem } from '../schemas/alarm.schema';

export interface ContactSummary {
  contact: string;
  confirmed_memories: number;
  pending_follow_ups: number;
  scheduled_alarms: number;
  linked_by: string;
}

export interface ContactTimelineResponse {
  contact: string;
  confirmed_memories: MemoryItem[];
  pending_follow_ups: MemoryItem[];
  scheduled_alarms: AlarmItem[];
}

export interface MemoryEventHistoryEntry {
  id: string;
  event_stage: string;
  previous_value?: string | null;
  new_value?: string | null;
  reason?: string | null;
  confidence?: number | null;
  created_at: string;
}

export interface MemoryEventHistoryResponse {
  memory_id: string;
  title: string;
  current_status: string;
  current_event_time?: string | null;
  history: MemoryEventHistoryEntry[];
}

function parseOrThrow<T>(result: { success: boolean; data?: T }, fallbackMsg: string): T {
  if (!result.success) {
    throw { code: 'INVALID_RESPONSE', message: fallbackMsg };
  }
  return result.data as T;
}

export const memoryApi = {
  async getMemories(params?: {
    query?: string;
    source?: string;
    follow_up_status?: string;
    life_area?: string;
    project_id?: string;
    contact?: string;
  }): Promise<MemoryItem[]> {
    const queryParams: Record<string, string> = {};
    if (params?.query?.trim()) queryParams.query = params.query.trim();
    if (params?.source && params.source !== 'all') queryParams.source = params.source;
    if (params?.follow_up_status && params.follow_up_status !== 'all') {
      queryParams.follow_up_status = params.follow_up_status;
    }
    if (params?.life_area && params.life_area !== 'all') {
      queryParams.life_area = params.life_area;
    }
    if (params?.project_id?.trim()) queryParams.project_id = params.project_id.trim();
    if (params?.contact?.trim()) queryParams.contact = params.contact.trim();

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

  async getMemoryHistory(memoryId: string): Promise<MemoryEventHistoryResponse> {
    const { data } = await axiosClient.get(`/memories/${memoryId}/history`);
    return data as MemoryEventHistoryResponse;
  },

  async updateMemory(
    memoryId: string,
    payload: {
      title?: string;
      summary?: string;
      contact?: string;
      follow_up_status?: FollowUpStatus;
      depends_on?: string;
      life_area?: LifeArea;
      project_id?: string | null;
    }
  ): Promise<MemoryItem> {
    const { data } = await axiosClient.patch(`/memories/${memoryId}`, payload);
    return parseOrThrow(
      MemoryItemSchema.safeParse(data),
      'Updated memory response did not match the expected format.'
    );
  },

  async updateMemoryContact(memoryId: string, contact: string | null): Promise<MemoryItem> {
    const { data } = await axiosClient.patch(`/memories/${memoryId}/contact`, { contact });
    return parseOrThrow(
      MemoryItemSchema.safeParse(data),
      'Updated contact response did not match the expected format.'
    );
  },

  async getContacts(): Promise<{
    contacts: ContactSummary[];
    search_mode: { mode: string; label: string; semantic_available: boolean };
  }> {
    const { data } = await axiosClient.get('/memories/contacts');
    return data;
  },

  async getContactTimeline(contactName: string): Promise<ContactTimelineResponse> {
    const { data } = await axiosClient.get(
      `/memories/contacts/${encodeURIComponent(contactName)}/timeline`
    );
    return data as ContactTimelineResponse;
  },

  async forgetMemory(memoryId: string): Promise<void> {
    await axiosClient.delete(`/memories/${memoryId}`);
  },
};
