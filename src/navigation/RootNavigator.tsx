import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { useAuth } from '../features/auth/hooks/useAuth';
import { LoadingState } from '../components/common/LoadingState';
import { theme } from '../theme';

export function RootNavigator() {
  const { status, hydrated, bootstrapSession } = useAuth();

  useEffect(() => {
    bootstrapSession();
  }, [bootstrapSession]);

  if (!hydrated || status === 'loading') {
    return (
      <View style={styles.splash}>
        <LoadingState message="Restoring your MemoSphere session..." />
      </View>
    );
  }

  return status === 'authenticated' ? <AppNavigator /> : <AuthNavigator />;
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
