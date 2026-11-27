import { create } from 'zustand';

interface ObserverState {
  /**
   * Local UI state only. Raw screen images are NEVER stored in Zustand.
   */
  isActive: boolean;
  permissionGranted: boolean;
  isAnalyzing: boolean;
  error: string | null;
  lastMessage: string | null;
  lastDetectionId: string | null;
  setActive: (active: boolean, granted?: boolean) => void;
  setAnalyzing: (analyzing: boolean) => void;
  setError: (err: string | null) => void;
  setLastResult: (message: string | null, detectionId: string | null) => void;
  reset: () => void;
}

export const useObserverStore = create<ObserverState>((set) => ({
  isActive: false,
  permissionGranted: false,
  isAnalyzing: false,
  error: null,
  lastMessage: null,
  lastDetectionId: null,
  setActive: (active, granted) =>
    set((s) => ({
      isActive: active,
      permissionGranted: granted !== undefined ? granted : s.permissionGranted,
    })),
  setAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
  setError: (err) => set({ error: err }),
  setLastResult: (message, detectionId) =>
    set({ lastMessage: message, lastDetectionId: detectionId }),
  reset: () =>
    set({
      isActive: false,
      permissionGranted: false,
      isAnalyzing: false,
      error: null,
      lastMessage: null,
      lastDetectionId: null,
    }),
}));
