import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  it('renders Today by default and navigates across Today, Split (with Exercise Library), Meals, and You', async () => {
    render(
      <AppThemeProvider>
        <App todayDateKey="2026-06-10" database={testDb} />
      </AppThemeProvider>,
    );

    const main = screen.getByRole('main', { name: DEFAULT_APP_ARIA_LABEL });
    expect(main).toBeInTheDocument();
    expect(await screen.findByText(/no workout split configured yet/i)).toBeInTheDocument();

    // Switch to Split -> Library text button sits on the Workout Split header line
    fireEvent.click(screen.getByRole('button', { name: 'Split' }));
    expect(await screen.findByRole('heading', { name: 'Workout Split' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Library' }));
    expect(await screen.findByRole('region', { name: 'Exercise Library' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /back to split/i }));

    fireEvent.click(await screen.findByRole('button', { name: /go to goals/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Save Workout Split Setup' }));
    expect(await screen.findByText('Workout split setup saved.')).toBeInTheDocument();

    // Return to Split and confirm Day 1 picker has circular New Exercise (+) button and no Exercise Library button
    fireEvent.click(screen.getByRole('button', { name: 'Split' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Configure Day 1' }));
    const selectButtons = await screen.findAllByRole('button', {
      name: /add exercises|select exercises/i,
    });
    fireEvent.click(selectButtons[0]);

    expect(screen.queryByRole('button', { name: 'Exercise Library' })).not.toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'New Exercise' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(
      () => {
        expect(screen.queryByRole('button', { name: 'New Exercise' })).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
    const closeBtn = screen.queryByRole('button', { name: 'Close dialog' });
    if (closeBtn) {
      fireEvent.click(closeBtn);
    }
    await waitFor(
      () => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Switch to Meals and Trends destinations
    fireEvent.click(screen.getByRole('button', { name: 'Meals' }));
    expect(await screen.findByRole('heading', { name: 'Meals' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Trends' }));
    expect(await screen.findByRole('heading', { name: 'Trends' })).toBeInTheDocument();

    // Open Profile from the shell button that replaced the old Theme toggle
    expect(screen.queryByRole('button', { name: /theme:/i })).not.toBeInTheDocument();
    const profileButtons = screen.getAllByRole('button', { name: 'Profile' });
    fireEvent.click(profileButtons[0]);
    expect(await screen.findByRole('navigation', { name: 'Profile menu' })).toBeInTheDocument();
  }, 15000);

  it('switches theme mode via Profile Appearance tab', async () => {
    render(
      <AppThemeProvider>
        <App todayDateKey="2026-06-10" database={testDb} />
      </AppThemeProvider>,
    );

    await screen.findByText(/no workout split configured yet/i);

    fireEvent.click(screen.getAllByRole('button', { name: 'Profile' })[0]);
    fireEvent.click(await screen.findByRole('button', { name: /appearance/i }));

    fireEvent.click(await screen.findByRole('radio', { name: /^light\b/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    fireEvent.click(screen.getByRole('radio', { name: /^dark\b/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
