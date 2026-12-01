import type { WTrackDatabase } from '../../database/index.ts';
import type { ThemePreference } from '../../styles/mui-theme.ts';

export type ActiveTab = 'today' | 'split' | 'meals' | 'you';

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

export const THEME_CYCLE_ORDER: readonly ThemePreference[] = ['light', 'dark', 'system'];

export function getNextThemePreference(current: ThemePreference): ThemePreference {
  const index = THEME_CYCLE_ORDER.indexOf(current);
  return THEME_CYCLE_ORDER[(index + 1) % THEME_CYCLE_ORDER.length];
}

export function getThemePreferenceLabel(preference: ThemePreference): string {
  if (preference === 'light') return 'Theme: Light (tap for Dark)';
  if (preference === 'dark') return 'Theme: Dark (tap for System)';
  return 'Theme: System (tap for Light)';
}
