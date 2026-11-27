import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Searchbar, Text } from 'react-native-paper';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { EmptyState } from '../../components/EmptyState';
import { theme } from '../../theme';

export function MemoryScreen() {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <ScreenContainer>
      <Text style={styles.screenTitle}>Memory</Text>
      <Text style={styles.screenSubtitle}>
        Unified cross-channel contacts, commitments, and notes.
      </Text>

      <Searchbar
        placeholder="Search memories..."
        value={searchQuery}
        onChangeText={setSearchQuery}
        style={styles.searchBar}
      />

      <SurfaceCard>
        <EmptyState
          icon="brain"
          title="No memories yet"
          subtitle={
            searchQuery
              ? `No local results for "${searchQuery}". Backend memory sync will be added next.`
              : 'Approved items from your screen and channels will appear here.'
          }
        />
      </SurfaceCard>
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
  searchBar: {
    backgroundColor: theme.colors.surfaceSolid,
    borderRadius: theme.radius.md,
    elevation: 0,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
});
