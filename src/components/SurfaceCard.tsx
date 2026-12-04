import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useAppPalette } from '../theme/useAppPalette';
import { theme } from '../theme';

interface SurfaceCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function SurfaceCard({ children, style }: SurfaceCardProps) {
  const p = useAppPalette();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: p.isDark ? 'rgba(18, 27, 45, 0.90)' : 'rgba(255, 255, 255, 0.95)',
          borderColor: p.isDark ? '#2B3957' : p.glassBorder,
          shadowColor: p.isDark ? '#000000' : '#0F172A',
          shadowOpacity: p.isDark ? 0.26 : 0.06,
        },
        style,
      ]}
    >
      {/* Subtle top glass edge highlight */}
      <View
        pointerEvents="none"
        style={[
          styles.topRim,
          { backgroundColor: p.isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.9)' },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: theme.spacing.lg,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
  },
});
