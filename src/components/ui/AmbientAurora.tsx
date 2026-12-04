import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useAppPalette } from '../../theme/useAppPalette';
import { useReduceMotion } from '../../hooks/useReduceMotion';

export function AmbientAurora() {
  const p = useAppPalette();
  const reduceMotion = useReduceMotion();
  const pulseA = useRef(new Animated.Value(0)).current;
  const pulseB = useRef(new Animated.Value(0)).current;
  const drift = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      pulseA.setValue(0.5);
      pulseB.setValue(0.5);
      drift.setValue(0.5);
      return;
    }

    const loopA = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseA, {
          toValue: 1,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseA, {
          toValue: 0,
          duration: 3600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const loopB = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseB, {
          toValue: 1,
          duration: 4800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseB, {
          toValue: 0,
          duration: 4800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 7200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 7200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    loopA.start();
    loopB.start();
    driftLoop.start();
    return () => {
      loopA.stop();
      loopB.stop();
      driftLoop.stop();
    };
  }, [reduceMotion, pulseA, pulseB, drift]);

  const opacityA = pulseA.interpolate({
    inputRange: [0, 1],
    outputRange: p.isDark ? [0.14, 0.34] : [0.06, 0.14],
  });
  const scaleA = pulseA.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] });

  const opacityB = pulseB.interpolate({
    inputRange: [0, 1],
    outputRange: p.isDark ? [0.10, 0.28] : [0.05, 0.12],
  });
  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [-22, 22] });
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* Top-left luminous indigo orb behind hero/cards */}
      <Animated.View
        style={[
          styles.topOrb,
          {
            backgroundColor: p.isDark ? '#7894FF' : '#A8BCFA',
            opacity: opacityA,
            transform: [{ scale: scaleA }, { translateX }],
          },
        ]}
      />
      {/* Mid-right cyan twinkle orb shining subtly behind frosted glass cards */}
      <Animated.View
        style={[
          styles.midOrb,
          {
            backgroundColor: p.isDark ? '#45D6C5' : '#8ADED5',
            opacity: opacityB,
            transform: [{ translateY }],
          },
        ]}
      />
      {/* Bottom-center violet/indigo glow shining behind the frosted bottom toolbar */}
      <Animated.View
        style={[
          styles.bottomOrb,
          {
            backgroundColor: p.isDark ? '#A78BFA' : '#C9C2FA',
            opacity: opacityA,
            transform: [{ scale: scaleA }],
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topOrb: {
    position: 'absolute',
    top: -120,
    left: -70,
    width: 280,
    height: 280,
    borderRadius: 140,
  },
  midOrb: {
    position: 'absolute',
    top: '36%',
    right: -110,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  bottomOrb: {
    position: 'absolute',
    bottom: -110,
    left: '12%',
    right: '12%',
    height: 220,
    borderRadius: 140,
  },
});
