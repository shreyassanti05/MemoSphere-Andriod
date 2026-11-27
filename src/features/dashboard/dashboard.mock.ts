/**
 * Isolated preview data for Dashboard when Preview Mode is active.
 * Never mixed into src/api/ client code.
 */
export interface DashboardOverviewData {
  pendingSuggestions: number;
  upcomingAlarms: number;
  recentMemoriesCount: number;
  isPreviewData: boolean;
}

export const MOCK_DASHBOARD_OVERVIEW: DashboardOverviewData = {
  pendingSuggestions: 0,
  upcomingAlarms: 0,
  recentMemoriesCount: 0,
  isPreviewData: true,
};
