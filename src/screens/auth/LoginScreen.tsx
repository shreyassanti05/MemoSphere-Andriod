import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Divider, HelperText, Text, TextInput } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AuthStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { loginFormSchema } from '../../features/auth/validation';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const { login, enterPreviewSession, isSubmitting, authError, clearAuthError } = useAuth();

  const handleLogin = async () => {
    clearAuthError();
    const parsed = loginFormSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message || 'Check your email and password.');
      return;
    }
    setFieldError(null);
    await login(parsed.data.email, parsed.data.password);
  };

  const displayError = fieldError || authError;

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

        <TextInput
          label="Email"
          value={email}
          onChangeText={(val) => {
            setEmail(val);
            if (fieldError) setFieldError(null);
          }}
          mode="outlined"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          disabled={isSubmitting}
          style={styles.input}
        />

        <TextInput
          label="Password"
          value={password}
          onChangeText={(val) => {
            setPassword(val);
            if (fieldError) setFieldError(null);
          }}
          mode="outlined"
          secureTextEntry={!showPassword}
          disabled={isSubmitting}
          right={
            <TextInput.Icon
              icon={showPassword ? 'eye-off' : 'eye'}
              onPress={() => setShowPassword((prev) => !prev)}
            />
          }
          style={styles.input}
        />

        {displayError ? <HelperText type="error">{displayError}</HelperText> : null}

        <Button
          mode="contained"
          onPress={handleLogin}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.loginButton}
          contentStyle={styles.loginButtonContent}
        >
          {isSubmitting ? 'Signing in...' : 'Login'}
        </Button>

        <View style={styles.linksRow}>
          <Button
            mode="text"
            compact
            disabled={isSubmitting}
            onPress={() => navigation.navigate('Register')}
          >
            Create account
          </Button>
          <Button
            mode="text"
            compact
            disabled={isSubmitting}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            Forgot password?
          </Button>
        </View>

        <Divider style={styles.divider} />

        <Button
          mode="outlined"
          compact
          disabled={isSubmitting}
          onPress={() => enterPreviewSession(email)}
        >
          Continue in Preview Mode (Backend Offline)
        </Button>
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
  divider: {
    marginVertical: theme.spacing.xs,
  },
});
