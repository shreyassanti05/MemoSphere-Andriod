import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Snackbar, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { EmptyState } from '../../components/EmptyState';
import { theme } from '../../theme';

export function AlarmsScreen() {
  const [noticeVisible, setNoticeVisible] = useState(false);

  return (
    <ScreenContainer>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.screenTitle}>Alarms</Text>
          <Text style={styles.screenSubtitle}>
            Proactive meeting reminders and missed-call follow-ups.
          </Text>
        </View>
      </View>

      <Button
        mode="contained"
        icon="alarm-plus"
        onPress={() => setNoticeVisible(true)}
        style={styles.createButton}
      >
        Create alarm (Coming Soon)
      </Button>

      <SurfaceCard>
        <EmptyState
          icon="alarm-off"
          title="No alarms scheduled"
          subtitle="Backend alarm scheduling and Android notifications will be added in upcoming steps."
        />
      </SurfaceCard>

      <Snackbar
        visible={noticeVisible}
        onDismiss={() => setNoticeVisible(false)}
        duration={2500}
      >
        Alarm creation and scheduling will be wired after backend connection.
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
  },
  screenTitle: {
    ...theme.typography.titleLarge,
  },
  screenSubtitle: {
    ...theme.typography.body,
  },
  createButton: {
    borderRadius: theme.radius.md,
  },
});
