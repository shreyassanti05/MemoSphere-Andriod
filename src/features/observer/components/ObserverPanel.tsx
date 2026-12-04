import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Button, Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { GlassCard } from '../../../components/ui/GlassCard';
import { useScreenObserver } from '../hooks/useScreenObserver';
import {
  CAPTURE_SPEED_CONFIG,
  CaptureSpeedMode,
} from '../../../store/useObserverStore';
import { useAppPalette } from '../../../theme/useAppPalette';
import { useReduceMotion } from '../../../hooks/useReduceMotion';

interface ObserverPanelProps {
  onOpenApprovals: () => void;
}

const SPEED_MODES: CaptureSpeedMode[] = ['fast', 'balanced', 'battery'];

export function ObserverPanel({ onOpenApprovals }: ObserverPanelProps) {
  const p = useAppPalette();
  const reduceMotion = useReduceMotion();
  const {
    nativeAvailable,
    isActive,
    isAnalyzing,
    captureSpeed,
    error,
    lastMessage,
    lastDetectionId,
    changeCaptureSpeed,
    startObservation,
    stopObservation,
    analyzeScreenshot,
  } = useScreenObserver();

  const scanAnim = useRef(new Animated.Value(0)).current;
  const pulseDot = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    if (reduceMotion || (!isActive && !isAnalyzing)) {
      scanAnim.setValue(0);
      pulseDot.setValue(1);
      return;
    }
    const scanLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    const dotLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseDot, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.timing(pulseDot, { toValue: 0.3, duration: 650, useNativeDriver: true }),
      ])
    );
    scanLoop.start();
    dotLoop.start();
    return () => {
      scanLoop.stop();
      dotLoop.stop();
    };
  }, [isActive, isAnalyzing, reduceMotion, scanAnim, pulseDot]);

  const scanTranslateX = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-120, 220] });

  return (
    <GlassCard
      delay={180}
      glowColor={isActive ? 'emerald' : isAnalyzing ? 'cyan' : 'none'}
      style={styles.card}
    >
      {!reduceMotion && (isActive || isAnalyzing) ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.scanBeam,
            {
              backgroundColor: p.isDark ? 'rgba(69, 214, 197, 0.14)' : 'rgba(15, 157, 145, 0.10)',
              transform: [{ translateX: scanTranslateX }],
            },
          ]}
        />
      ) : null}

      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={[styles.iconCircle, { backgroundColor: p.accentSoft, borderColor: p.glassBorder }]}>
            <MaterialCommunityIcons
              name={isActive ? 'radar' : 'eye-outline'}
              size={18}
              color={isActive ? p.accentSecondary : p.accent}
            />
          </View>
          <View>
            <Text style={[styles.title, { color: p.textPrimary }]}>Observation Centre</Text>
            <Text style={[styles.subtitle, { color: p.textSecondary }]}>
              Approval-first · Raw frames never saved
            </Text>
          </View>
        </View>

        <View style={[styles.statusPill, { backgroundColor: p.surfaceElevated }]}>
          <Animated.View
            style={[
              styles.liveDot,
              {
                opacity: isActive || isAnalyzing ? pulseDot : 1,
                backgroundColor: isActive ? p.accentSecondary : isAnalyzing ? p.accent : p.textMuted,
              },
            ]}
          />
          <Text style={[styles.statusText, { color: isActive ? p.accentSecondary : p.textSecondary }]}>
            {isAnalyzing ? 'Scanning' : isActive ? 'Active' : 'Standby'}
          </Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        {[
          ['Speed', CAPTURE_SPEED_CONFIG[captureSpeed].shortLabel],
          ['Dedup', '4-Stage'],
          ['Control', 'Approval'],
        ].map(([k, v]) => (
          <View key={k} style={[styles.metricTile, { backgroundColor: p.metricBoxBg, borderColor: p.glassBorder }]}>
            <Text style={[styles.metricLabel, { color: p.textMuted }]}>{k}</Text>
            <Text style={[styles.metricValue, { color: p.textPrimary }]}>{v}</Text>
          </View>
        ))}
      </View>

      {/* Capture Speed Selector */}
      <View style={styles.speedWrap}>
        <Text style={[styles.speedTitle, { color: p.textSecondary }]}>Capture Speed</Text>
        <View style={styles.speedRow}>
          {SPEED_MODES.map((mode) => {
            const active = captureSpeed === mode;
            const cfg = CAPTURE_SPEED_CONFIG[mode];
            return (
              <Pressable
                key={mode}
                onPress={() => changeCaptureSpeed(mode)}
                style={[
                  styles.speedPill,
                  {
                    backgroundColor: active ? p.accent : p.surfaceElevated,
                    borderColor: active ? p.accent : p.glassBorder,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.speedPillText,
                    { color: active ? p.pillActiveText : p.textPrimary },
                  ]}
                >
                  {cfg.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.btnRow}>
        {isActive ? (
          <Button
            mode="contained"
            buttonColor={p.danger}
            textColor="#FFFFFF"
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
            textColor={p.textPrimary}
            icon="monitor-eye"
            compact
            disabled={isAnalyzing}
            onPress={startObservation}
            style={[styles.flexBtn, { borderColor: p.glassBorder }]}
            labelStyle={styles.btnLabel}
          >
            {nativeAvailable ? 'Live Capture' : 'Live (APK)'}
          </Button>
        )}

        <Button
          mode="contained"
          buttonColor={p.accent}
          textColor={p.pillActiveText}
          icon="image-search-outline"
          compact
          loading={isAnalyzing}
          disabled={isAnalyzing}
          onPress={analyzeScreenshot}
          style={styles.flexBtn}
          labelStyle={styles.btnLabel}
        >
          Analyze Frame
        </Button>
      </View>

      {error ? <Text style={[styles.errorText, { color: p.danger }]}>{error}</Text> : null}

      {lastMessage ? (
        <View style={[styles.resultBox, { backgroundColor: p.accentSoft, borderColor: p.glassBorder }]}>
          <Text style={[styles.resultText, { color: p.textPrimary }]}>{lastMessage}</Text>
          {lastDetectionId ? (
            <Button mode="text" compact textColor={p.accent} onPress={onOpenApprovals} style={styles.reviewBtn}>
              Review in Approvals →
            </Button>
          ) : null}
        </View>
      ) : null}
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  scanBeam: { position: 'absolute', top: 0, bottom: 0, width: 76 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  iconCircle: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700' },
  subtitle: { fontSize: 11 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  liveDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  metricsRow: { flexDirection: 'row', gap: 8 },
  metricTile: { flex: 1, borderWidth: 1, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 10, gap: 2 },
  metricLabel: { fontSize: 10 },
  metricValue: { fontSize: 13, fontWeight: '700' },
  speedWrap: { gap: 6 },
  speedTitle: { fontSize: 11, fontWeight: '600' },
  speedRow: { flexDirection: 'row', gap: 6 },
  speedPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  speedPillText: { fontSize: 11, fontWeight: '700' },
  btnRow: { flexDirection: 'row', gap: 10 },
  flexBtn: { flex: 1, borderRadius: 14 },
  btnLabel: { fontSize: 12, fontWeight: '700' },
  errorText: { fontSize: 12 },
  resultBox: { borderWidth: 1, padding: 10, borderRadius: 12, gap: 2 },
  resultText: { fontSize: 12 },
  reviewBtn: { alignSelf: 'flex-start', marginTop: -2 },
});
