import React, { useEffect, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { MainTabParamList } from './types';
import { useAppPalette } from '../theme/useAppPalette';
import { useReduceMotion } from '../hooks/useReduceMotion';
import { DashboardScreen } from '../screens/main/DashboardScreen';
import { AssistantScreen } from '../screens/main/AssistantScreen';
import { MemoryScreen } from '../screens/main/MemoryScreen';
import { ApprovalsScreen } from '../screens/main/ApprovalsScreen';
import { AlarmsScreen } from '../screens/main/AlarmsScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

const TAB_META: Record<
  keyof MainTabParamList,
  {
    label: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    activeIcon: keyof typeof MaterialCommunityIcons.glyphMap;
  }
> = {
  Dashboard: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  Memory: { label: 'Memory', icon: 'brain', activeIcon: 'brain' },
  Assistant: { label: 'AI', icon: 'star-four-points', activeIcon: 'star-four-points' },
  Approvals: { label: 'Approvals', icon: 'shield-check-outline', activeIcon: 'shield-check' },
  Alarms: { label: 'Alarms', icon: 'alarm', activeIcon: 'alarm' },
};

function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const p = useAppPalette();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const [barWidth, setBarWidth] = useState(0);
  const indicatorX = useRef(new Animated.Value(0)).current;
  const centerScale = useRef(new Animated.Value(1)).current;
  const glowPulse = useRef(new Animated.Value(0)).current;

  const tabCount = state.routes.length;
  const tabWidth = barWidth > 0 ? barWidth / tabCount : 0;

  useEffect(() => {
    if (reduceMotion) {
      glowPulse.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1, duration: 2200, useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, glowPulse]);

  useEffect(() => {
    if (tabWidth <= 0) return;
    const target = state.index * tabWidth;
    if (reduceMotion) {
      indicatorX.setValue(target);
    } else {
      Animated.spring(indicatorX, {
        toValue: target,
        useNativeDriver: true,
        speed: 22,
        bounciness: 6,
      }).start();
    }
  }, [state.index, tabWidth, reduceMotion, indicatorX]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setBarWidth(w);
    if (w > 0) {
      indicatorX.setValue(state.index * (w / tabCount));
    }
  };

  const pulseCenter = () => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.spring(centerScale, { toValue: 0.9, useNativeDriver: true, speed: 45, bounciness: 4 }),
      Animated.spring(centerScale, { toValue: 1, useNativeDriver: true, speed: 24, bounciness: 8 }),
    ]).start();
  };

  const indicatorGlow = glowPulse.interpolate({ inputRange: [0, 1], outputRange: [0.65, 1] });

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.barWrap,
        {
          bottom: Math.max(12, insets.bottom + 8),
          backgroundColor: p.isDark ? 'rgba(17, 24, 44, 0.84)' : 'rgba(255, 255, 255, 0.90)',
          borderColor: p.isDark ? 'rgba(148, 174, 255, 0.28)' : '#DCE3F0',
          shadowColor: p.isDark ? '#6485F5' : '#0F172A',
          shadowOpacity: p.isDark ? 0.28 : 0.12,
        },
      ]}
    >
      {/* Frosted glass top specular rim */}
      <View
        pointerEvents="none"
        style={[
          styles.barTopRim,
          { backgroundColor: p.isDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.96)' },
        ]}
      />

      {/* Animated sliding glass active-tab pill */}
      {tabWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.slidingIndicator,
            {
              width: Math.max(36, tabWidth - 14),
              backgroundColor: p.isDark ? 'rgba(100, 133, 245, 0.24)' : p.accentSoft,
              borderColor: p.isDark ? 'rgba(53, 214, 232, 0.35)' : 'rgba(69, 105, 216, 0.22)',
              opacity: indicatorGlow,
              transform: [{ translateX: Animated.add(indicatorX, 7) }],
            },
          ]}
        >
          <View style={[styles.indicatorTopDot, { backgroundColor: p.tabActive }]} />
        </Animated.View>
      ) : null}

      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const routeName = route.name as keyof MainTabParamList;
        const meta = TAB_META[routeName];
        const isCenter = routeName === 'Assistant';

        const onPress = () => {
          if (isCenter) pulseCenter();
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            onPress={onPress}
            style={styles.tabItem}
          >
            {isCenter ? (
              <Animated.View
                style={[
                  styles.centerOrb,
                  {
                    backgroundColor: isFocused ? p.accentSecondary : p.accent,
                    borderColor: p.isDark ? 'rgba(255, 255, 255, 0.45)' : '#E8EDFA',
                    shadowColor: p.accent,
                    transform: [{ scale: centerScale }],
                  },
                ]}
              >
                <MaterialCommunityIcons name="star-four-points" size={20} color="#FFFFFF" />
              </Animated.View>
            ) : (
              <MaterialCommunityIcons
                name={isFocused ? meta.activeIcon : meta.icon}
                size={21}
                color={isFocused ? p.tabActive : p.tabInactive}
              />
            )}
            <Text
              style={[
                styles.tabLabel,
                {
                  color: isFocused ? p.tabActive : p.tabInactive,
                  marginTop: isCenter ? 2 : 3,
                },
              ]}
              numberOfLines={1}
            >
              {meta.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <FloatingTabBar {...props} />}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Memory" component={MemoryScreen} />
      <Tab.Screen name="Assistant" component={AssistantScreen} />
      <Tab.Screen name="Approvals" component={ApprovalsScreen} />
      <Tab.Screen name="Alarms" component={AlarmsScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    height: 66,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 18,
    elevation: 10,
  },
  barTopRim: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1.2,
    borderRadius: 2,
  },
  slidingIndicator: {
    position: 'absolute',
    top: 7,
    bottom: 7,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
  },
  indicatorTopDot: {
    width: 18,
    height: 2.5,
    borderRadius: 2,
    marginTop: 2,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOrb: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginTop: -18,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 8,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
});
