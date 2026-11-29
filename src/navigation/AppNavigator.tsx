import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AppStackParamList } from './types';
import { MainTabNavigator } from './MainTabNavigator';
import { SettingsNavigator } from './SettingsNavigator';
import { useRealtimeSync } from '../hooks/useRealtimeSync';
import { useShareReceiver } from '../hooks/useShareReceiver';
import { ActiveAlarmModal } from '../components/alarms/ActiveAlarmModal';

const Stack = createNativeStackNavigator<AppStackParamList>();

export function AppNavigator() {
  useRealtimeSync();
  useShareReceiver();

  return (
    <>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabNavigator} />
        <Stack.Screen name="Settings" component={SettingsNavigator} />
      </Stack.Navigator>
      <ActiveAlarmModal />
    </>
  );
}
