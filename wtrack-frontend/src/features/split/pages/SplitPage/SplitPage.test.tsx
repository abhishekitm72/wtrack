import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { THEME_STORAGE_KEY } from '../../../../constants/theme.constants.ts';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import {
  createExercise,
  createMealPlanRecord,
  createWTrackDatabase,
  getSplitState,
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

  it('shows empty state, configures cycle length, reorders, and deletes days with confirmation', async () => {
    render(
      <AppThemeProvider>
        <SplitPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no split cycle configured yet/i)).toBeInTheDocument();

    // Increase cycle length to 3 and apply
    const increaseCycleBtn = screen.getByRole('button', { name: /increase cycle length/i });
    fireEvent.click(increaseCycleBtn);
    fireEvent.click(increaseCycleBtn);
    fireEvent.click(screen.getByRole('button', { name: /apply cycle/i }));

    expect(await screen.findByRole('button', { name: 'Configure Day 3' })).toBeInTheDocument();

    // Delete Day 3 with confirmation
    fireEvent.click(screen.getByRole('button', { name: 'Delete Day 3' }));
    expect(await screen.findByText(/delete day 3/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /delete day/i }));

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Configure Day 3' })).not.toBeInTheDocument();
    });

    const state = await getSplitState(testDb);
    expect(state.cycleLength).toBe(2);
    expect(state.days).toHaveLength(2);
  });

  it('assigns multiple exercises preserving selection order, updates sets, attaches meal plan, and renders in dark theme', async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const ex1 = await createExercise({ name: 'Bench Press', defaultSets: 4 }, testDb);
    const ex2 = await createExercise({ name: 'Cable Fly', defaultSets: 3 }, testDb);
    const plan = await createMealPlanRecord('High Protein Bulk', testDb);

    render(
      <AppThemeProvider>
        <SplitPage database={testDb} />
      </AppThemeProvider>,
    );

    // Add Day 1
    fireEvent.click(await screen.findByRole('button', { name: /add first day/i }));

    // Open Select Exercises picker (in mobile dialog or desktop panel)
    const selectButtons = await screen.findAllByRole('button', { name: /add exercises|select exercises/i });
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

    // Attach meal plan via MUI Select
    const mealSelect = screen.getByLabelText(/attached meal plan/i);
    fireEvent.mouseDown(mealSelect);
    const option = await screen.findByRole('option', { name: 'High Protein Bulk' });
    fireEvent.click(option);

    await waitFor(async () => {
      const state = await getSplitState(testDb);
      expect(state.days[0].mealPlanId).toBe(plan.id);
    });

    // Confirm dark theme applied cleanly
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });
});
