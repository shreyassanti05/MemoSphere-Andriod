import { z } from 'zod';
import { axiosClient } from '../axiosClient';

export const TimelineEventSchema = z.object({
  id: z.string(),
  stage: z.string(),
  category: z.string(),
  source: z.string(),
  detail: z.string(),
  why_recorded: z.string(),
  flagged_inaccurate: z.boolean().default(false),
  created_at: z.string(),
});
export type TimelineEvent = z.infer<typeof TimelineEventSchema>;

export const TimelinePageSchema = z.object({
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
  has_more: z.boolean(),
  events: z.array(TimelineEventSchema),
});
export type TimelinePage = z.infer<typeof TimelinePageSchema>;

export const timelineApi = {
  async list(params: {
    category?: string;
    limit?: number;
    offset?: number;
  }): Promise<TimelinePage> {
    const { data } = await axiosClient.get('/timeline', { params });
    const parsed = TimelinePageSchema.safeParse(data);
    if (!parsed.success) {
      throw { code: 'INVALID_RESPONSE', message: 'Invalid timeline response format.' };
    }
    return parsed.data;
  },

  async toggleFlag(eventId: string): Promise<{ id: string; flagged_inaccurate: boolean }> {
    const { data } = await axiosClient.patch(`/timeline/${eventId}/flag`);
    return data as { id: string; flagged_inaccurate: boolean };
  },
};
