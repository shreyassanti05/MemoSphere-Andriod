import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuthStore } from '../../store/useAuthStore';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const mockLogin = useAuthStore((s) => s.mockLogin);

  const handleMockLogin = () => {
    // TEMPORARY DAY 1 MOCK LOGIN — NOT REAL AUTHENTICATION.
    // Real backend JWT login + SecureStore token storage will be wired in Day 2.
    if (!email.trim()) {
      setError('Enter any email to preview the Dashboard (Day 1 mock login).');
      return;
    }
    setError('');
    mockLogin(email);
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.brandHeader}>
        <View style={styles.logoBadge}>
          <MaterialCommunityIcons name="sphere" size={32} color="#FFFFFF" />
        </View>
        <Text style={styles.brandTitle}>MemoSphere</Text>
        <Text style={styles.brandSubtitle}>
          Your unified AI personal assistant
        </Text>
      </View>

      <SurfaceCard style={styles.card}>
        <Text style={styles.cardTitle}>Sign In</Text>
        <Text style={styles.mockNotice}>
          Day 1 Preview: Mock login only (backend auth connects next).
        </Text>

        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />

        <TextInput
          label="Password"
          value={password}
          onChangeText={setPassword}
          mode="outlined"
          secureTextEntry={!showPassword}
          right={
            <TextInput.Icon
              icon={showPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowPassword((prev) => !prev)}
            />
          }
          style={styles.input}
        />

        {error ? <HelperText type="error">{error}</HelperText> : null}

        <Button
          mode="contained"
          onPress={handleMockLogin}
          style={styles.loginButton}
          contentStyle={styles.loginButtonContent}
        >
          Login (Mock Preview)
        </Button>

        <View style={styles.linksRow}>
          <Button
            mode="text"
            compact
            onPress={() => navigation.navigate('Register')}
          >
            Create account
          </Button>
          <Button
            mode="text"
            compact
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            Forgot password?
          </Button>
        </View>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  brandTitle: {
    ...theme.typography.titleLarge,
    fontSize: 28,
  },
  brandSubtitle: {
    ...theme.typography.body,
    marginTop: theme.spacing.xs,
  },
  card: {
    gap: theme.spacing.sm,
  },
  cardTitle: {
    ...theme.typography.titleMedium,
  },
  mockNotice: {
    ...theme.typography.caption,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  input: {
    backgroundColor: theme.colors.surfaceSolid,
  },
  loginButton: {
    marginTop: theme.spacing.sm,
    borderRadius: theme.radius.md,
  },
  loginButtonContent: {
    paddingVertical: 6,
  },
  linksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.xs,
  },
});
