import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ActivityIndicator, Button, Chip, Text } from 'react-native-paper';
import { SurfaceCard } from '../../../components/SurfaceCard';
import { useScreenObserver } from '../hooks/useScreenObserver';
import { theme } from '../../../theme';

interface ObserverPanelProps {
  onOpenApprovals: () => void;
}

export function ObserverPanel({ onOpenApprovals }: ObserverPanelProps) {
  const {
    nativeAvailable,
    isActive,
    isAnalyzing,
    error,
    lastMessage,
    lastDetectionId,
    startObservation,
    stopObservation,
    analyzeScreenshot,
  } = useScreenObserver();

  return (
    <SurfaceCard style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Screen Observer</Text>
        <Chip
          compact
          icon={isActive ? 'record-circle' : isAnalyzing ? 'sync' : 'eye-outline'}
          style={isActive ? styles.activeChip : undefined}
        >
          {isAnalyzing ? 'Analyzing' : isActive ? 'Active' : 'Idle'}
        </Chip>
      </View>

      <Text style={styles.subtitle}>
        Explicit permission required. Detections always go to Approvals first—never auto-executed.
      </Text>

      <View style={styles.btnRow}>
        {isActive ? (
          <Button
            mode="contained"
            buttonColor={theme.colors.danger}
            icon="stop-circle-outline"
            compact
            onPress={stopObservation}
            style={styles.flexBtn}
            labelStyle={styles.btnLabel}
          >
            Stop Live
          </Button>
        ) : (
          <Button
            mode="outlined"
            icon="monitor-eye"
            compact
            disabled={isAnalyzing}
            onPress={startObservation}
            style={styles.flexBtn}
            labelStyle={styles.btnLabel}
          >
            {nativeAvailable ? 'Live Capture' : 'Live (APK)'}
          </Button>
        )}

        <Button
          mode="contained"
          icon="image-search-outline"
          compact
          loading={isAnalyzing}
          disabled={isAnalyzing}
          onPress={analyzeScreenshot}
          style={styles.flexBtn}
          labelStyle={styles.btnLabel}
        >
          Screenshot
        </Button>
      </View>

      {isAnalyzing ? (
        <View style={styles.busyRow}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text style={styles.busyText}>Sending permitted frame to MemoSphere AI...</Text>
        </View>
      ) : null}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {lastMessage ? (
        <View style={styles.resultBox}>
          <Text style={styles.resultText}>{lastMessage}</Text>
          {lastDetectionId ? (
            <Button mode="text" compact onPress={onOpenApprovals}>
              Review in Approvals
            </Button>
          ) : null}
        </View>
      ) : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...theme.typography.titleMedium,
  },
  activeChip: {
    backgroundColor: theme.colors.successSoft,
  },
  subtitle: {
    ...theme.typography.caption,
  },
  btnRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  flexBtn: {
    flex: 1,
    borderRadius: theme.radius.md,
  },
  btnLabel: {
    fontSize: 12,
  },
  busyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  busyText: {
    ...theme.typography.caption,
  },
  errorText: {
    fontSize: 12,
    color: theme.colors.danger,
  },
  resultBox: {
    backgroundColor: theme.colors.primarySoft,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    gap: 2,
  },
  resultText: {
    fontSize: 12,
    color: theme.colors.textPrimary,
  },
});
