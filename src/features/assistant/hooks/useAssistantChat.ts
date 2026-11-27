import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { assistantApi } from '../../../api/endpoints/assistant.api';
import { AssistantChatResponse, ChatMessageItem } from '../../../api/schemas/assistant.schema';
import { createMockAssistantReply } from '../assistant.mock';
import { useAppModeStore } from '../../../store/useAppModeStore';
import { ApiError } from '../../../types/contracts';

export function useAssistantChat() {
  const previewMode = useAppModeStore((s) => s.previewMode);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [poweredBy, setPoweredBy] = useState<string | null>(null);

  const sendMutation = useMutation<
    AssistantChatResponse,
    ApiError,
    { text: string; convId: string | null }
  >({
    mutationFn: ({ text, convId }) =>
      assistantApi.sendMessage({ message: text, conversation_id: convId }),
  });

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sendMutation.isPending) return;

    setErrorMessage(null);
    setLastFailedPrompt(null);

    const userMsg: ChatMessageItem = {
      id: `local-user-${Date.now()}`,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    if (previewMode) {
      setMessages((prev) => [...prev, createMockAssistantReply()]);
      return;
    }

    try {
      const res = await sendMutation.mutateAsync({ text, convId: conversationId });
      setConversationId(res.conversation_id);
      if (res.powered_by) setPoweredBy(res.powered_by);
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          role: 'assistant',
          content: res.reply,
          created_at: res.created_at,
        },
      ]);
    } catch (err) {
      const apiErr = err as ApiError;
      setLastFailedPrompt(text);
      setErrorMessage(apiErr?.message || 'Unable to reach MemoSphere Assistant.');
    }
  };

  const retryLast = async () => {
    if (!lastFailedPrompt || sendMutation.isPending) return;
    const retryText = lastFailedPrompt;
    setErrorMessage(null);
    setLastFailedPrompt(null);
    try {
      const res = await sendMutation.mutateAsync({ text: retryText, convId: conversationId });
      setConversationId(res.conversation_id);
      if (res.powered_by) setPoweredBy(res.powered_by);
      setMessages((prev) => [
        ...prev,
        {
          id: res.message_id,
          role: 'assistant',
          content: res.reply,
          created_at: res.created_at,
        },
      ]);
    } catch (err) {
      const apiErr = err as ApiError;
      setLastFailedPrompt(retryText);
      setErrorMessage(apiErr?.message || 'Retry failed. Check your connection.');
    }
  };

  const startNewConversation = () => {
    if (sendMutation.isPending) return;
    setConversationId(null);
    setMessages([]);
    setErrorMessage(null);
    setLastFailedPrompt(null);
  };

  return {
    messages,
    conversationId,
    poweredBy,
    isPreviewMode: previewMode,
    isSending: sendMutation.isPending,
    errorMessage,
    canRetry: Boolean(lastFailedPrompt),
    sendMessage,
    retryLast,
    startNewConversation,
  };
}
