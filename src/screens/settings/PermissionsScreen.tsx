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
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

export function PermissionsScreen() {
  const p = useAppPalette();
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
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>App Permissions Overview</Text>
        <Text style={[styles.body, { color: p.textSecondary }]}>
          MemoSphere requests permissions only when you start the related feature.
        </Text>

        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={[styles.label, { color: p.textPrimary }]}>Notifications</Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Used to alert you before meetings and remind you about unreturned missed calls.
            </Text>
          </View>
          <Chip
            compact
            style={{ backgroundColor: p.successSoft }}
            textStyle={{ color: p.success, fontWeight: '600', fontSize: 12 }}
          >
            Configured
          </Chip>
        </View>

        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />

        <View style={styles.permRow}>
          <View style={styles.permInfo}>
            <Text style={[styles.label, { color: p.textPrimary }]}>
              Android Screen Capture (MediaProjection)
            </Text>
            <Text style={[styles.caption, { color: p.textSecondary }]}>
              Requires explicit Android system consent each session. Raw frames are never stored by default.
            </Text>
          </View>
          <Chip
            compact
            style={{ backgroundColor: p.accentSoft }}
            textStyle={{ color: p.accent, fontWeight: '600', fontSize: 12 }}
          >
            {captureStatus}
          </Chip>
        </View>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>
          Screen-Observer Feasibility Test
        </Text>
        {!nativeAvailable ? (
          <Text
            style={[
              styles.notice,
              { color: p.warning, backgroundColor: p.warningSoft },
            ]}
          >
            Running inside Expo Go: custom Kotlin MediaProjection modules require an Expo Development Build. Auth and Settings continue working normally here.
          </Text>
        ) : (
          <Text style={[styles.body, { color: p.textSecondary }]}>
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
          <View
            style={[
              styles.logBox,
              { backgroundColor: p.inputBg, borderColor: p.glassBorder },
            ]}
          >
            <Text style={[styles.logTitle, { color: p.textPrimary }]}>Capture Event Log</Text>
            {events.map((line, idx) => (
              <Text key={`${idx}-${line}`} style={[styles.logLine, { color: p.textSecondary }]}>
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
  card: { gap: theme.spacing.sm },
  sectionTitle: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  label: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  body: { fontSize: 14, lineHeight: 20 },
  caption: { fontSize: 12, lineHeight: 17 },
  notice: { fontSize: 13, lineHeight: 19, padding: theme.spacing.md, borderRadius: theme.radius.md },
  permRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  permInfo: { flex: 1, gap: 2 },
  divider: { marginVertical: theme.spacing.xs },
  btnRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.xs },
  flexBtn: { flex: 1, borderRadius: theme.radius.md },
  logBox: { padding: theme.spacing.md, borderRadius: theme.radius.md, borderWidth: 1, gap: 4 },
  logTitle: { fontSize: 12, fontWeight: '700' },
  logLine: { fontSize: 11 },
});
