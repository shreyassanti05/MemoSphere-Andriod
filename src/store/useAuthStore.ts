import { create } from 'zustand';
import { UserProfile } from '../api/schemas/auth.schema';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  /**
   * Client auth state only. Tokens are NEVER stored in Zustand (only in Expo SecureStore).
   */
  status: AuthStatus;
  user: UserProfile | null;
  hydrated: boolean;
  isPreviewSession: boolean;
  setLoading: () => void;
  setAuthenticated: (user: UserProfile, isPreview?: boolean) => void;
  setUnauthenticated: () => void;
  updateUser: (user: UserProfile) => void;
  // Kept for backwards compatibility with any Day 1 references
  isAuthenticated: boolean;
  userEmail: string | null;
  mockLogout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  status: 'loading',
  user: null,
  hydrated: false,
  isPreviewSession: false,
  isAuthenticated: false,
  userEmail: null,

  setLoading: () => set({ status: 'loading' }),

  setAuthenticated: (user, isPreview = false) =>
    set({
      status: 'authenticated',
      user,
      hydrated: true,
      isPreviewSession: isPreview,
      isAuthenticated: true,
      userEmail: user.email,
    }),

  setUnauthenticated: () =>
    set({
      status: 'unauthenticated',
      user: null,
      hydrated: true,
      isPreviewSession: false,
      isAuthenticated: false,
      userEmail: null,
    }),

  updateUser: (user) =>
    set({
      user,
      userEmail: user.email,
    }),

  mockLogout: () =>
    set({
      status: 'unauthenticated',
      user: null,
      hydrated: true,
      isPreviewSession: false,
      isAuthenticated: false,
      userEmail: null,
    }),
}));
