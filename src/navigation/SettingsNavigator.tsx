import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SettingsStackParamList } from './types';
import { SettingsHomeScreen } from '../screens/settings/SettingsHomeScreen';
import { ProfileScreen } from '../screens/settings/ProfileScreen';
import { PrivacyScreen } from '../screens/settings/PrivacyScreen';
import { TimelineScreen } from '../screens/settings/TimelineScreen';
import { IntelligenceScreen } from '../screens/settings/IntelligenceScreen';
import { PermissionsScreen } from '../screens/settings/PermissionsScreen';
import { IntegrationsScreen } from '../screens/settings/IntegrationsScreen';

const Stack = createNativeStackNavigator<SettingsStackParamList>();

export function SettingsNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="SettingsHome"
      screenOptions={{ headerShadowVisible: false }}
    >
      <Stack.Screen
        name="SettingsHome"
        component={SettingsHomeScreen}
        options={{ title: 'Account & Settings' }}
      />
      <Stack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
      <Stack.Screen
        name="Privacy"
        component={PrivacyScreen}
        options={{ title: 'Focus, Privacy & Alarms' }}
      />
      <Stack.Screen
        name="Timeline"
        component={TimelineScreen}
        options={{ title: 'Personal Context Timeline' }}
      />
      <Stack.Screen
        name="Intelligence"
        component={IntelligenceScreen}
        options={{ title: 'Local Intelligence Status' }}
      />
      <Stack.Screen
        name="Permissions"
        component={PermissionsScreen}
        options={{ title: 'Permissions & Capture Test' }}
      />
      <Stack.Screen
        name="Integrations"
        component={IntegrationsScreen}
        options={{ title: 'Integrations' }}
      />
    </Stack.Navigator>
  );
}
