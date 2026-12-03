import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SettingsStackParamList } from './types';
import { SettingsHomeScreen } from '../screens/settings/SettingsHomeScreen';
import { ProfileScreen } from '../screens/settings/ProfileScreen';
import { PrivacyScreen } from '../screens/settings/PrivacyScreen';
import { DataControlsScreen } from '../screens/settings/DataControlsScreen';
import { TimelineScreen } from '../screens/settings/TimelineScreen';
import { IntelligenceScreen } from '../screens/settings/IntelligenceScreen';
import { ProjectsScreen } from '../screens/settings/ProjectsScreen';
import { WeeklyReviewScreen } from '../screens/settings/WeeklyReviewScreen';
import { RememberScreen } from '../screens/settings/RememberScreen';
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
        name="DataControls"
        component={DataControlsScreen}
        options={{ title: 'Privacy & Data Controls' }}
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
        name="Projects"
        component={ProjectsScreen}
        options={{ title: 'Projects & Life Areas' }}
      />
      <Stack.Screen
        name="WeeklyReview"
        component={WeeklyReviewScreen}
        options={{ title: 'Weekly Review' }}
      />
      <Stack.Screen
        name="Remember"
        component={RememberScreen}
        options={{ title: 'Remember This' }}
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
