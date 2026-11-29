import { axiosClient } from '../axiosClient';

export interface OcrStatusInfo {
  available: boolean;
  engine: string;
  data_path: string;
  raw_screenshots_retained: boolean;
  user_enabled: boolean;
  max_chars: number;
  note: string;
}

export interface MemorySearchStatusInfo {
  mode: 'semantic_minilm' | 'keyword_relevance_fallback' | string;
  label: string;
  semantic_available: boolean;
  model: string | null;
  note: string;
}

export interface PriorityLearnerStatusInfo {
  active_mode: 'rules' | 'ml';
  sklearn_available: boolean;
  total_feedback: number;
  approved_count: number;
  edited_count: number;
  rejected_count: number;
  min_required_decisions: number;
  min_required_per_class: number;
  ready_to_evaluate: boolean;
  ml_recommended: boolean;
  rules_accuracy: number | null;
  ml_accuracy: number | null;
  summary: string;
}

export interface IntelligenceStatusResponse {
  ocr: OcrStatusInfo;
  memory_search: MemorySearchStatusInfo;
  priority_learner: PriorityLearnerStatusInfo;
}

export const intelligenceApi = {
  async getStatus(): Promise<IntelligenceStatusResponse> {
    const { data } = await axiosClient.get('/intelligence/status');
    return data as IntelligenceStatusResponse;
  },

  async evaluatePriority(): Promise<PriorityLearnerStatusInfo> {
    const { data } = await axiosClient.post('/intelligence/priority/evaluate');
    return data as PriorityLearnerStatusInfo;
  },

  async setPriorityMode(mode: 'rules' | 'ml'): Promise<{
    active_mode: 'rules' | 'ml';
    changed: boolean;
    message: string;
    evaluation: PriorityLearnerStatusInfo;
  }> {
    const { data } = await axiosClient.post('/intelligence/priority/mode', { mode });
    return data;
  },

  async reindexEmbeddings(): Promise<{ updated: number; mode: string; message: string }> {
    const { data } = await axiosClient.post('/memories/reindex-embeddings');
    return data;
  },

  async clearExtractedOcrText(detectionId: string): Promise<void> {
    await axiosClient.delete(`/observer/detections/${detectionId}/extracted-text`);
  },
};
