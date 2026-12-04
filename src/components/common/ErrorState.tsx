import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  message = "Can't connect to MemoSphere. Check your connection and try again.",
  onRetry,
  retryLabel = 'Retry',
}: ErrorStateProps) {
  const p = useAppPalette();
  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: p.dangerSoft }]}>
        <MaterialCommunityIcons name="cloud-off-outline" size={24} color={p.danger} />
      </View>
      <Text style={[styles.message, { color: p.textPrimary }]}>{message}</Text>
      {onRetry ? (
        <Button
          mode="contained-tonal"
          icon="refresh"
          compact
          onPress={onRetry}
          style={styles.button}
        >
          {retryLabel}
        </Button>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  message: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  button: { marginTop: theme.spacing.xs, borderRadius: theme.radius.md },
});
