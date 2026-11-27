import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { theme } from '../../theme';

interface OfflineBannerProps {
  message?: string;
  onRetry: () => void;
  onEnablePreview?: () => void;
}

export function OfflineBanner({
  message = "Can't connect to MemoSphere. Check your connection and try again.",
  onRetry,
  onEnablePreview,
}: OfflineBannerProps) {
  return (
    <View style={styles.banner}>
      <View style={styles.row}>
        <MaterialCommunityIcons
          name="wifi-off"
          size={18}
          color={theme.colors.danger}
        />
        <Text style={styles.text}>{message}</Text>
      </View>
      <View style={styles.actions}>
        <Button mode="contained-tonal" compact onPress={onRetry}>
          Retry
        </Button>
        {onEnablePreview ? (
          <Button mode="text" compact onPress={onEnablePreview}>
            Use Preview Mode
          </Button>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: theme.colors.dangerSoft,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    color: theme.colors.danger,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
});
