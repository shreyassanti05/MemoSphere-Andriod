import { apiClient } from './client';
import { Alarm, AlarmSchema } from '../../types/contracts';
import { z } from 'zod';

export const alarmsApi = {
  async list(): Promise<Alarm[]> {
    const { data } = await apiClient.get('/alarms');
    return z.array(AlarmSchema).parse(data);
  },

  async create(payload: {
    title: string;
    channel: Alarm['channel'];
    event_time: string;
    lead_hours: number;
    contact?: string;
  }): Promise<Alarm> {
    const { data } = await apiClient.post('/alarms', payload);
    return AlarmSchema.parse(data);
  },

  async dismiss(alarmId: string): Promise<void> {
    await apiClient.post(`/alarms/${alarmId}/dismiss`);
  },
};
