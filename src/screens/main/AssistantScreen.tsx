import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { IconButton, Text, TextInput } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { EmptyState } from '../../components/common/EmptyState';
import { AssistantMessage } from '../../types/contracts';
import { createMockAssistantReply } from '../../features/assistant/assistant.mock';
import { theme } from '../../theme';

export function AssistantScreen() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    const mockReply = createMockAssistantReply();

    setMessages((prev) => [...prev, userMsg, mockReply]);
    setInput('');
  };

  return (
    <ScreenContainer scrollable={false} style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Assistant</Text>
        <Text style={styles.previewTag}>Preview data</Text>
      </View>
      <Text style={styles.screenSubtitle}>
        Preview mode — replies come from assistant.mock.ts until backend chat connects.
      </Text>

      <FlatList
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <EmptyState
            icon="message-text-outline"
            title="Start a conversation"
            subtitle="Send a test message below to verify the chat layout and keyboard behavior."
          />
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
      />

      <View style={styles.inputRow}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Ask MemoSphere..."
          mode="outlined"
          style={styles.textInput}
          onSubmitEditing={handleSend}
          returnKeyType="send"
        />
        <IconButton
          icon="send"
          mode="contained"
          containerColor={theme.colors.primary}
          iconColor="#FFFFFF"
          size={22}
          onPress={handleSend}
          disabled={!input.trim()}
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
  },
  screenTitle: {
    ...theme.typography.titleLarge,
  },
  previewTag: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.warning,
    backgroundColor: theme.colors.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.pill,
  },
  screenSubtitle: {
    ...theme.typography.caption,
    marginBottom: theme.spacing.md,
  },
  listContent: {
    flexGrow: 1,
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  bubble: {
    maxWidth: '82%',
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
  },
  assistantText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingTop: theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: theme.colors.surfaceSolid,
  },
});
