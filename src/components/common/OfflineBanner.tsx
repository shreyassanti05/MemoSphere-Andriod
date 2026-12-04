import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppPalette } from '../../theme/useAppPalette';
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
  const p = useAppPalette();
  return (
    <View style={[styles.banner, { backgroundColor: p.dangerSoft, borderColor: p.danger }]}>
      <View style={styles.row}>
        <MaterialCommunityIcons name="wifi-off" size={18} color={p.danger} />
        <Text style={[styles.text, { color: p.danger }]}>{message}</Text>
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
  banner: { borderWidth: 1, borderRadius: theme.radius.md, padding: theme.spacing.md, gap: theme.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  text: { flex: 1, fontSize: 13, fontWeight: '500' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
});
