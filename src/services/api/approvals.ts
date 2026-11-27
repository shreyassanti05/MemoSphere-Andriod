import { apiClient } from './client';
import {
  ApprovalDecisionRequest,
  ApprovalDecisionResponse,
  ApprovalDecisionResponseSchema,
  Suggestion,
  SuggestionSchema,
} from '../../types/contracts';
import { z } from 'zod';

export const approvalsApi = {
  async listPending(): Promise<Suggestion[]> {
    const { data } = await apiClient.get('/approvals/pending');
    return z.array(SuggestionSchema).parse(data);
  },

  async decide(
    suggestionId: string,
    payload: ApprovalDecisionRequest
  ): Promise<ApprovalDecisionResponse> {
    const { data } = await apiClient.post(`/approvals/${suggestionId}/decision`, payload);
    return ApprovalDecisionResponseSchema.parse(data);
  },
};
