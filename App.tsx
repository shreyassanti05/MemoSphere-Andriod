import React from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, Text } from 'react-native-paper';
import { QueryClientProvider } from '@tanstack/react-query';
import { NavigationContainer } from '@react-navigation/native';
import {
  lightNavigationTheme,
  memoSphereLightPaperTheme,
  memoSpherePaperTheme,
  navigationTheme,
  theme,
} from './src/theme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { queryClient } from './src/api/queryClient';
import { ENV } from './src/config/env';
import { useThemeStore } from './src/store/useThemeStore';

function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <View style={styles.errorContainer}>
      <Text style={styles.errorTitle}>Configuration Error</Text>
      <Text style={styles.errorBody}>{message}</Text>
      <Text style={styles.errorHint}>
        Update your local .env file with a valid EXPO_PUBLIC_API_URL (e.g.
        http://10.243.18.120:8000) and restart Expo with npx expo start -c.
      </Text>
    </View>
  );
}

export default function App() {
  const mode = useThemeStore((s) => s.mode);
  const paperTheme = mode === 'dark' ? memoSpherePaperTheme : memoSphereLightPaperTheme;
  const navTheme = mode === 'dark' ? navigationTheme : lightNavigationTheme;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <PaperProvider theme={paperTheme}>
          {ENV.configError ? (
            <ConfigErrorScreen message={ENV.configError} />
          ) : (
            <NavigationContainer theme={navTheme}>
              <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
              <RootNavigator />
            </NavigationContainer>
          )}
        </PaperProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
    gap: theme.spacing.md,
  },
  errorTitle: {
    ...theme.typography.titleLarge,
    color: theme.colors.danger,
  },
  errorBody: {
    ...theme.typography.body,
    textAlign: 'center',
    color: theme.colors.textPrimary,
  },
  errorHint: {
    ...theme.typography.caption,
    textAlign: 'center',
  },
});
