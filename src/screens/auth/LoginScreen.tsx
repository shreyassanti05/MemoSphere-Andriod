import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Button, Divider, HelperText, Text, TextInput } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { loginFormSchema } from '../../features/auth/validation';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

const MEMOSPHERE_LOGO = require('../../../assets/memosphere-logo.png');

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const p = useAppPalette();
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
    <ScreenContainer hasTabBar={false} style={styles.container}>
      <View style={styles.brandHeader}>
        <Image source={MEMOSPHERE_LOGO} style={styles.logoImage} />
        <Text style={[styles.brandTitle, { color: p.textPrimary }]}>MemoSphere</Text>
        <Text style={[styles.brandSubtitle, { color: p.textSecondary }]}>
          Your unified AI personal assistant
        </Text>
      </View>

      <SurfaceCard style={styles.card}>
        <Text style={[styles.cardTitle, { color: p.textPrimary }]}>Sign In</Text>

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
          textColor={p.textPrimary}
          outlineColor={p.glassBorder}
          activeOutlineColor={p.accent}
          style={{ backgroundColor: p.inputBg }}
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
          textColor={p.textPrimary}
          outlineColor={p.glassBorder}
          activeOutlineColor={p.accent}
          style={{ backgroundColor: p.inputBg }}
          right={
            <TextInput.Icon
              icon={showPassword ? 'eye-off' : 'eye'}
              color={p.textSecondary}
              onPress={() => setShowPassword((prev) => !prev)}
            />
          }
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
            textColor={p.accent}
            disabled={isSubmitting}
            onPress={() => navigation.navigate('Register')}
          >
            Create account
          </Button>
          <Button
            mode="text"
            compact
            textColor={p.accent}
            disabled={isSubmitting}
            onPress={() => navigation.navigate('ForgotPassword')}
          >
            Forgot password?
          </Button>
        </View>

        <Divider style={[styles.divider, { backgroundColor: p.divider }]} />

        <Button
          mode="outlined"
          compact
          textColor={p.accent}
          style={{ borderColor: p.glassBorder }}
          disabled={isSubmitting}
          onPress={() => enterPreviewSession(email)}
        >
          Continue in Preview Mode
        </Button>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  brandHeader: { alignItems: 'center', marginBottom: theme.spacing.xl },
  logoImage: { width: 72, height: 72, borderRadius: 20, marginBottom: theme.spacing.md },
  brandTitle: { fontSize: 28, fontWeight: '700', letterSpacing: -0.4 },
  brandSubtitle: { fontSize: 14, marginTop: theme.spacing.xs },
  card: { gap: theme.spacing.sm },
  cardTitle: { fontSize: 18, fontWeight: '700' },
  loginButton: { marginTop: theme.spacing.sm, borderRadius: theme.radius.md },
  loginButtonContent: { paddingVertical: 6 },
  linksRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.xs },
  divider: { marginVertical: theme.spacing.xs },
});
