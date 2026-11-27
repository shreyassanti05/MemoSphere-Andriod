import React from 'react';
import { StyleSheet } from 'react-native';
import { Button, Divider, List } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SettingsStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<SettingsStackParamList, 'SettingsHome'>;

export function SettingsHomeScreen({ navigation }: Props) {
  const { user, logout, isSubmitting } = useAuth();

  return (
    <ScreenContainer>
      <SurfaceCard style={styles.listCard}>
        <List.Item
          title="Profile & Account"
          description={user?.email || 'View and update your profile'}
          left={(props) => <List.Icon {...props} icon="account-circle-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Profile')}
        />
        <Divider />
        <List.Item
          title="Privacy & Alarm Rules"
          description="Meeting lead time, missed-call days & memory retention"
          left={(props) => <List.Icon {...props} icon="shield-lock-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Privacy')}
        />
        <Divider />
        <List.Item
          title="Permissions & Screen Capture Test"
          description="Notification status & Android MediaProjection prototype"
          left={(props) => <List.Icon {...props} icon="cellphone-check" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Permissions')}
        />
        <Divider />
        <List.Item
          title="Integrations"
          description="Gmail, Calendar, WhatsApp & Calls (Phase 2)"
          left={(props) => <List.Icon {...props} icon="connection" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Integrations')}
        />
      </SurfaceCard>

      <Button
        mode="outlined"
        icon="logout"
        textColor={theme.colors.danger}
        loading={isSubmitting}
        disabled={isSubmitting}
        onPress={logout}
        style={styles.logoutBtn}
      >
        Log Out
      </Button>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listCard: {
    padding: 0,
    overflow: 'hidden',
  },
  logoutBtn: {
    borderColor: theme.colors.danger,
    borderRadius: theme.radius.md,
  },
});
