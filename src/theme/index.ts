import { MD3DarkTheme, MD3LightTheme, MD3Theme } from 'react-native-paper';
import { DarkTheme, DefaultTheme, Theme as NavigationTheme } from '@react-navigation/native';

export const colors = {
  primary: '#7894FF',
  primarySoft: 'rgba(120, 148, 255, 0.18)',
  secondary: '#45D6C5',
  secondarySoft: 'rgba(69, 214, 197, 0.16)',
  violet: '#A78BFA',
  violetSoft: 'rgba(167, 139, 250, 0.18)',
  background: '#090F1E',
  backgroundElevated: '#121B2D',
  surface: '#121B2D',
  surfaceSolid: '#121B2D',
  border: '#2B3957',
  borderStrong: '#3B4E75',
  textPrimary: '#F3F6FF',
  textSecondary: '#A7B3C8',
  textMuted: '#8591A8',
  success: '#31C48D',
  successSoft: 'rgba(49, 196, 141, 0.16)',
  warning: '#F5B942',
  warningSoft: '#493719',
  danger: '#E56A78',
  dangerSoft: 'rgba(229, 106, 120, 0.16)',
  channels: {
    email: '#3657C8',
    whatsapp: '#0F9D91',
    call: '#D99A32',
    calendar: '#6D5CE7',
    screen: '#45D6C5',
    shared: '#7894FF',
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
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  titleLarge: { fontSize: 25, fontWeight: '700' as const, color: colors.textPrimary, letterSpacing: -0.3 },
  titleMedium: { fontSize: 18, fontWeight: '700' as const, color: colors.textPrimary, letterSpacing: -0.2 },
  titleSmall: { fontSize: 15, fontWeight: '600' as const, color: colors.textPrimary },
  body: { fontSize: 14, fontWeight: '400' as const, color: colors.textSecondary, lineHeight: 20 },
  caption: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted },
};

export const memoSpherePaperTheme: MD3Theme = {
  ...MD3DarkTheme,
  roundness: radius.md,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#7894FF',
    onPrimary: '#090F1E',
    primaryContainer: '#1B2740',
    onPrimaryContainer: '#F3F6FF',
    secondary: '#A78BFA',
    onSecondary: '#090F1E',
    secondaryContainer: '#232F4D',
    onSecondaryContainer: '#F3F6FF',
    tertiary: '#45D6C5',
    background: '#090F1E',
    surface: '#121B2D',
    surfaceVariant: '#1B2740',
    onSurface: '#F3F6FF',
    onSurfaceVariant: '#A7B3C8',
    outline: '#2B3957',
    backdrop: 'rgba(4, 7, 16, 0.80)',
    elevation: {
      ...MD3DarkTheme.colors.elevation,
      level0: 'transparent',
      level1: '#121B2D',
      level2: '#162136',
      level3: '#1B2740',
      level4: '#202E4C',
      level5: '#253557',
    },
    error: '#E56A78',
  },
};

export const memoSphereLightPaperTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: radius.md,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#3657C8',
    onPrimary: '#FFFFFF',
    primaryContainer: '#E8EEFC',
    onPrimaryContainer: '#17233B',
    secondary: '#6D5CE7',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#EFEBFD',
    onSecondaryContainer: '#17233B',
    tertiary: '#0F9D91',
    background: '#F4F7FC',
    surface: '#FFFFFF',
    surfaceVariant: '#EDF2FA',
    onSurface: '#17233B',
    onSurfaceVariant: '#64748B',
    outline: '#CBD5E1',
    outlineVariant: '#DCE4F0',
    backdrop: 'rgba(15, 23, 42, 0.50)',
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: 'transparent',
      level1: '#FFFFFF',
      level2: '#FFFFFF',
      level3: '#FFFFFF',
      level4: '#F4F7FC',
      level5: '#EDF2FA',
    },
    error: '#D9485F',
  },
};

export const navigationTheme: NavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: '#7894FF',
    background: '#090F1E',
    card: '#121B2D',
    text: '#F3F6FF',
    border: '#2B3957',
    notification: '#45D6C5',
  },
};

export const lightNavigationTheme: NavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#3657C8',
    background: '#F4F7FC',
    card: '#FFFFFF',
    text: '#17233B',
    border: '#DCE4F0',
    notification: '#0F9D91',
  },
};

export const theme = {
  colors,
  spacing,
  radius,
  typography,
};
