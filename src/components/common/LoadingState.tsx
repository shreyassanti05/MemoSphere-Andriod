import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message = 'Loading...' }: LoadingStateProps) {
  const p = useAppPalette();
  const shimmer = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shimmer, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [shimmer]);

  const opacity = shimmer.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.85] });

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.barWide,
          { opacity, backgroundColor: p.isDark ? 'rgba(192, 132, 252, 0.22)' : '#DCE3F0' },
        ]}
      />
      <Animated.View
        style={[
          styles.barMed,
          { opacity, backgroundColor: p.isDark ? 'rgba(91, 107, 255, 0.2)' : '#E8EDFA' },
        ]}
      />
      <Animated.View
        style={[
          styles.barShort,
          { opacity, backgroundColor: p.isDark ? 'rgba(53, 214, 232, 0.18)' : '#DCE3F0' },
        ]}
      />
      <Text style={[styles.text, { color: p.textSecondary }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: theme.spacing.lg, gap: 10 },
  barWide: { height: 14, width: '88%', borderRadius: 8 },
  barMed: { height: 12, width: '66%', borderRadius: 8 },
  barShort: { height: 12, width: '44%', borderRadius: 8 },
  text: { fontSize: 12, marginTop: 4 },
});
