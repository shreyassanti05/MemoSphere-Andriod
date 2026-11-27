import React from 'react';
import { ScreenContainer } from '../../components/ScreenContainer';
import { SurfaceCard } from '../../components/SurfaceCard';
import { EmptyState } from '../../components/common/EmptyState';

export function IntegrationsScreen() {
  return (
    <ScreenContainer>
      <SurfaceCard>
        <EmptyState
          icon="connection"
          title="Channel Integrations (Phase 2)"
          subtitle="Direct Gmail, Google Calendar, WhatsApp, and Call connectors will plug into your shared FastAPI backend after the core workflow is complete."
        />
      </SurfaceCard>
    </ScreenContainer>
  );
}
