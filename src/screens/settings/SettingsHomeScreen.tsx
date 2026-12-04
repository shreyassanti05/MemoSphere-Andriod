import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Button, Divider, Switch, Text } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SettingsStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { GlassCard } from '../../components/ui/GlassCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useThemeStore } from '../../store/useThemeStore';
import { useAppPalette } from '../../theme/useAppPalette';

const MEMOSPHERE_LOGO = require('../../../assets/memosphere-logo.png');

type Props = NativeStackScreenProps<SettingsStackParamList, 'SettingsHome'>;

interface SettingRowProps {
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
}

function SettingRow({ icon, title, subtitle, onPress, rightElement }: SettingRowProps) {
  const p = useAppPalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        pressed ? { backgroundColor: p.accentSoft } : undefined,
      ]}
    >
      <View style={[styles.rowIconCircle, { backgroundColor: p.iconCircleBg, borderColor: p.glassBorder }]}>
        <MaterialCommunityIcons name={icon} size={18} color={p.accent} />
      </View>
      <View style={styles.rowTextWrap}>
        <Text style={[styles.rowTitle, { color: p.textPrimary }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.rowSub, { color: p.textSecondary }]} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightElement || (
        <MaterialCommunityIcons name="chevron-right" size={20} color={p.textMuted} />
      )}
    </Pressable>
  );
}

export function SettingsHomeScreen({ navigation }: Props) {
  const p = useAppPalette();
  const { user, logout, isSubmitting } = useAuth();
  const mode = useThemeStore((s) => s.mode);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const reduceMotion = useThemeStore((s) => s.reduceMotion);
  const toggleReduceMotion = useThemeStore((s) => s.toggleReduceMotion);

  return (
    <ScreenContainer hasTabBar={false}>
      <GlassCard
        delay={20}
        glowColor="violet"
        onPress={() => navigation.navigate('Intelligence')}
        style={[
          styles.heroBanner,
          {
            backgroundColor: p.isDark ? '#1B2540' : p.accent,
            borderColor: p.isDark ? '#303B54' : p.accent,
          },
        ]}
      >
        <View style={styles.heroLeft}>
          <Text style={styles.heroTitle}>MemoSphere AI</Text>
          <Text style={styles.heroSub}>
            Inspect Local OCR, MiniLM Search, and Priority Learner status
          </Text>
          <View
            style={[
              styles.heroArrowBtn,
              { backgroundColor: p.isDark ? p.accent : 'rgba(255, 255, 255, 0.22)' },
            ]}
          >
            <MaterialCommunityIcons name="arrow-top-right" size={18} color="#FFFFFF" />
          </View>
        </View>
        <Image source={MEMOSPHERE_LOGO} style={styles.heroLogo} />
      </GlassCard>

      <GlassCard delay={70} glowColor="none" style={styles.groupCard}>
        <SettingRow
          icon="lock-check-outline"
          title="Privacy & Data Controls"
          subtitle="Master Pause, Export JSON & Delete Account"
          onPress={() => navigation.navigate('DataControls')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="shield-lock-outline"
          title="Focus & Alarm Rules"
          subtitle="Quiet hours, daily cap & retention"
          onPress={() => navigation.navigate('Privacy')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="white-balance-sunny"
          title="Light Mode"
          subtitle={mode === 'light' ? 'Pearl & Indigo light theme active' : 'Midnight dark theme active'}
          rightElement={<Switch value={mode === 'light'} onValueChange={toggleMode} />}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="pause-circle-outline"
          title="Reduce Motion"
          subtitle={reduceMotion ? 'Non-essential animations paused' : 'Signature AI motion enabled'}
          rightElement={<Switch value={reduceMotion} onValueChange={toggleReduceMotion} />}
        />
      </GlassCard>

      <GlassCard delay={120} glowColor="none" style={styles.groupCard}>
        <SettingRow
          icon="bookmark-plus-outline"
          title="Remember This"
          subtitle="Quick capture note, link, or reminder"
          onPress={() => navigation.navigate('Remember')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="folder-multiple-outline"
          title="Projects & Life Areas"
          subtitle="Work, Studies, Family & custom projects"
          onPress={() => navigation.navigate('Projects')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="calendar-check-outline"
          title="Weekly Review"
          subtitle="Completed work & next week's priorities"
          onPress={() => navigation.navigate('WeeklyReview')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="timeline-clock-outline"
          title="Personal Context Timeline"
          subtitle="Detections, memories & event changes"
          onPress={() => navigation.navigate('Timeline')}
        />
      </GlassCard>

      <GlassCard delay={170} glowColor="none" style={styles.groupCard}>
        <SettingRow
          icon="account-circle-outline"
          title="Profile & Account"
          subtitle={user?.email || 'Manage profile details'}
          onPress={() => navigation.navigate('Profile')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="cellphone-check"
          title="Observation Permissions"
          subtitle="Android MediaProjection & notifications"
          onPress={() => navigation.navigate('Permissions')}
        />
        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />
        <SettingRow
          icon="connection"
          title="Connected Accounts"
          subtitle="Gmail, Calendar & WhatsApp (Sprint 7)"
          onPress={() => navigation.navigate('Integrations')}
        />
      </GlassCard>

      <Button
        mode="outlined"
        icon="logout"
        textColor={p.danger}
        loading={isSubmitting}
        disabled={isSubmitting}
        onPress={logout}
        style={[styles.logoutBtn, { borderColor: p.danger }]}
      >
        Log Out
      </Button>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  heroLeft: { flex: 1, gap: 6, paddingRight: 12 },
  heroTitle: { fontSize: 21, fontWeight: '700', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: 'rgba(241, 245, 249, 0.90)', lineHeight: 17 },
  heroArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  heroLogo: { width: 68, height: 68, borderRadius: 18 },
  groupCard: { padding: 0, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 13, gap: 12 },
  rowIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 14, fontWeight: '600' },
  rowSub: { fontSize: 11 },
  divider: { marginHorizontal: 14 },
  logoutBtn: { borderRadius: 14, marginTop: 4 },
});
