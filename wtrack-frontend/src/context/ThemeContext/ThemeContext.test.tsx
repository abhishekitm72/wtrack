import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '../../constants/theme.constants.ts';
import { AppThemeProvider } from './ThemeContext.tsx';
import { useAppTheme } from './ThemeContext.ts';

function ThemeConsumer() {
  const { preference, resolvedMode, toggleThemeMode, setThemePreference } = useAppTheme();

  return (
    <div>
      <span data-testid="preference">{preference}</span>
      <span data-testid="resolved">{resolvedMode}</span>
      <button type="button" onClick={toggleThemeMode}>
        Toggle
      </button>
      <button type="button" onClick={() => setThemePreference('dark')}>
        Dark
      </button>
    </div>
  );
}

describe('AppThemeProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it('persists theme selection to localStorage and updates document theme attribute', () => {
    render(
      <AppThemeProvider>
        <ThemeConsumer />
      </AppThemeProvider>,
    );

    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');

    fireEvent.click(screen.getByText('Toggle'));

    expect(screen.getByTestId('preference')).toHaveTextContent('dark');
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
  });

  it('restores persisted theme preference on relaunch', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    render(
      <AppThemeProvider>
        <ThemeConsumer />
      </AppThemeProvider>,
    );

    expect(screen.getByTestId('preference')).toHaveTextContent('dark');
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
  });
});
