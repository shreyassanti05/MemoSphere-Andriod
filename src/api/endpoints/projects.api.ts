import { axiosClient } from '../axiosClient';
import { LifeArea, MemoryItem } from '../schemas/memory.schema';
import { AlarmItem } from '../schemas/alarm.schema';

export interface AreaSummary {
  area: LifeArea;
  pending: number;
  completed: number;
  total: number;
}

export interface ProjectSummary {
  id: string;
  name: string;
  area: LifeArea;
  description?: string | null;
  pending_follow_ups: number;
  completed_memories: number;
  total_memories: number;
  scheduled_alarms: number;
  created_at: string;
}

export interface ProjectOverviewResponse {
  project: {
    id: string;
    name: string;
    area: LifeArea;
    description?: string | null;
    created_at: string;
  };
  pending_follow_ups: MemoryItem[];
  completed_memories: MemoryItem[];
  scheduled_alarms: AlarmItem[];
}

export interface WeeklyReviewResponse {
  week_range: string;
  timezone: string;
  counts: {
    completed: number;
    pending: number;
    saved_this_week: number;
    alarms_next_week: number;
  };
  completed_items: MemoryItem[];
  pending_items: MemoryItem[];
  recent_memories: MemoryItem[];
  suggested_priorities: Array<{
    id: string;
    title: string;
    reason: string;
    kind: string;
  }>;
}

export interface RememberCaptureResponse {
  status: 'saved_memory' | 'created_reminder' | 'needs_confirmation';
  message: string;
  memory?: MemoryItem;
  alarm?: AlarmItem;
  parsed?: {
    ok: boolean;
    label?: string;
    trigger_at_utc?: string;
    local_display?: string;
    ambiguous?: boolean;
    note?: string;
    conflicts?: Array<{ id: string; label: string; trigger_at: string }>;
  };
}

export const projectsApi = {
  async listProjectsAndAreas(): Promise<{ areas: AreaSummary[]; projects: ProjectSummary[] }> {
    const { data } = await axiosClient.get('/projects');
    return data;
  },

  async createProject(payload: {
    name: string;
    area: LifeArea;
    description?: string;
  }): Promise<ProjectSummary> {
    const { data } = await axiosClient.post('/projects', payload);
    return data as ProjectSummary;
  },

  async getProjectOverview(projectId: string): Promise<ProjectOverviewResponse> {
    const { data } = await axiosClient.get(`/projects/${projectId}/overview`);
    return data as ProjectOverviewResponse;
  },

  async deleteProject(projectId: string): Promise<void> {
    await axiosClient.delete(`/projects/${projectId}`);
  },

  async getWeeklyReview(): Promise<WeeklyReviewResponse> {
    const { data } = await axiosClient.get('/review/weekly');
    return data as WeeklyReviewResponse;
  },

  async rememberCapture(payload: {
    text: string;
    action: 'save_memory' | 'create_reminder' | 'add_to_project';
    title?: string;
    life_area?: LifeArea;
    project_id?: string | null;
    contact?: string;
    source?: string;
    reminder_phrase?: string;
    confirm_trigger_at?: string;
  }): Promise<RememberCaptureResponse> {
    const { data } = await axiosClient.post('/capture/remember', payload);
    return data as RememberCaptureResponse;
  },
};
