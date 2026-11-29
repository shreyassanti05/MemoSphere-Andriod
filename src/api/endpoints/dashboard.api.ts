import { z } from 'zod';
import { axiosClient } from '../axiosClient';

export const DashboardSummarySchema = z.object({
  pending_suggestions: z.number().int().min(0),
  upcoming_alarms: z.number().int().min(0),
  recent_memories_count: z.number().int().min(0),
});
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;

export const BriefingItemSchema = z.object({
  kind: z.string(),
  title: z.string(),
  reason: z.string(),
  target_tab: z.enum(['Alarms', 'Memory', 'Approvals', 'Assistant']),
});
export type BriefingItem = z.infer<typeof BriefingItemSchema>;

export const DailyBriefingSchema = z.object({
  date_label: z.string(),
  summary: z.string(),
  held_count: z.number().int().min(0).optional().default(0),
  items: z.array(BriefingItemSchema),
});
export type DailyBriefing = z.infer<typeof DailyBriefingSchema>;

export const dashboardApi = {
  async getSummary(): Promise<DashboardSummary> {
    const { data } = await axiosClient.get('/dashboard/summary');
    const parsed = DashboardSummarySchema.safeParse(data);
    if (!parsed.success) {
      throw { code: 'INVALID_RESPONSE', message: 'Invalid dashboard summary response.' };
    }
    return parsed.data;
  },

  async getBriefing(timezone: string): Promise<DailyBriefing> {
    const { data } = await axiosClient.get('/dashboard/briefing', {
      params: { timezone },
    });
    const parsed = DailyBriefingSchema.safeParse(data);
    if (!parsed.success) {
      throw { code: 'INVALID_RESPONSE', message: 'Invalid daily briefing response.' };
    }
    return parsed.data;
  },
};
