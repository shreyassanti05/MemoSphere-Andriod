import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useAppPalette } from '../../theme/useAppPalette';
import { useReduceMotion } from '../../hooks/useReduceMotion';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  delay?: number;
  glowColor?: 'violet' | 'cyan' | 'emerald' | 'none';
  tilted?: boolean;
  shimmer?: boolean;
}

const DARK_BORDERS = {
  violet: 'rgba(167, 139, 250, 0.40)',
  cyan: 'rgba(69, 214, 197, 0.38)',
  emerald: 'rgba(69, 214, 197, 0.38)',
  none: '#2B3957',
};

const LIGHT_BORDERS = {
  violet: 'rgba(109, 92, 231, 0.24)',
  cyan: 'rgba(15, 157, 145, 0.24)',
  emerald: 'rgba(15, 157, 145, 0.24)',
  none: '#DCE4F0',
};

export function GlassCard({
  children,
  style,
  onPress,
  delay = 0,
  glowColor = 'none',
  shimmer = true,
}: GlassCardProps) {
  const p = useAppPalette();
  const reduceMotion = useReduceMotion();
  const entrance = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const sheen = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      entrance.setValue(1);
      return;
    }
    Animated.timing(entrance, {
      toValue: 1,
      duration: 260,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [delay, entrance, reduceMotion]);

  useEffect(() => {
    if (reduceMotion || !shimmer) {
      sheen.setValue(0);
      return;
    }
    const sheenLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(2400 + (delay % 1200)),
        Animated.timing(sheen, {
          toValue: 1,
          duration: 1400,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(sheen, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(3400),
      ])
    );
    sheenLoop.start();
    return () => sheenLoop.stop();
  }, [delay, reduceMotion, shimmer, sheen]);

  const translateY = entrance.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  const sheenX = sheen.interpolate({ inputRange: [0, 1], outputRange: [-180, 340] });
  const sheenOpacity = sheen.interpolate({
    inputRange: [0, 0.35, 0.65, 1],
    outputRange: [0, p.isDark ? 0.14 : 0.38, p.isDark ? 0.14 : 0.38, 0],
  });

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.spring(pressScale, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 40,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 28,
      bounciness: 6,
    }).start();
  };

  const borderColor = p.isDark ? DARK_BORDERS[glowColor] : LIGHT_BORDERS[glowColor];
  const glassFill = p.isDark ? 'rgba(18, 27, 45, 0.78)' : 'rgba(255, 255, 255, 0.88)';

  const content = (
    <Animated.View
      style={[
        styles.glass,
        {
          backgroundColor: glassFill,
          borderColor,
          shadowColor: p.isDark ? '#7894FF' : '#17233B',
          shadowOpacity: p.isDark ? 0.18 : 0.07,
          shadowRadius: p.isDark ? 14 : 10,
          elevation: p.isDark ? 4 : 2,
          opacity: entrance,
          transform: reduceMotion ? [] : [{ translateY }, { scale: pressScale }],
        },
        style,
      ]}
    >
      {/* Top specular glass rim highlight */}
      <View
        pointerEvents="none"
        style={[
          styles.specularTop,
          { backgroundColor: p.isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.95)' },
        ]}
      />
      {/* Subtle diagonal frosted reflection */}
      <View
        pointerEvents="none"
        style={[
          styles.frostTint,
          { backgroundColor: p.isDark ? 'rgba(148, 174, 255, 0.06)' : 'rgba(232, 237, 250, 0.28)' },
        ]}
      />
      {/* Periodic gentle glass shimmer sweep */}
      {!reduceMotion && shimmer ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerBeam,
            {
              backgroundColor: p.isDark ? '#E2E9FF' : '#FFFFFF',
              opacity: sheenOpacity,
              transform: [{ translateX: sheenX }, { rotate: '18deg' }],
            },
          ]}
        />
      ) : null}
      {children}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={styles.pressWrap}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  pressWrap: { flex: 1 },
  glass: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
  },
  specularTop: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1.2,
    borderRadius: 2,
  },
  frostTint: {
    position: 'absolute',
    top: -36,
    left: -24,
    width: '78%',
    height: 82,
    borderRadius: 50,
  },
  shimmerBeam: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: 48,
  },
});
