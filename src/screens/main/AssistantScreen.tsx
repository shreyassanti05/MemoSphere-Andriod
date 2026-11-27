import React, { useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Chip, IconButton, Text, TextInput } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { EmptyState } from '../../components/common/EmptyState';
import { useAssistantChat } from '../../features/assistant/hooks/useAssistantChat';
import { theme } from '../../theme';

const QUICK_PROMPTS = [
  'What are my pending approvals?',
  'What alarms do I have upcoming?',
  'Summarize my saved memories',
];

export function AssistantScreen() {
  const [input, setInput] = useState('');
  const listRef = useRef<FlatList>(null);
  const {
    messages,
    poweredBy,
    isPreviewMode,
    isSending,
    errorMessage,
    canRetry,
    sendMessage,
    retryLast,
    startNewConversation,
  } = useAssistantChat();

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || isSending) return;
    if (!customText) setInput('');
    await sendMessage(text);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <ScreenContainer scrollable={false} style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.screenTitle}>Assistant</Text>
          <Text style={styles.screenSubtitle}>
            {isPreviewMode
              ? 'Preview mode — exit preview to use live AI'
              : poweredBy === 'gemini'
                ? 'Powered by Gemini + your Unified Memory'
                : 'Connected to MemoSphere FastAPI'}
          </Text>
        </View>
        {messages.length > 0 ? (
          <Button mode="text" compact disabled={isSending} onPress={startNewConversation}>
            New Chat
          </Button>
        ) : undefined}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="robot-outline"
              title="Ask MemoSphere anything"
              subtitle="Grounded in your real Memories, Alarms, and Pending Approvals."
            />
            <View style={styles.promptsWrap}>
              {QUICK_PROMPTS.map((q) => (
                <Chip key={q} compact onPress={() => handleSend(q)}>
                  {q}
                </Chip>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isUser = item.role === 'user';
          return (
            <View
              style={[
                styles.bubble,
                isUser ? styles.userBubble : styles.assistantBubble,
              ]}
            >
              <Text style={isUser ? styles.userText : styles.assistantText}>
                {item.content}
              </Text>
            </View>
          );
        }}
        ListFooterComponent={
          isSending ? (
            <View style={styles.thinkingRow}>
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={styles.thinkingText}>MemoSphere is thinking...</Text>
            </View>
          ) : undefined
        }
      />

      {errorMessage ? (
        <View style={styles.errorBar}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          {canRetry ? (
            <Button mode="contained-tonal" compact onPress={retryLast}>
              Retry
            </Button>
          ) : undefined}
        </View>
      ) : undefined}

      <View style={styles.inputRow}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask about meetings, memories, alarms..."
          mode="outlined"
          disabled={isSending}
          style={styles.textInput}
          onSubmitEditing={() => handleSend()}
          returnKeyType="send"
        />
        <IconButton
          icon="send"
          mode="contained"
          containerColor={theme.colors.primary}
          iconColor="#FFFFFF"
          size={22}
          onPress={() => handleSend()}
          disabled={isSending || !input.trim()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  screenTitle: {
    ...theme.typography.titleLarge,
  },
  screenSubtitle: {
    ...theme.typography.caption,
  },
  listContent: {
    flexGrow: 1,
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  emptyWrap: {
    alignItems: 'center',
  },
  promptsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.lg,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: theme.colors.primary,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.surfaceSolid,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  userText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
  assistantText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    lineHeight: 20,
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  thinkingText: {
    ...theme.typography.caption,
  },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.dangerSoft,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.xs,
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.danger,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.xs,
  },
  textInput: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSolid,
  },
});
