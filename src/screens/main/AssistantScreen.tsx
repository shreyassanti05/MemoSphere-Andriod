import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { IconButton, Text, TextInput } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { EmptyState } from '../../components/EmptyState';
import { AssistantMessage } from '../../types/contracts';
import { theme } from '../../theme';

export function AssistantScreen() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const now = new Date().toISOString();
    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      created_at: now,
    };
    const placeholderReply: AssistantMessage = {
      id: `bot-${Date.now() + 1}`,
      role: 'assistant',
      content: 'Backend connection will be added next.',
      created_at: now,
    };

    setMessages((prev) => [...prev, userMsg, placeholderReply]);
    setInput('');
  };

  return (
    <ScreenContainer scrollable={false} style={styles.container}>
      <Text style={styles.screenTitle}>Assistant</Text>
      <Text style={styles.screenSubtitle}>
        Local preview mode — live AI replies connect in upcoming steps.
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
  screenTitle: {
    ...theme.typography.titleLarge,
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
