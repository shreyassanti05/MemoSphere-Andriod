import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Button, HelperText, Snackbar, Text, TextInput } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { authApi } from '../../api/endpoints/auth.api';
import { ApiError } from '../../types/contracts';
import { theme } from '../../theme';

export function ProfileScreen() {
  const { user, isPreviewSession, updateUser, logout } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState('');

  const handleSave = async () => {
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    setError(null);

    if (isPreviewSession) {
      if (user) updateUser({ ...user, full_name: trimmed });
      setSnackbar('Updated locally in Preview Mode (connect backend to persist).');
      return;
    }

    setSaving(true);
    try {
      const updated = await authApi.updateMe({ full_name: trimmed });
      updateUser(updated);
      setSnackbar('Profile saved.');
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <SurfaceCard style={styles.card}>
        <Text style={styles.title}>Account Information</Text>
        <TextInput
          label="Email"
          value={user?.email || ''}
          mode="outlined"
          disabled
          style={styles.input}
        />
        <TextInput
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          mode="outlined"
          disabled={saving}
          style={styles.input}
        />
        {error ? <HelperText type="error">{error}</HelperText> : null}

        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          style={styles.btn}
        >
          Save Changes
        </Button>
      </SurfaceCard>

      <Button
        mode="outlined"
        icon="logout"
        textColor={theme.colors.danger}
        onPress={logout}
        style={styles.logoutBtn}
      >
        Log Out
      </Button>

      <Snackbar visible={Boolean(snackbar)} onDismiss={() => setSnackbar('')} duration={2600}>
        {snackbar}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: theme.spacing.sm,
  },
  title: {
    ...theme.typography.titleMedium,
  },
  input: {
    backgroundColor: theme.colors.surfaceSolid,
  },
  btn: {
    marginTop: theme.spacing.xs,
    borderRadius: theme.radius.md,
  },
  logoutBtn: {
    borderColor: theme.colors.danger,
    borderRadius: theme.radius.md,
  },
});
