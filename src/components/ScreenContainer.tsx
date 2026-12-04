import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AmbientAurora } from './ui/AmbientAurora';
import { useAppPalette } from '../theme/useAppPalette';
import { theme } from '../theme';

interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  hasTabBar?: boolean;
  style?: ViewStyle;
}

export function ScreenContainer({
  children,
  scrollable = true,
  hasTabBar = true,
  style,
}: ScreenContainerProps) {
  const p = useAppPalette();
  const insets = useSafeAreaInsets();
  const bottomPad = hasTabBar ? 112 + insets.bottom : 32 + insets.bottom;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: p.bg }]} edges={['top', 'left', 'right']}>
      <AmbientAurora />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      >
        {scrollable ? (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad }, style]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.padded, { paddingBottom: bottomPad }, style]}>
            {children}
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    overflow: 'hidden',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  padded: {
    padding: theme.spacing.lg,
  },
});
