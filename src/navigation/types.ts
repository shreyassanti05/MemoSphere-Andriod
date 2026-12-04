import { NavigatorScreenParams } from '@react-navigation/native';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
};

export type MainTabParamList = {
  Dashboard: undefined;
  Assistant: undefined;
  Memory: undefined;
  Approvals: undefined;
  Alarms: undefined;
};

export type SettingsStackParamList = {
  SettingsHome: undefined;
  Profile: undefined;
  Privacy: undefined;
  DataControls: undefined;
  Timeline: undefined;
  Intelligence: undefined;
  Projects: undefined;
  WeeklyReview: undefined;
  Remember: { initialText?: string } | undefined;
  Permissions: undefined;
  Integrations: undefined;
};

export type AppStackParamList = {
  MainTabs: undefined;
  Settings: NavigatorScreenParams<SettingsStackParamList> | undefined;
  ContactDetails: { contactName: string; linkedBy?: string };
};
