import { create } from 'zustand';

export type ThemeMode = 'dark' | 'light';

interface ThemeState {
  mode: ThemeMode;
  reduceMotion: boolean;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setReduceMotion: (val: boolean) => void;
  toggleReduceMotion: () => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  mode: 'light',
  reduceMotion: false,
  setMode: (mode) => set({ mode }),
  toggleMode: () => set((s) => ({ mode: s.mode === 'dark' ? 'light' : 'dark' })),
  setReduceMotion: (reduceMotion) => set({ reduceMotion }),
  toggleReduceMotion: () => set((s) => ({ reduceMotion: !s.reduceMotion })),
}));
