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
          title="Privacy & Data Controls"
          description="Pause MemoSphere, disclosures, Export JSON & Delete Account"
          left={(props) => <List.Icon {...props} icon="lock-check-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('DataControls')}
        />
        <Divider />
        <List.Item
          title="Focus, Privacy & Alarm Rules"
          description="Master Pause, custom Quiet Hours, daily cap & retention"
          left={(props) => <List.Icon {...props} icon="shield-lock-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Privacy')}
        />
        <Divider />
        <List.Item
          title="Remember This (Quick Capture)"
          description="Save text as memory, reminder, or project item"
          left={(props) => <List.Icon {...props} icon="bookmark-plus-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Remember')}
        />
        <Divider />
        <List.Item
          title="Projects & Life Areas"
          description="Group memories & alarms into Work, Studies, Family & Projects"
          left={(props) => <List.Icon {...props} icon="folder-multiple-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Projects')}
        />
        <Divider />
        <List.Item
          title="Weekly Review"
          description="Completed work, open follow-ups & next week's priorities"
          left={(props) => <List.Icon {...props} icon="calendar-check-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('WeeklyReview')}
        />
        <Divider />
        <List.Item
          title="Personal Context Timeline"
          description="See what MemoSphere detected, saved, and acted on"
          left={(props) => <List.Icon {...props} icon="timeline-clock-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Timeline')}
        />
        <Divider />
        <List.Item
          title="Local Intelligence Status"
          description="Backend OCR, Semantic Search & Priority Learner mode"
          left={(props) => <List.Icon {...props} icon="cpu-64-bit" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Intelligence')}
        />
        <Divider />
        <List.Item
          title="Profile & Account"
          description={user?.email || 'View and update your profile'}
          left={(props) => <List.Icon {...props} icon="account-circle-outline" />}
          right={(props) => <List.Icon {...props} icon="chevron-right" />}
          onPress={() => navigation.navigate('Profile')}
        />
        <Divider />
        <List.Item
          title="Permissions & Screen Capture Test"
          description="Notification status & Android MediaProjection"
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
