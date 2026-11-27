import { MD3LightTheme, MD3Theme } from 'react-native-paper';
import { DefaultTheme, Theme as NavigationTheme } from '@react-navigation/native';

/**
 * Central MemoSphere Design Tokens
 * Clean, readable, Apple-inspired frosted glass palette built natively on React Native Paper.
 * All screens and components should import colors, spacing, radius, and typography from here.
 */
export const colors = {
  primary: '#4F46E5',          // Indigo 600 — primary brand accent
  primarySoft: '#EEF2FF',      // Indigo 50 — soft tint backgrounds
  secondary: '#0EA5E9',        // Sky 500 — assistant / live accent
  background: '#F3F6FB',       // Soft cool off-white canvas
  surface: 'rgba(255, 255, 255, 0.92)', // Glass-feel elevated card surface
  surfaceSolid: '#FFFFFF',
  border: 'rgba(15, 23, 42, 0.08)',
  textPrimary: '#0F172A',      // Slate 900
  textSecondary: '#475569',    // Slate 600
  textMuted: '#94A3B8',        // Slate 400
  success: '#10B981',          // Emerald 500
  successSoft: '#ECFDF5',
  warning: '#F59E0B',          // Amber 500
  warningSoft: '#FFFBEB',
  danger: '#EF4444',           // Red 500
  dangerSoft: '#FEF2F2',
  // Semantic Channel Colors (used across Memory, Approvals, Alarms)
  channels: {
    email: '#4F46E5',
    whatsapp: '#10B981',
    call: '#EF4444',
    calendar: '#0284C7',
    screen: '#7C3AED',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  titleLarge: { fontSize: 24, fontWeight: '700' as const, color: colors.textPrimary },
  titleMedium: { fontSize: 18, fontWeight: '700' as const, color: colors.textPrimary },
  titleSmall: { fontSize: 15, fontWeight: '600' as const, color: colors.textPrimary },
  body: { fontSize: 14, fontWeight: '400' as const, color: colors.textSecondary, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted },
};

export const memoSpherePaperTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: radius.md,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    secondary: colors.secondary,
    background: colors.background,
    surface: colors.surfaceSolid,
    surfaceVariant: colors.primarySoft,
    outline: colors.border,
    onSurface: colors.textPrimary,
    onSurfaceVariant: colors.textSecondary,
    error: colors.danger,
  },
};

export const navigationTheme: NavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surfaceSolid,
    text: colors.textPrimary,
    border: colors.border,
  },
};

export const theme = {
  colors,
  spacing,
  radius,
  typography,
};
