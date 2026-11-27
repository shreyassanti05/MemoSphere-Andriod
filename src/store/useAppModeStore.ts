import { create } from 'zustand';
import { ENV } from '../config/env';

interface AppModeState {
  /**
   * Local UI toggle allowing Preview/Mock mode when the backend isn't running yet.
   * Defaults to EXPO_PUBLIC_USE_MOCK from .env (false by default).
   */
  previewMode: boolean;
  setPreviewMode: (enabled: boolean) => void;
  togglePreviewMode: () => void;
}

export const useAppModeStore = create<AppModeState>((set) => ({
  previewMode: ENV.USE_MOCK,
  setPreviewMode: (enabled) => set({ previewMode: enabled }),
  togglePreviewMode: () => set((s) => ({ previewMode: !s.previewMode })),
}));
