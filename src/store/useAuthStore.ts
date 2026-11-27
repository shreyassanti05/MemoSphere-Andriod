import { create } from 'zustand';

interface AuthState {
  /**
   * DAY 1 MOCK AUTH ONLY:
   * Used strictly to navigate between Login and Dashboard on Day 1.
   * Real JWT login + Expo SecureStore refresh flow will replace this in Day 2.
   */
  isAuthenticated: boolean;
  userEmail: string | null;
  mockLogin: (email: string) => void;
  mockLogout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  userEmail: null,
  mockLogin: (email: string) =>
    set({
      isAuthenticated: true,
      userEmail: email.trim() || 'demo@memosphere.app',
    }),
  mockLogout: () =>
    set({
      isAuthenticated: false,
      userEmail: null,
    }),
}));
