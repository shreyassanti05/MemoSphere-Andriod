import { axiosClient } from '../axiosClient';
import {
  DetectionGroup,
  DetectionGroupListSchema,
} from '../schemas/detection.schema';
import {
  ApprovalActionResult,
  ApprovalActionResultSchema,
} from '../schemas/approval.schema';

function parseOrThrow<T>(result: { success: boolean; data?: T }, fallbackMsg: string): T {
  if (!result.success) {
    throw { code: 'INVALID_RESPONSE', message: fallbackMsg };
  }
  return result.data as T;
}

export const approvalsApi = {
  async getPendingApprovals(status = 'pending'): Promise<DetectionGroup[]> {
    const { data } = await axiosClient.get('/approvals', { params: { status } });
    return parseOrThrow(
      DetectionGroupListSchema.safeParse(data),
      'Approvals response did not match the expected format.'
    );
  },

  async approveSuggestion(suggestionId: string): Promise<ApprovalActionResult> {
    const { data } = await axiosClient.post(`/approvals/${suggestionId}/approve`);
    return parseOrThrow(
      ApprovalActionResultSchema.safeParse(data),
      'Approval response did not match the expected format.'
    );
  },

  async editSuggestion(
    suggestionId: string,
    payload: { title: string; description: string }
  ): Promise<ApprovalActionResult> {
    const { data } = await axiosClient.patch(`/approvals/${suggestionId}`, payload);
    return parseOrThrow(
      ApprovalActionResultSchema.safeParse(data),
      'Edit suggestion response did not match the expected format.'
    );
  },

  async rejectSuggestion(
    suggestionId: string,
    reason?: string
  ): Promise<ApprovalActionResult> {
    const { data } = await axiosClient.post(`/approvals/${suggestionId}/reject`, {
      reason: reason?.trim() || undefined,
    });
    return parseOrThrow(
      ApprovalActionResultSchema.safeParse(data),
      'Reject suggestion response did not match the expected format.'
    );
  },

  async seedTestData(): Promise<void> {
    await axiosClient.post('/approvals/seed-test-data');
  },
};
