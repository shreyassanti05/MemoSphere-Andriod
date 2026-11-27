import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Chip, Divider, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import {
  addCaptureStateListener,
  CaptureStateEvent,
  isScreenObserverAvailable,
  startScreenCapture,
  stopScreenCapture,
} from '../../../modules/screen-observer';
import { theme } from '../../theme';

export function PermissionsScreen() {
  const nativeAvailable = isScreenObserverAvailable();
  const [captureStatus, setCaptureStatus] = useState<string>(
    nativeAvailable ? 'idle' : 'requires_dev_build'
  );
  const [events, setEvents] = useState<string[]>([]);

  useEffect(() => {
    const sub = addCaptureStateListener((evt: CaptureStateEvent) => {
      setCaptureStatus(evt.state);
      const stamp = new Date().toLocaleTimeString();
      setEvents((prev) => [`[${stamp}] ${evt.state}${evt.detail ? ` — ${evt.detail}` : ''}`, ...prev].slice(0, 8));
    });
    return () => sub.remove();
  }, []);

  const handleStart = async () => {
    const result = await startScreenCapture();
    setCaptureStatus(result.state);
    const stamp = new Date().toLocaleTimeString();
    setEvents((prev) => [`[${stamp}] startCapture -> ${result.state}`, ...prev].slice(0, 8));
  };

  const handleStop = async () => {
    const result = await stopScreenCapture();
    setCaptureStatus(result.state);
    const stamp = new Date().toLocaleTimeString();
    setEvents((prev) => [`[${stamp}] stopCapture -> ${result.state}`, ...prev].slice(0, 8));
  };

  return (
    <ScreenContainer>
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>App Permissions Overview</Text>
        <Text style={styles.body}>
          MemoSphere requests permissions only when you start the related feature.
        </Text>

        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.label}>Notifications</Text>
            <Text style={styles.caption}>
              Used to alert you before meetings and remind you about unreturned missed calls.
            </Text>
          </View>
          <Chip compact>Configured Day 5</Chip>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={styles.label}>Android Screen Capture (MediaProjection)</Text>
            <Text style={styles.caption}>
              Requires explicit Android system consent each session. Raw frames are never stored by default.
            </Text>
          </View>
          <Chip compact>{captureStatus}</Chip>
        </View>
      </SurfaceCard>

      {/* Part D — Time-Boxed Feasibility Prototype Controls */}
      <SurfaceCard style={styles.card}>
        <Text style={styles.sectionTitle}>Screen-Observer Feasibility Test</Text>
        {!nativeAvailable ? (
          <Text style={styles.notice}>
            Running inside Expo Go: custom Kotlin MediaProjection modules require an Expo Development Build (`eas build --profile development` or `npx expo run:android`). Auth and Settings continue working normally here.
          </Text>
        ) : (
          <Text style={styles.body}>
            Development build detected. Test Android system consent, Start, Stop, denial, and background recovery below.
          </Text>
        )}

        <View style={styles.btnRow}>
          <Button
            mode="contained"
            icon="record-circle-outline"
            disabled={!nativeAvailable || captureStatus === 'started'}
            onPress={handleStart}
            style={styles.flexBtn}
          >
            Start Capture
          </Button>
          <Button
            mode="outlined"
            icon="stop-circle-outline"
            disabled={!nativeAvailable || captureStatus !== 'started'}
            onPress={handleStop}
            style={styles.flexBtn}
          >
            Stop Capture
          </Button>
        </View>

        {events.length > 0 ? (
          <View style={styles.logBox}>
            <Text style={styles.logTitle}>Capture Event Log</Text>
            {events.map((line, idx) => (
              <Text key={`${idx}-${line}`} style={styles.logLine}>
                {line}
              </Text>
            ))}
          </View>
        ) : null}
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.sm,
  },
  sectionTitle: {
    ...theme.typography.titleMedium,
  },
  label: {
    ...theme.typography.titleSmall,
  },
  body: {
    ...theme.typography.body,
  },
  caption: {
    ...theme.typography.caption,
  },
  notice: {
    ...theme.typography.body,
    color: theme.colors.warning,
    backgroundColor: theme.colors.warningSoft,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  permInfo: {
    flex: 1,
    gap: 2,
  },
  divider: {
    marginVertical: theme.spacing.xs,
  },
  btnRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  flexBtn: {
    flex: 1,
    borderRadius: theme.radius.md,
  },
  logBox: {
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    gap: 4,
  },
  logTitle: {
    ...theme.typography.caption,
    fontWeight: '700',
  },
  logLine: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
});
