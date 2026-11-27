import React from 'react';
import { StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AuthStackParamList } from '../../navigation/types';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { EmptyState } from '../../components/EmptyState';
import { theme } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  return (
    <ScreenContainer style={styles.container}>
      <SurfaceCard>
        <EmptyState
          icon="account-plus-outline"
          title="Account Registration"
          subtitle="Real account creation connects to the shared FastAPI backend in Day 2."
        />
        <Button mode="outlined" onPress={() => navigation.goBack()}>
          Back to Login
        </Button>
      </SurfaceCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
  },
});
