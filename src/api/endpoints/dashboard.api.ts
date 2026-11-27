import { z } from 'zod';
import { axiosClient } from '../axiosClient';

export const DashboardSummarySchema = z.object({
  pending_suggestions: z.number().int().min(0),
  upcoming_alarms: z.number().int().min(0),
  recent_memories_count: z.number().int().min(0),
});

export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;

export const dashboardApi = {
  async getSummary(): Promise<DashboardSummary> {
    const { data } = await axiosClient.get('/dashboard/summary');
    const parsed = DashboardSummarySchema.safeParse(data);
    if (!parsed.success) {
      throw { code: 'INVALID_RESPONSE', message: 'Invalid dashboard summary response.' };
    }
    return parsed.data;
  },
};
