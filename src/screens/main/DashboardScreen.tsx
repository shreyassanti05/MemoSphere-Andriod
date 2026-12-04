import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Chip, Divider, IconButton, Text } from 'react-native-paper';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { CompositeScreenProps } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AppStackParamList, MainTabParamList, SettingsStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { GlassCard } from '../../components/ui/GlassCard';
import { AiOrb } from '../../components/ui/AiOrb';
import { AnimatedCounter } from '../../components/ui/AnimatedCounter';
import { LoadingState } from '../../components/common/LoadingState';
import { OfflineBanner } from '../../components/common/OfflineBanner';
import { DailyBriefingCard } from '../../components/dashboard/DailyBriefingCard';
import { ObserverPanel } from '../../features/observer/components/ObserverPanel';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { useAppModeStore } from '../../store/useAppModeStore';
import { useBackendHealth, ConnectionStatus } from '../../hooks/useBackendHealth';
import { DailyBriefing, dashboardApi, DashboardSummary } from '../../api/endpoints/dashboard.api';
import { MOCK_DASHBOARD_OVERVIEW } from '../../features/dashboard/dashboard.mock';
import { ApiError } from '../../types/contracts';
import { useAppPalette } from '../../theme/useAppPalette';
import { useReduceMotion } from '../../hooks/useReduceMotion';

const MEMOSPHERE_LOGO = require('../../../assets/memosphere-logo.png');
const DRAWER_WIDTH = Math.min(300, Math.round(Dimensions.get('window').width * 0.8));

type Props = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Dashboard'>,
  NativeStackScreenProps<AppStackParamList>
>;

interface DrawerItem {
  label: string;
  subtitle: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  target:
    | { kind: 'tab'; tab: keyof MainTabParamList }
    | { kind: 'settings'; screen: keyof SettingsStackParamList };
}

const SIDEBAR_ITEMS: DrawerItem[] = [
  {
    label: 'AI Chat',
    subtitle: 'Ask MemoSphere with your memory',
    icon: 'star-four-points',
    target: { kind: 'tab', tab: 'Assistant' },
  },
  {
    label: 'Remember This',
    subtitle: 'Quick capture note, link, or reminder',
    icon: 'bookmark-plus-outline',
    target: { kind: 'settings', screen: 'Remember' },
  },
  {
    label: 'Projects & Life Areas',
    subtitle: 'Work, Studies, Family & projects',
    icon: 'folder-multiple-outline',
    target: { kind: 'settings', screen: 'Projects' },
  },
  {
    label: 'Weekly Review',
    subtitle: 'Completed work & next priorities',
    icon: 'calendar-check-outline',
    target: { kind: 'settings', screen: 'WeeklyReview' },
  },
  {
    label: 'Personal Context Timeline',
    subtitle: 'Activity log & event history',
    icon: 'timeline-clock-outline',
    target: { kind: 'settings', screen: 'Timeline' },
  },
  {
    label: 'Privacy & Data Controls',
    subtitle: 'Master Pause, Export & Account',
    icon: 'lock-check-outline',
    target: { kind: 'settings', screen: 'DataControls' },
  },
  {
    label: 'Local Intelligence',
    subtitle: 'OCR, MiniLM Search & Priority ML',
    icon: 'cpu-64-bit',
    target: { kind: 'settings', screen: 'Intelligence' },
  },
];

export function DashboardScreen({ navigation }: Props) {
  const p = useAppPalette();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { user, isPreviewSession } = useAuth();
  const previewMode = useAppModeStore((s) => s.previewMode);
  const setPreviewMode = useAppModeStore((s) => s.setPreviewMode);
  const [briefingDismissed, setBriefingDismissed] = useState(false);

  const [drawerVisible, setDrawerVisible] = useState(false);
  const drawerAnim = useRef(new Animated.Value(0)).current;

  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  const { status, error, retry } = useBackendHealth();

  const statusMeta: Record<
    ConnectionStatus,
    { label: string; color: string; bg: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }
  > = {
    connected: { label: 'Live', color: p.accentSecondary, bg: p.accentSoft, icon: 'circle' },
    connecting: { label: 'Syncing', color: p.accent, bg: p.accentSoft, icon: 'sync' },
    unavailable: { label: 'Offline', color: p.danger, bg: p.dangerSoft, icon: 'cloud-off-outline' },
    preview: { label: 'Preview', color: p.warning, bg: p.warningSoft, icon: 'flask-outline' },
  };
  const meta = statusMeta[status];

  const summaryQuery = useQuery<DashboardSummary, ApiError>({
    queryKey: ['dashboard-summary'],
    queryFn: dashboardApi.getSummary,
    enabled: !previewMode && status === 'connected',
  });

  const briefingQuery = useQuery<DailyBriefing, ApiError>({
    queryKey: ['daily-briefing', userTimezone],
    queryFn: () => dashboardApi.getBriefing(userTimezone),
    enabled: !previewMode && status === 'connected' && !briefingDismissed,
  });

  const pendingCount = previewMode
    ? MOCK_DASHBOARD_OVERVIEW.pendingSuggestions
    : summaryQuery.data?.pending_suggestions ?? 0;
  const alarmsCount = previewMode
    ? MOCK_DASHBOARD_OVERVIEW.upcomingAlarms
    : summaryQuery.data?.upcoming_alarms ?? 0;
  const memoriesCount = previewMode
    ? MOCK_DASHBOARD_OVERVIEW.recentMemoriesCount
    : summaryQuery.data?.recent_memories_count ?? 0;

  const firstName = user?.full_name ? user.full_name.split(' ')[0] : 'there';

  useEffect(() => {
    if (!drawerVisible) return;
    if (reduceMotion) {
      drawerAnim.setValue(1);
    } else {
      Animated.timing(drawerAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [drawerVisible, reduceMotion, drawerAnim]);

  const closeDrawer = (afterClose?: () => void) => {
    if (reduceMotion) {
      drawerAnim.setValue(0);
      setDrawerVisible(false);
      afterClose?.();
      return;
    }
    Animated.timing(drawerAnim, {
      toValue: 0,
      duration: 190,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      setDrawerVisible(false);
      afterClose?.();
    });
  };

  const handleOpenDrawer = () => {
    drawerAnim.setValue(0);
    setDrawerVisible(true);
  };

  const handleDrawerSelect = (item: DrawerItem) => {
    closeDrawer(() => {
      if (item.target.kind === 'tab') {
        navigation.navigate(item.target.tab);
      } else {
        navigation.navigate('Settings', { screen: item.target.screen });
      }
    });
  };

  const drawerTranslateX = drawerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-DRAWER_WIDTH, 0],
  });
  const backdropOpacity = drawerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <ScreenContainer>
      {/* Top Header: Left Sidebar Menu + Tappable MemoSphere Logo (-> Profile) + Greeting + Settings Gear */}
      <View style={styles.heroHeader}>
        <Pressable
          accessibilityLabel="Open Quick Access Menu"
          style={[
            styles.headerIconBtn,
            { backgroundColor: p.surfaceSolid, borderColor: p.glassBorder },
          ]}
          onPress={handleOpenDrawer}
        >
          <MaterialCommunityIcons name="menu" size={22} color={p.textPrimary} />
        </Pressable>

        <Pressable
          accessibilityLabel="Open Account Profile"
          onPress={() => navigation.navigate('Settings', { screen: 'Profile' })}
          style={({ pressed }) => [
            styles.logoBtn,
            pressed ? { opacity: 0.78 } : undefined,
          ]}
        >
          <Image source={MEMOSPHERE_LOGO} style={styles.brandLogo} />
        </Pressable>

        <View style={styles.heroText}>
          <Text style={[styles.greeting, { color: p.textPrimary }]} numberOfLines={1}>
            Hey, {firstName}!
          </Text>
          <Text style={[styles.subGreeting, { color: p.textSecondary }]} numberOfLines={1}>
            {isPreviewSession ? 'Preview Mode active' : 'Your Personal Intelligence Layer'}
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Open Settings"
          style={[
            styles.headerIconBtn,
            { backgroundColor: p.surfaceSolid, borderColor: p.glassBorder },
          ]}
          onPress={() => navigation.navigate('Settings')}
        >
          <MaterialCommunityIcons name="cog-outline" size={21} color={p.textPrimary} />
        </Pressable>
      </View>

      {/* Compact Status Bar */}
      <View style={styles.statusRow}>
        <Text style={[styles.sectionTitle, { color: p.textPrimary }]}>Overview</Text>
        <Pressable
          style={[styles.livePill, { backgroundColor: meta.bg }]}
          onPress={() => {
            retry();
            summaryQuery.refetch();
            setBriefingDismissed(false);
            briefingQuery.refetch();
          }}
        >
          <MaterialCommunityIcons name={meta.icon} size={8} color={meta.color} />
          <Text style={[styles.livePillText, { color: meta.color }]}>{meta.label}</Text>
        </Pressable>
      </View>

      {status === 'connecting' ? (
        <LoadingState message="Syncing with MemoSphere intelligence engine..." />
      ) : null}

      {status === 'unavailable' ? (
        <OfflineBanner
          message={error?.message}
          onRetry={retry}
          onEnablePreview={() => setPreviewMode(true)}
        />
      ) : null}

      {!previewMode && !briefingDismissed && briefingQuery.data ? (
        <DailyBriefingCard
          briefing={briefingQuery.data}
          onDismiss={() => setBriefingDismissed(true)}
          onNavigateTab={(tab) => navigation.navigate(tab)}
        />
      ) : null}

      {/* Observation Centre above the 4-card panel */}
      <ObserverPanel onOpenApprovals={() => navigation.navigate('Approvals')} />

      {/* 4-Card Panel + Ask MemoSphere AI */}
      <View
        style={[
          styles.glassSheet,
          { backgroundColor: p.glassSheetBg, borderColor: p.glassBorder },
        ]}
      >
        <View style={styles.gridRow}>
          <GlassCard
            delay={30}
            glowColor="emerald"
            onPress={() => navigation.navigate('Approvals')}
            style={styles.featureTile}
          >
            <View style={styles.tileTop}>
              <View style={[styles.iconCircle, { backgroundColor: p.accentSoft, borderColor: p.glassBorder }]}>
                <MaterialCommunityIcons name="shield-check-outline" size={18} color={p.accent} />
              </View>
              <MaterialCommunityIcons name="arrow-top-right" size={16} color={p.textMuted} />
            </View>
            <AnimatedCounter value={pendingCount} style={[styles.tileStat, { color: p.textPrimary }]} />
            <Text style={[styles.tileHeading, { color: p.textPrimary }]}>Approvals</Text>
            <Text style={[styles.tileSub, { color: p.textSecondary }]}>Review AI actions & duplicates</Text>
          </GlassCard>

          <GlassCard
            delay={90}
            glowColor="violet"
            onPress={() => navigation.navigate('Alarms')}
            style={styles.featureTile}
          >
            <View style={styles.tileTop}>
              <View style={[styles.iconCircle, { backgroundColor: p.accentSoft, borderColor: p.glassBorder }]}>
                <MaterialCommunityIcons name="alarm" size={18} color={p.accent} />
              </View>
              <MaterialCommunityIcons name="arrow-top-right" size={16} color={p.textMuted} />
            </View>
            <AnimatedCounter value={alarmsCount} style={[styles.tileStat, { color: p.textPrimary }]} />
            <Text style={[styles.tileHeading, { color: p.textPrimary }]}>Smart Alarms</Text>
            <Text style={[styles.tileSub, { color: p.textSecondary }]}>Proactive & natural reminders</Text>
          </GlassCard>
        </View>

        <View style={styles.gridRow}>
          <GlassCard
            delay={150}
            glowColor="cyan"
            onPress={() => navigation.navigate('Memory')}
            style={styles.featureTile}
          >
            <View style={styles.tileTop}>
              <View style={[styles.iconCircle, { backgroundColor: p.accentSoft, borderColor: p.glassBorder }]}>
                <MaterialCommunityIcons name="brain" size={18} color={p.accentSecondary} />
              </View>
              <MaterialCommunityIcons name="arrow-top-right" size={16} color={p.textMuted} />
            </View>
            <AnimatedCounter value={memoriesCount} style={[styles.tileStat, { color: p.textPrimary }]} />
            <Text style={[styles.tileHeading, { color: p.textPrimary }]}>Memory Vault</Text>
            <Text style={[styles.tileSub, { color: p.textSecondary }]}>Follow-ups & contact timelines</Text>
          </GlassCard>

          <GlassCard
            delay={210}
            glowColor="violet"
            onPress={() => navigation.navigate('Settings', { screen: 'Remember' })}
            style={styles.featureTile}
          >
            <View style={styles.tileTop}>
              <View style={[styles.iconCircle, { backgroundColor: p.accentSoft, borderColor: p.glassBorder }]}>
                <MaterialCommunityIcons name="bookmark-plus-outline" size={18} color={p.accent} />
              </View>
              <MaterialCommunityIcons name="arrow-top-right" size={16} color={p.textMuted} />
            </View>
            <Text style={[styles.tileActionHeading, { color: p.textPrimary }]}>Remember</Text>
            <Text style={[styles.tileSub, { color: p.textSecondary }]}>Save a note, link, or reminder</Text>
          </GlassCard>
        </View>

        <Pressable
          style={[
            styles.newChatPill,
            { backgroundColor: p.accent, borderColor: p.accent },
          ]}
          onPress={() => navigation.navigate('Assistant')}
        >
          <Text style={[styles.newChatText, { color: p.pillActiveText }]}>Ask MemoSphere AI</Text>
          <AiOrb
            size={34}
            state={status === 'connecting' ? 'thinking' : status === 'unavailable' ? 'paused' : 'idle'}
          />
        </Pressable>
      </View>

      {previewMode ? (
        <SurfaceCard style={styles.previewCard}>
          <Text style={[styles.subGreeting, { color: p.textSecondary }]}>Preview Mode active</Text>
          <Chip compact selected onPress={() => setPreviewMode(false)}>
            Exit Preview
          </Chip>
        </SurfaceCard>
      ) : null}

      {/* Left Slide-Out Quick Access Sidebar Drawer */}
      <Modal
        visible={drawerVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => closeDrawer()}
      >
        <View style={styles.modalRoot}>
          <Animated.View
            style={[
              styles.backdrop,
              {
                backgroundColor: p.isDark ? 'rgba(4, 7, 16, 0.78)' : 'rgba(15, 23, 42, 0.45)',
                opacity: backdropOpacity,
              },
            ]}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => closeDrawer()} />
          </Animated.View>

          <Animated.View
            style={[
              styles.drawerPanel,
              {
                width: DRAWER_WIDTH,
                paddingTop: Math.max(20, insets.top + 12),
                paddingBottom: Math.max(20, insets.bottom + 12),
                backgroundColor: p.dialogBg,
                borderRightColor: p.dialogBorder,
                transform: [{ translateX: drawerTranslateX }],
              },
            ]}
          >
            <View style={styles.drawerHeader}>
              <Pressable
                style={styles.drawerProfileTap}
                onPress={() =>
                  closeDrawer(() => navigation.navigate('Settings', { screen: 'Profile' }))
                }
              >
                <Image source={MEMOSPHERE_LOGO} style={styles.drawerLogo} />
                <View style={styles.flex1}>
                  <Text style={[styles.drawerTitle, { color: p.textPrimary }]} numberOfLines={1}>
                    {user?.full_name || 'MemoSphere'}
                  </Text>
                  <Text style={[styles.drawerEmail, { color: p.textSecondary }]} numberOfLines={1}>
                    {user?.email || 'View Profile & Account'}
                  </Text>
                </View>
              </Pressable>
              <IconButton
                icon="close"
                size={20}
                iconColor={p.textSecondary}
                onPress={() => closeDrawer()}
              />
            </View>

            <Divider style={{ backgroundColor: p.divider, marginVertical: 10 }} />
            <Text style={[styles.drawerSectionLabel, { color: p.textMuted }]}>QUICK ACCESS</Text>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.drawerList}>
              {SIDEBAR_ITEMS.map((item) => (
                <Pressable
                  key={item.label}
                  onPress={() => handleDrawerSelect(item)}
                  style={({ pressed }) => [
                    styles.drawerRow,
                    {
                      backgroundColor: pressed ? p.accentSoft : 'transparent',
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.drawerIconCircle,
                      { backgroundColor: p.surfaceElevated, borderColor: p.glassBorder },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={item.icon}
                      size={18}
                      color={item.label === 'AI Chat' ? p.aiViolet : p.accent}
                    />
                  </View>
                  <View style={styles.flex1}>
                    <Text style={[styles.drawerRowTitle, { color: p.textPrimary }]}>
                      {item.label}
                    </Text>
                    <Text style={[styles.drawerRowSub, { color: p.textSecondary }]} numberOfLines={1}>
                      {item.subtitle}
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={p.textMuted} />
                </Pressable>
              ))}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  headerIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBtn: { borderRadius: 12 },
  brandLogo: { width: 40, height: 40, borderRadius: 12 },
  heroText: { flex: 1, gap: 1 },
  greeting: { fontSize: 21, fontWeight: '700', letterSpacing: -0.3 },
  subGreeting: { fontSize: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  livePillText: { fontSize: 11, fontWeight: '700' },
  glassSheet: { borderRadius: 22, borderWidth: 1, padding: 14, gap: 12 },
  gridRow: { flexDirection: 'row', gap: 12 },
  featureTile: { minHeight: 132, justifyContent: 'space-between', gap: 6 },
  tileTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  iconCircle: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tileStat: { fontSize: 26, fontWeight: '700', marginTop: 4 },
  tileHeading: { fontSize: 14, fontWeight: '700' },
  tileActionHeading: { fontSize: 17, fontWeight: '700', marginTop: 14 },
  tileSub: { fontSize: 11, lineHeight: 15 },
  newChatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 999,
    paddingLeft: 22,
    paddingRight: 8,
    paddingVertical: 6,
    marginTop: 4,
  },
  newChatText: { fontSize: 14, fontWeight: '700', letterSpacing: 0.2 },
  previewCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalRoot: { flex: 1, flexDirection: 'row' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  drawerPanel: {
    height: '100%',
    borderRightWidth: 1,
    paddingHorizontal: 14,
    shadowColor: '#000000',
    shadowOffset: { width: 6, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 16,
  },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  drawerProfileTap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  drawerLogo: { width: 42, height: 42, borderRadius: 12 },
  drawerTitle: { fontSize: 16, fontWeight: '700' },
  drawerEmail: { fontSize: 12 },
  drawerSectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, marginBottom: 6, paddingHorizontal: 4 },
  drawerList: { gap: 4, paddingBottom: 20 },
  drawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
  },
  drawerIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerRowTitle: { fontSize: 14, fontWeight: '600' },
  drawerRowSub: { fontSize: 11 },
  flex1: { flex: 1 },
});
