import { AssistantMessage } from '../../types/contracts';

/**
 * Isolated mock responses for Assistant screen (Day 2).
 * Kept strictly separate from src/api/ so real API integration can replace it cleanly.
 */
export function createMockAssistantReply(): AssistantMessage {
  return {
    id: `mock-bot-${Date.now() + 1}`,
    role: 'assistant',
    content: 'Backend connection will be added next.',
    created_at: new Date().toISOString(),
  };
}
