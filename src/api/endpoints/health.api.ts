import { axiosClient } from '../axiosClient';
import { HealthResponse, HealthResponseSchema } from '../schemas/health.schema';

/**
 * Calls the shared FastAPI backend health endpoint (`GET /health`)
 * and validates the payload with Zod so malformed responses never crash the app.
 */
export const healthApi = {
  async checkHealth(): Promise<HealthResponse> {
    const { data } = await axiosClient.get('/health');
    const parsed = HealthResponseSchema.safeParse(data);
    if (!parsed.success) {
      throw {
        code: 'INVALID_RESPONSE',
        message: 'Backend health response did not match the expected format.',
      };
    }
    return parsed.data;
  },
};
