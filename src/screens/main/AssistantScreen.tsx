import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Share, StyleSheet, View } from 'react-native';
import { Button, IconButton, Text, TextInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScreenContainer } from '../../components/ScreenContainer';
import { AiOrb, AiOrbState } from '../../components/ui/AiOrb';
import { GlassCard } from '../../components/ui/GlassCard';
import { useAssistantChat } from '../../features/assistant/hooks/useAssistantChat';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

const QUICK_PROMPTS = [
  'What matters most today?',
  'What are my pending approvals?',
  'What alarms do I have upcoming?',
  'Summarize my saved memories',
];

const STATE_LABELS: Record<AiOrbState, string> = {
  idle: 'Ready',
  listening: 'Listening',
  thinking: 'Thinking',
  responding: 'Answered',
  error: 'Retry needed',
  paused: 'Paused',
};

export function AssistantScreen() {
  const p = useAppPalette();
  const [input, setInput] = useState('');
  const [recentlyResponded, setRecentlyResponded] = useState(false);
  const prevMsgCount = useRef(0);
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

  useEffect(() => {
    const last = messages[messages.length - 1];
    if (messages.length > prevMsgCount.current && last?.role === 'assistant') {
      setRecentlyResponded(true);
      const timer = setTimeout(() => setRecentlyResponded(false), 2600);
      prevMsgCount.current = messages.length;
      return () => clearTimeout(timer);
    }
    prevMsgCount.current = messages.length;
  }, [messages]);

  const orbState: AiOrbState = errorMessage
    ? 'error'
    : isSending
      ? 'thinking'
      : recentlyResponded
        ? 'responding'
        : input.trim().length > 0
          ? 'listening'
          : 'idle';

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim();
    if (!text || isSending) return;
    if (!customText) setInput('');
    await sendMessage(text);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  const handleShareText = async (content: string) => {
    try {
      await Share.share({ message: content });
    } catch {}
  };

  return (
    <ScreenContainer scrollable={false} style={styles.container}>
      <View style={styles.headerRow}>
        <View style={[styles.aiPill, { backgroundColor: p.glassBg, borderColor: p.glassBorder }]}>
          <MaterialCommunityIcons name="star-four-points" size={14} color={p.accentSecondary} />
          <Text style={[styles.aiPillText, { color: p.textPrimary }]}>
            {poweredBy === 'gemini' ? 'MemoSphere AI · Gemini' : 'MemoSphere AI'}
          </Text>
        </View>
        {messages.length > 0 ? (
          <Button
            mode="text"
            compact
            textColor={p.accent}
            disabled={isSending}
            onPress={startNewConversation}
          >
            New Chat
          </Button>
        ) : (
          <View style={[styles.todayChip, { backgroundColor: p.pillBg, borderColor: p.pillBorder }]}>
            <Text style={[styles.todayText, { color: p.textSecondary }]}>
              {isPreviewMode ? 'Preview' : STATE_LABELS[orbState]}
            </Text>
          </View>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <View style={styles.heroWrap}>
            <AiOrb size={130} state={orbState} />
            <Text style={[styles.heroTitle, { color: p.textPrimary }]}>Elevate your thinking</Text>
            <Text style={[styles.heroSubtitle, { color: p.textSecondary }]}>
              Ask about your memories, follow-ups, projects, or upcoming reminders.
            </Text>
            <View style={styles.promptList}>
              {QUICK_PROMPTS.map((q, idx) => (
                <GlassCard
                  key={q}
                  delay={idx * 55}
                  glowColor={idx % 2 === 0 ? 'violet' : 'cyan'}
                  onPress={() => handleSend(q)}
                  style={styles.promptCard}
                >
                  <View style={styles.promptInner}>
                    <MaterialCommunityIcons name="lightning-bolt-outline" size={16} color={p.accent} />
                    <Text style={[styles.promptText, { color: p.textPrimary }]}>{q}</Text>
                    <MaterialCommunityIcons name="arrow-top-right" size={15} color={p.textMuted} />
                  </View>
                </GlassCard>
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
                isUser
                  ? [styles.userBubble, { backgroundColor: p.userBubbleBg }]
                  : [styles.assistantBubble, { backgroundColor: p.assistantBubbleBg, borderColor: p.glassBorder }],
              ]}
            >
              {!isUser ? (
                <View style={styles.aiBadgeRow}>
                  <MaterialCommunityIcons name="star-four-points" size={12} color={p.accent} />
                  <Text style={[styles.aiBadgeLabel, { color: p.accent }]}>MemoSphere</Text>
                </View>
              ) : null}
              <Text selectable style={isUser ? styles.userText : [styles.assistantText, { color: p.textPrimary }]}>
                {item.content}
              </Text>
              {!isUser ? (
                <View style={styles.bubbleActions}>
                  <IconButton
                    icon="content-copy"
                    size={15}
                    iconColor={p.textMuted}
                    onPress={() => handleShareText(item.content)}
                    style={styles.copyIcon}
                  />
                </View>
              ) : null}
            </View>
          );
        }}
        ListFooterComponent={
          isSending ? (
            <View style={styles.thinkingRow}>
              <AiOrb size={34} state="thinking" />
              <Text style={[styles.thinkingText, { color: p.accent }]}>Thinking with your memory...</Text>
            </View>
          ) : undefined
        }
      />

      {errorMessage ? (
        <View style={[styles.errorBar, { backgroundColor: p.dangerSoft }]}>
          <Text style={[styles.errorText, { color: p.danger }]}>{errorMessage}</Text>
          {canRetry ? (
            <Button mode="contained-tonal" compact onPress={retryLast}>
              Retry
            </Button>
          ) : null}
        </View>
      ) : null}

      <View
        style={[
          styles.composer,
          { backgroundColor: p.surfaceSolid, borderColor: p.glassBorder },
        ]}
      >
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Type your question..."
          placeholderTextColor={p.textMuted}
          mode="flat"
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          textColor={p.textPrimary}
          disabled={isSending}
          style={styles.composerInput}
          onSubmitEditing={() => handleSend()}
          returnKeyType="send"
        />
        <Pressable
          onPress={() => handleSend()}
          disabled={isSending || !input.trim()}
          style={({ pressed }) => [
            styles.orbSendBtn,
            pressed ? { transform: [{ scale: 0.92 }] } : undefined,
            isSending || !input.trim() ? { opacity: 0.55 } : undefined,
          ]}
        >
          <AiOrb size={34} state={orbState} />
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm },
  aiPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
  },
  aiPillText: { fontSize: 12, fontWeight: '700' },
  todayChip: { borderWidth: 1, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  todayText: { fontSize: 11, fontWeight: '600' },
  listContent: { flexGrow: 1, gap: theme.spacing.sm, paddingBottom: theme.spacing.md },
  heroWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: theme.spacing.md, gap: theme.spacing.sm },
  heroTitle: { fontSize: 25, fontWeight: '700', textAlign: 'center', marginTop: 6, letterSpacing: -0.3 },
  heroSubtitle: { fontSize: 13, textAlign: 'center', maxWidth: 280, lineHeight: 19 },
  promptList: { width: '100%', gap: 10, marginTop: 10 },
  promptCard: { paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  promptInner: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  promptText: { flex: 1, fontSize: 13, fontWeight: '600' },
  bubble: { maxWidth: '86%', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  assistantBubble: { alignSelf: 'flex-start', borderWidth: 1, borderBottomLeftRadius: 4 },
  aiBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 4 },
  aiBadgeLabel: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  userText: { color: '#FFFFFF', fontSize: 14, lineHeight: 20 },
  assistantText: { fontSize: 14, lineHeight: 21 },
  bubbleActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 2, marginRight: -8, marginBottom: -6 },
  copyIcon: { margin: 0 },
  thinkingRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  thinkingText: { fontSize: 12, fontWeight: '600' },
  errorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    padding: 10,
    borderRadius: 14,
    marginBottom: 6,
  },
  errorText: { flex: 1, fontSize: 12 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderRadius: 999,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 3,
    marginTop: 4,
  },
  composerInput: { flex: 1, backgroundColor: 'transparent', height: 44, fontSize: 14 },
  orbSendBtn: { padding: 2 },
});
