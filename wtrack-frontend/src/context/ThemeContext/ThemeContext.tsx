import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CssBaseline,
  StyledEngineProvider,
  ThemeProvider as MuiThemeProvider,
} from '@mui/material';
import { DARK_MEDIA_QUERY } from '../../constants/theme.constants';
import {
  createAppTheme,
  type ResolvedThemeMode,
  type ThemePreference,
} from '../../styles/mui-theme';
import {
  ThemeContext,
  applyDocumentTheme,
  getSystemThemeMode,
  readStoredThemePreference,
  resolveThemeMode,
  writeStoredThemePreference,
  type ThemeContextValue,
} from './ThemeContext.ts';

export interface AppThemeProviderProps {
  children: ReactNode;
}

export function AppThemeProvider({ children }: AppThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredThemePreference);
  const [systemMode, setSystemMode] = useState<ResolvedThemeMode>(getSystemThemeMode);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY);
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemMode(event.matches ? 'dark' : 'light');
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const resolvedMode = resolveThemeMode(preference, systemMode);

  useEffect(() => {
    applyDocumentTheme(resolvedMode);
  }, [resolvedMode]);

  const setThemePreference = useCallback((nextPreference: ThemePreference) => {
    setPreferenceState(nextPreference);
    writeStoredThemePreference(nextPreference);
  }, []);

  const toggleThemeMode = useCallback(() => {
    const nextMode: ResolvedThemeMode = resolvedMode === 'dark' ? 'light' : 'dark';
    setThemePreference(nextMode);
  }, [resolvedMode, setThemePreference]);

  const muiTheme = useMemo(() => createAppTheme(resolvedMode), [resolvedMode]);

  const contextValue = useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedMode,
      setThemePreference,
      toggleThemeMode,
    }),
    [preference, resolvedMode, setThemePreference, toggleThemeMode],
  );

  return (
    <StyledEngineProvider injectFirst>
      <ThemeContext.Provider value={contextValue}>
        <MuiThemeProvider theme={muiTheme}>
          <CssBaseline />
          {children}
        </MuiThemeProvider>
      </ThemeContext.Provider>
    </StyledEngineProvider>
  );
}
