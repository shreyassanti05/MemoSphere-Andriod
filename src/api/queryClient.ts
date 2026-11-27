import { QueryClient } from '@tanstack/react-query';

/**
 * Central TanStack Query configuration:
 * - Short retry (1) for transient glitches without aggressive retry loops
 * - 30s staleTime to avoid redundant network hits while switching tabs
 * - Surfaces errors directly to screen UI components
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      retryDelay: 1_000,
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});
