import { useThemeStore } from '../store/useThemeStore';

export interface AppPalette {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceSolid: string;
  surfaceElevated: string;
  inputBg: string;
  glassBg: string;
  glassSheetBg: string;
  glassBorder: string;
  glassSpecular: string;
  accent: string;
  accentSecondary: string;
  accentSoft: string;
  aiViolet: string;
  aiVioletSoft: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  pillBg: string;
  pillBorder: string;
  pillActiveBg: string;
  pillActiveText: string;
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
  divider: string;
  auroraTop: string;
  auroraRingBorder: string;
  auroraRingBg: string;
  auroraMid: string;
  auroraBottom: string;
  metricBoxBg: string;
  userBubbleBg: string;
  assistantBubbleBg: string;
  iconCircleBg: string;
  dialogBg: string;
  dialogBorder: string;
  dialogInputBg: string;
}

const DARK_PALETTE: AppPalette = {
  isDark: true,
  bg: '#090F1E',
  surface: '#121B2D',
  surfaceSolid: '#121B2D',
  surfaceElevated: '#1B2740',
  inputBg: '#1B2740',
  glassBg: '#121B2D',
  glassSheetBg: '#0E1627',
  glassBorder: '#2B3957',
  glassSpecular: 'rgba(243, 246, 255, 0.10)',
  accent: '#7894FF',
  accentSecondary: '#45D6C5',
  accentSoft: 'rgba(120, 148, 255, 0.18)',
  aiViolet: '#A78BFA',
  aiVioletSoft: 'rgba(167, 139, 250, 0.18)',
  textPrimary: '#F3F6FF',
  textSecondary: '#A7B3C8',
  textMuted: '#8591A8',
  success: '#31C48D',
  successSoft: 'rgba(49, 196, 141, 0.16)',
  warning: '#F5B942',
  warningSoft: '#493719',
  danger: '#E56A78',
  dangerSoft: 'rgba(229, 106, 120, 0.16)',
  pillBg: '#121B2D',
  pillBorder: '#2B3957',
  pillActiveBg: '#7894FF',
  pillActiveText: '#090F1E',
  tabBarBg: '#121B2D',
  tabBarBorder: '#2B3957',
  tabActive: '#7894FF',
  tabInactive: '#8591A8',
  divider: '#222F4A',
  auroraTop: 'rgba(120, 148, 255, 0.12)',
  auroraRingBorder: 'transparent',
  auroraRingBg: 'transparent',
  auroraMid: 'rgba(69, 214, 197, 0.08)',
  auroraBottom: 'rgba(167, 139, 250, 0.09)',
  metricBoxBg: '#1B2740',
  userBubbleBg: '#7894FF',
  assistantBubbleBg: '#121B2D',
  iconCircleBg: '#1B2740',
  dialogBg: '#1B2740',
  dialogBorder: '#3B4E75',
  dialogInputBg: '#0E1526',
};

const LIGHT_AURORA_INDIGO_PALETTE: AppPalette = {
  isDark: false,
  bg: '#F4F7FC',
  surface: '#FFFFFF',
  surfaceSolid: '#FFFFFF',
  surfaceElevated: '#EDF2FA',
  inputBg: '#EDF2FA',
  glassBg: '#FFFFFF',
  glassSheetBg: '#EDF2FA',
  glassBorder: '#DCE4F0',
  glassSpecular: 'transparent',
  accent: '#3657C8',
  accentSecondary: '#0F9D91',
  accentSoft: '#E8EEFC',
  aiViolet: '#6D5CE7',
  aiVioletSoft: '#EFEBFD',
  textPrimary: '#17233B',
  textSecondary: '#64748B',
  textMuted: '#64748B',
  success: '#16866B',
  successSoft: '#E6F5F0',
  warning: '#946200',
  warningSoft: '#FFF4D8',
  danger: '#D9485F',
  dangerSoft: '#FCECEF',
  pillBg: '#FFFFFF',
  pillBorder: '#DCE4F0',
  pillActiveBg: '#3657C8',
  pillActiveText: '#FFFFFF',
  tabBarBg: '#FFFFFF',
  tabBarBorder: '#DCE4F0',
  tabActive: '#3657C8',
  tabInactive: '#64748B',
  divider: '#E4EAF4',
  auroraTop: 'transparent',
  auroraRingBorder: 'transparent',
  auroraRingBg: 'transparent',
  auroraMid: 'transparent',
  auroraBottom: 'transparent',
  metricBoxBg: '#EDF2FA',
  userBubbleBg: '#3657C8',
  assistantBubbleBg: '#FFFFFF',
  iconCircleBg: '#E8EEFC',
  dialogBg: '#FFFFFF',
  dialogBorder: '#CBD5E1',
  dialogInputBg: '#EDF2FA',
};

export function useAppPalette(): AppPalette {
  const mode = useThemeStore((s) => s.mode);
  return mode === 'dark' ? DARK_PALETTE : LIGHT_AURORA_INDIGO_PALETTE;
}
