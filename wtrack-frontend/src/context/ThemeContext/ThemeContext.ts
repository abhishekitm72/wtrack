import { createContext, useContext } from 'react';
import {
  DARK_MEDIA_QUERY,
  DEFAULT_THEME_PREFERENCE,
  THEME_ATTRIBUTE,
  THEME_COLOR_META_SELECTOR,
  THEME_STORAGE_KEY,
  VALID_THEME_PREFERENCES,
} from '../../constants/theme.constants';
import {
  THEME_PALETTES,
  type ResolvedThemeMode,
  type ThemePreference,
} from '../../styles/mui-theme';

export interface ThemeContextValue {
  preference: ThemePreference;
  resolvedMode: ResolvedThemeMode;
  setThemePreference: (preference: ThemePreference) => void;
  toggleThemeMode: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function isValidThemePreference(value: string | null): value is ThemePreference {
  return value !== null && (VALID_THEME_PREFERENCES as readonly string[]).includes(value);
}

export function readStoredThemePreference(): ThemePreference {
  if (typeof window === 'undefined') {
    return DEFAULT_THEME_PREFERENCE;
  }
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidThemePreference(stored) ? stored : DEFAULT_THEME_PREFERENCE;
  } catch {
    return DEFAULT_THEME_PREFERENCE;
  }
}

export function writeStoredThemePreference(preference: ThemePreference): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function getSystemThemeMode(): ResolvedThemeMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light';
}

export function resolveThemeMode(
  preference: ThemePreference,
  systemMode: ResolvedThemeMode,
): ResolvedThemeMode {
  return preference === 'system' ? systemMode : preference;
}

export function applyDocumentTheme(mode: ResolvedThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.setAttribute(THEME_ATTRIBUTE, mode);

  const meta = document.querySelector<HTMLMetaElement>(THEME_COLOR_META_SELECTOR);
  if (meta) {
    meta.setAttribute('content', THEME_PALETTES[mode].bg);
  }
}

export function useAppTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within an AppThemeProvider');
  }
  return ctx;
}
