import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Snackbar, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { EmptyState } from '../../components/EmptyState';
import { theme } from '../../theme';

export function ApprovalsScreen() {
  const [snackbarMsg, setSnackbarMsg] = useState('');

  const showNotWiredNotice = (label: string) => {
    setSnackbarMsg(`${label} is a Day 1 placeholder — approval actions connect to the backend next.`);
  };

  return (
    <ScreenContainer>
      <Text style={styles.screenTitle}>Approvals</Text>
      <Text style={styles.screenSubtitle}>
        Review suggested actions before MemoSphere saves or schedules anything.
      </Text>

      <SurfaceCard>
        <EmptyState
          icon="shield-check-outline"
          title="No pending suggestions"
          subtitle="When MemoSphere detects meetings, tasks, or missed calls, they will appear here for your approval."
        />
      </SurfaceCard>

      {/* Clearly labeled unfinished button layout preview for Day 1 */}
      <SurfaceCard style={styles.previewCard}>
        <Text style={styles.previewTag}>UI Layout Preview (Not Active Yet)</Text>
        <Text style={styles.previewDesc}>
          Action controls below are Day 1 placeholders and do not execute real actions yet.
        </Text>
        <View style={styles.actionsRow}>
          <Button
            mode="contained"
            compact
            style={styles.actionBtn}
            onPress={() => showNotWiredNotice('Approve')}
          >
            Approve
          </Button>
          <Button
            mode="outlined"
            compact
            style={styles.actionBtn}
            onPress={() => showNotWiredNotice('Edit')}
          >
            Edit
          </Button>
          <Button
            mode="text"
            compact
            textColor={theme.colors.danger}
            style={styles.actionBtn}
            onPress={() => showNotWiredNotice('Reject')}
          >
            Reject
          </Button>
        </View>
      </SurfaceCard>

      <Snackbar
        visible={Boolean(snackbarMsg)}
        onDismiss={() => setSnackbarMsg('')}
        duration={2600}
      >
        {snackbarMsg}
      </Snackbar>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenTitle: {
    ...theme.typography.titleLarge,
  },
  screenSubtitle: {
    ...theme.typography.body,
  },
  previewCard: {
    gap: theme.spacing.sm,
    borderStyle: 'dashed',
  },
  previewTag: {
    ...theme.typography.caption,
    color: theme.colors.warning,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  previewDesc: {
    ...theme.typography.body,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
});
