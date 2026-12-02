import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MIN_SPLIT_CYCLE_DAYS } from '../../../../constants/split.constants.ts';
import { THEME_STORAGE_KEY } from '../../../../constants/theme.constants.ts';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  createExercise,
  createWTrackDatabase,
  getSplitState,
  setCycleLength,
  type WTrackDatabase,
} from '../../../../database/index.ts';
import { SplitPage } from './SplitPage.tsx';

function createTestDb(): WTrackDatabase {
  return createWTrackDatabase(
    `wtrack-split-page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
}

describe('SplitPage', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    window.localStorage.clear();
    testDb = createTestDb();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('adds a day via FAB and deletes a day with confirmation inside the day editor', async () => {
    const targetCycleLength = MIN_SPLIT_CYCLE_DAYS + 1;
    await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);

    render(
      <AppThemeProvider>
        <SplitPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(
      await screen.findByRole('button', { name: `Configure Day ${MIN_SPLIT_CYCLE_DAYS}` }),
    ).toBeInTheDocument();

    // Add an extra day via bottom-right FAB
    fireEvent.click(screen.getByRole('button', { name: 'Add Day' }));

    // Delete the newly added day from inside the editor
    fireEvent.click(await screen.findByRole('button', { name: `Delete Day ${targetCycleLength}` }));
    expect(
      await screen.findByText(new RegExp(`delete day ${targetCycleLength}`, 'i')),
    ).toBeInTheDocument();
    const dialogs = screen.getAllByRole('dialog');
    const confirmDialog = dialogs[dialogs.length - 1];
    fireEvent.click(within(confirmDialog).getByRole('button', { name: /delete day/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: `Configure Day ${targetCycleLength}` }),
      ).not.toBeInTheDocument();
    });

    const state = await getSplitState(testDb);
    expect(state.cycleLength).toBe(MIN_SPLIT_CYCLE_DAYS);
    expect(state.days).toHaveLength(MIN_SPLIT_CYCLE_DAYS);
  });

  it('assigns multiple exercises preserving selection order with no meal plan clutter and renders in dark theme', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const ex1 = await createExercise({ name: 'Bench Press', defaultSets: 4 }, testDb);
    const ex2 = await createExercise({ name: 'Cable Fly', defaultSets: 3 }, testDb);
    await setCycleLength(MIN_SPLIT_CYCLE_DAYS, testDb);

    render(
      <AppThemeProvider>
        <SplitPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByRole('button', { name: 'Configure Day 1' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /split setup/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/day cycle/i)).not.toBeInTheDocument();

    // Open Day 1 editor
    fireEvent.click(screen.getByRole('button', { name: 'Configure Day 1' }));

    // Meal plan selector and Workout/Rest toggle are removed from Split
    expect(screen.queryByLabelText(/attached meal plan/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Split day type' })).not.toBeInTheDocument();

    // Open Add Exercises picker
    const selectButtons = await screen.findAllByRole('button', { name: /add exercises/i });
    fireEvent.click(selectButtons[0]);

    // Select Cable Fly first (#1), then Bench Press (#2) to verify order preservation
    const pickerList = await screen.findByRole('list', { name: /available exercises/i });
    fireEvent.click(within(pickerList).getByText('Cable Fly'));
    fireEvent.click(within(pickerList).getByText('Bench Press'));

    expect(within(pickerList).getByText('#1')).toBeInTheDocument();
    expect(within(pickerList).getByText('#2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /add 2 exercises/i }));

    await waitFor(async () => {
      const state = await getSplitState(testDb);
      expect(state.days[0].exercises.map((e) => e.exerciseId)).toEqual([ex2.id, ex1.id]);
    });

    // Confirm dark theme applied cleanly
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
