import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, HelperText, Text, TextInput } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { registerFormSchema } from '../../features/auth/validation';
import { useAppPalette } from '../../theme/useAppPalette';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const p = useAppPalette();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const { register, isSubmitting, authError, clearAuthError } = useAuth();

  const handleRegister = async () => {
    clearAuthError();
    const parsed = registerFormSchema.safeParse({
      full_name: fullName,
      email,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message || 'Check your registration details.');
      return;
    }
    setFieldError(null);
    await register(parsed.data.full_name, parsed.data.email, parsed.data.password);
  };

  const displayError = fieldError || authError;

  return (
    <ScreenContainer hasTabBar={false} style={styles.container}>
      <SurfaceCard style={styles.card}>
        <Text style={[styles.title, { color: p.textPrimary }]}>
          Create your MemoSphere account
        </Text>
        <Text style={[styles.subtitle, { color: p.textSecondary }]}>
          Connects directly to your shared FastAPI backend.
        </Text>

        <TextInput
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          mode="outlined"
          disabled={isSubmitting}
          textColor={p.textPrimary}
          outlineColor={p.glassBorder}
          activeOutlineColor={p.accent}
          style={{ backgroundColor: p.inputBg }}
        />

        <TextInput
          label="Email"
          value={email}
          onChangeText={setEmail}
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
          onChangeText={setPassword}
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

        <TextInput
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          mode="outlined"
          secureTextEntry={!showPassword}
          disabled={isSubmitting}
          textColor={p.textPrimary}
          outlineColor={p.glassBorder}
          activeOutlineColor={p.accent}
          style={{ backgroundColor: p.inputBg }}
        />

        {displayError ? <HelperText type="error">{displayError}</HelperText> : null}

        <Button
          mode="contained"
          onPress={handleRegister}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.submitBtn}
        >
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </Button>

        <Button
          mode="text"
          textColor={p.accent}
          disabled={isSubmitting}
          onPress={() => navigation.goBack()}
        >
          Already have an account? Sign in
        </Button>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: 'center' },
  card: { gap: theme.spacing.sm },
  title: { fontSize: 18, fontWeight: '700' },
  subtitle: { fontSize: 13, lineHeight: 19, marginBottom: theme.spacing.xs },
  submitBtn: { marginTop: theme.spacing.sm, borderRadius: theme.radius.md },
});
