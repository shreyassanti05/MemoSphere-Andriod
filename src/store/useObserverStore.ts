import { create } from 'zustand';

export type CaptureSpeedMode = 'fast' | 'balanced' | 'battery';

export const CAPTURE_SPEED_CONFIG: Record<
  CaptureSpeedMode,
  { label: string; shortLabel: string; intervalMs: number }
> = {
  fast: { label: 'Fast (2.5s)', shortLabel: '2.5s', intervalMs: 2500 },
  balanced: { label: 'Balanced (4s)', shortLabel: '4s', intervalMs: 4000 },
  battery: { label: 'Saver (8s)', shortLabel: '8s', intervalMs: 8000 },
};

interface ObserverState {
  /**
   * Local UI state only. Raw screen images are NEVER stored in Zustand.
   */
  isActive: boolean;
  permissionGranted: boolean;
  isAnalyzing: boolean;
  captureSpeed: CaptureSpeedMode;
  error: string | null;
  lastMessage: string | null;
  lastDetectionId: string | null;
  setActive: (active: boolean, granted?: boolean) => void;
  setAnalyzing: (analyzing: boolean) => void;
  setCaptureSpeed: (speed: CaptureSpeedMode) => void;
  setError: (err: string | null) => void;
  setLastResult: (message: string | null, detectionId: string | null) => void;
  reset: () => void;
}

export const useObserverStore = create<ObserverState>((set) => ({
  isActive: false,
  permissionGranted: false,
  isAnalyzing: false,
  captureSpeed: 'fast',
  error: null,
  lastMessage: null,
  lastDetectionId: null,
  setActive: (active, granted) =>
    set((s) => ({
      isActive: active,
      permissionGranted: granted !== undefined ? granted : s.permissionGranted,
    })),
  setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
  setCaptureSpeed: (captureSpeed) => set({ captureSpeed }),
  setError: (err) => set({ error: err }),
  setLastResult: (message, detectionId) =>
    set({ lastMessage: message, lastDetectionId: detectionId }),
  reset: () =>
    set({
      isActive: false,
      permissionGranted: false,
      isAnalyzing: false,
      captureSpeed: 'fast',
      error: null,
      lastMessage: null,
      lastDetectionId: null,
    }),
}));
