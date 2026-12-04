import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useReduceMotion } from '../../hooks/useReduceMotion';

export type AiOrbState = 'idle' | 'listening' | 'thinking' | 'responding' | 'error' | 'paused';

interface AiOrbProps {
  size?: number;
  thinking?: boolean;
  state?: AiOrbState;
}

const STATE_VISUALS: Record<
  AiOrbState,
  {
    halo: string;
    ringA: string;
    ringB: string;
    coreBorder: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    iconColor: string;
    spinMs: number;
    pulseMs: number;
  }
> = {
  idle: {
    halo: 'rgba(167, 139, 250, 0.28)',
    ringA: '#A78BFA',
    ringB: '#45D6C5',
    coreBorder: 'rgba(100, 133, 245, 0.55)',
    icon: 'star-four-points',
    iconColor: '#E2E9FF',
    spinMs: 7000,
    pulseMs: 2400,
  },
  listening: {
    halo: 'rgba(53, 214, 232, 0.34)',
    ringA: '#45D6C5',
    ringB: '#7894FF',
    coreBorder: 'rgba(53, 214, 232, 0.7)',
    icon: 'microphone-outline',
    iconColor: '#D5F7FB',
    spinMs: 3600,
    pulseMs: 1100,
  },
  thinking: {
    halo: 'rgba(139, 116, 247, 0.42)',
    ringA: '#A78BFA',
    ringB: '#45D6C5',
    coreBorder: 'rgba(167, 139, 250, 0.8)',
    icon: 'star-four-points',
    iconColor: '#FFFFFF',
    spinMs: 2100,
    pulseMs: 750,
  },
  responding: {
    halo: 'rgba(49, 196, 141, 0.34)',
    ringA: '#31C48D',
    ringB: '#45D6C5',
    coreBorder: 'rgba(49, 196, 141, 0.72)',
    icon: 'check',
    iconColor: '#D1FAE5',
    spinMs: 4200,
    pulseMs: 1400,
  },
  error: {
    halo: 'rgba(229, 106, 120, 0.34)',
    ringA: '#E56A78',
    ringB: '#F5B942',
    coreBorder: 'rgba(229, 106, 120, 0.75)',
    icon: 'alert-circle-outline',
    iconColor: '#FFE4E6',
    spinMs: 0,
    pulseMs: 0,
  },
  paused: {
    halo: 'rgba(133, 145, 168, 0.16)',
    ringA: '#64748B',
    ringB: '#475569',
    coreBorder: 'rgba(133, 145, 168, 0.45)',
    icon: 'pause',
    iconColor: '#CBD5E1',
    spinMs: 0,
    pulseMs: 0,
  },
};

export function AiOrb({ size = 128, thinking = false, state }: AiOrbProps) {
  const reduceMotion = useReduceMotion();
  const activeState: AiOrbState = state ?? (thinking ? 'thinking' : 'idle');
  const vis = STATE_VISUALS[activeState];

  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(0)).current;
  const bar1 = useRef(new Animated.Value(0.45)).current;
  const bar2 = useRef(new Animated.Value(0.9)).current;
  const bar3 = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    spin.setValue(0);
    pulse.setValue(0);
    ripple.setValue(0);

    if (reduceMotion || activeState === 'paused' || activeState === 'error') {
      return;
    }

    const loops: Animated.CompositeAnimation[] = [];

    if (vis.spinMs > 0) {
      const spinLoop = Animated.loop(
        Animated.timing(spin, {
          toValue: 1,
          duration: vis.spinMs,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      loops.push(spinLoop);
    }

    if (vis.pulseMs > 0) {
      const pulseLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, {
            toValue: 1,
            duration: vis.pulseMs,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulse, {
            toValue: 0,
            duration: vis.pulseMs,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );
      loops.push(pulseLoop);
    }

    if (activeState === 'thinking') {
      const rippleLoop = Animated.loop(
        Animated.timing(ripple, {
          toValue: 1,
          duration: 1500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      );
      loops.push(rippleLoop);
    }

    if (activeState === 'thinking' || activeState === 'listening') {
      const makeBar = (val: Animated.Value, dur: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.timing(val, { toValue: 1, duration: dur, useNativeDriver: true }),
            Animated.timing(val, { toValue: 0.28, duration: dur, useNativeDriver: true }),
          ])
        );
      loops.push(makeBar(bar1, activeState === 'listening' ? 320 : 420));
      loops.push(makeBar(bar2, activeState === 'listening' ? 260 : 340));
      loops.push(makeBar(bar3, activeState === 'listening' ? 370 : 490));
    }

    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [activeState, reduceMotion, vis.spinMs, vis.pulseMs, spin, pulse, ripple, bar1, bar2, bar3]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const reverseRotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const haloScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, activeState === 'thinking' ? 1.16 : 1.07],
  });
  const haloOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.38, 0.76] });
  const rippleScale = ripple.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.38] });
  const rippleOpacity = ripple.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.55, 0.22, 0] });

  const coreSize = Math.round(size * 0.68);
  const isMini = size <= 44;
  const showWave = !isMini && !reduceMotion && (activeState === 'thinking' || activeState === 'listening');

  return (
    <View style={[styles.wrap, { width: size * 1.24, height: size * 1.24 }]}>
      {/* Expanding light ring when thinking */}
      {!reduceMotion && activeState === 'thinking' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.rippleRing,
            {
              width: size,
              height: size,
              borderRadius: size,
              borderColor: vis.ringB,
              transform: [{ scale: rippleScale }],
              opacity: rippleOpacity,
            },
          ]}
        />
      ) : null}

      {/* Soft ambient halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.outerHalo,
          {
            width: size * 1.16,
            height: size * 1.16,
            borderRadius: size,
            backgroundColor: vis.halo,
            transform: [{ scale: reduceMotion ? 1 : haloScale }],
            opacity: reduceMotion ? 0.55 : haloOpacity,
          },
        ]}
      />

      {/* Primary orbital energy ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.energyRing,
          {
            width: size * 0.96,
            height: size * 0.96,
            borderRadius: size,
            borderWidth: isMini ? 2 : 2.8,
            borderTopColor: vis.ringA,
            borderRightColor: vis.ringB,
            transform: [{ rotate: reduceMotion ? '0deg' : rotate }],
          },
        ]}
      />

      {/* Counter-rotating inner orbital ring */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.energyRing,
          {
            width: size * 0.82,
            height: size * 0.82,
            borderRadius: size,
            borderWidth: isMini ? 1.5 : 2.2,
            borderBottomColor: vis.ringB,
            borderLeftColor: vis.ringA,
            transform: [{ rotate: reduceMotion ? '0deg' : reverseRotate }],
          },
        ]}
      />

      {/* Core sphere */}
      <View
        style={[
          styles.core,
          {
            width: coreSize,
            height: coreSize,
            borderRadius: coreSize,
            borderColor: vis.coreBorder,
          },
        ]}
      >
        <View style={styles.specularArc} />
        {showWave ? (
          <View style={styles.waveRow}>
            <Animated.View style={[styles.waveBar, { backgroundColor: vis.ringB, transform: [{ scaleY: bar1 }] }]} />
            <Animated.View style={[styles.waveBarTall, { backgroundColor: vis.ringA, transform: [{ scaleY: bar2 }] }]} />
            <Animated.View style={[styles.waveBar, { backgroundColor: vis.ringB, transform: [{ scaleY: bar3 }] }]} />
          </View>
        ) : (
          <MaterialCommunityIcons
            name={vis.icon}
            size={Math.round(coreSize * 0.44)}
            color={vis.iconColor}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  rippleRing: { position: 'absolute', borderWidth: 1.8 },
  outerHalo: { position: 'absolute' },
  energyRing: { position: 'absolute', borderColor: 'transparent' },
  core: {
    backgroundColor: '#121B2D',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  specularArc: {
    position: 'absolute',
    top: -10,
    left: -10,
    width: '76%',
    height: '60%',
    borderRadius: 999,
    backgroundColor: 'rgba(148, 174, 255, 0.16)',
  },
  waveRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  waveBar: { width: 4, height: 18, borderRadius: 4 },
  waveBarTall: { width: 4, height: 26, borderRadius: 4 },
});
