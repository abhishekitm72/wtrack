import type { WTrackDatabase } from '../../database/index.ts';

export type ActiveTab = 'today' | 'split' | 'meals' | 'you' | 'profile';

export interface AppProps {
  /** Optional accessible label for the root application shell. */
  ariaLabel?: string;
  /** Optional initial destination for navigation or tests. */
  initialTab?: ActiveTab;
  /** Optional local date key (`YYYY-MM-DD`) passed to TodayPage (useful in tests). */
  todayDateKey?: string;
  /** Optional Dexie database instance (used in tests for isolation). */
  database?: WTrackDatabase;
}

export const DEFAULT_APP_ARIA_LABEL = 'wtrack application';
