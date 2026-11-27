import { axiosClient } from '../axiosClient';
import {
  ObserverAnalyzeResponse,
  ObserverAnalyzeResponseSchema,
} from '../schemas/assistant.schema';

export const observerApi = {
  async analyzeCapture(payload: {
    image_base64?: string;
    mime_type?: string;
    text_context?: string;
    source_hint?: string;
  }): Promise<ObserverAnalyzeResponse> {
    const { data } = await axiosClient.post('/observer/analyze', payload, {
      timeout: 35_000,
    });
    const parsed = ObserverAnalyzeResponseSchema.safeParse(data);
    if (!parsed.success) {
      throw {
        code: 'INVALID_RESPONSE',
        message: 'Screen analysis response did not match the expected format.',
      };
    }
    return parsed.data;
  },
};
