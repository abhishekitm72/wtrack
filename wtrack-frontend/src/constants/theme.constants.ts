import type { ThemePreference } from '../styles/mui-theme';

export const THEME_STORAGE_KEY = 'wtrack.themePreference';
export const DEFAULT_THEME_PREFERENCE: ThemePreference = 'system';
export const VALID_THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark', 'system'];
export const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';
export const THEME_ATTRIBUTE = 'data-theme';
export const THEME_COLOR_META_SELECTOR = 'meta[name="theme-color"]';
