import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../context/ThemeContext/ThemeContext.tsx';
import { createWTrackDatabase, type WTrackDatabase } from '../../database/index.ts';
import App from './App.tsx';
import { DEFAULT_APP_ARIA_LABEL } from './App.ts';

describe('App', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    window.localStorage.clear();
    testDb = createWTrackDatabase(
      `wtrack-app-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    );
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('renders Split by default and switches cleanly to Exercise Library', async () => {
    render(
      <AppThemeProvider>
        <App database={testDb} />
      </AppThemeProvider>,
    );

    const main = screen.getByRole('main', { name: DEFAULT_APP_ARIA_LABEL });
    expect(main).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Workout Split' })).toBeInTheDocument();

    const exercisesNav = screen.getByRole('button', { name: 'Exercises' });
    fireEvent.click(exercisesNav);

    expect(await screen.findByRole('heading', { name: 'Exercise Library' })).toBeInTheDocument();
  });

  it('cycles theme mode across light, dark, and system', async () => {
    render(
      <AppThemeProvider>
        <App database={testDb} />
      </AppThemeProvider>,
    );

    await screen.findByRole('heading', { name: 'Workout Split' });

    const themeButton = screen.getByRole('button', { name: /theme:/i });
    fireEvent.click(themeButton); // system -> light
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: /theme:/i })); // light -> dark
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
