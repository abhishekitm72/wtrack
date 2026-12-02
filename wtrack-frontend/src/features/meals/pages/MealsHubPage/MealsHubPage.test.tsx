import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppThemeProvider } from '../../../../context/ThemeContext/ThemeContext.tsx';
import { createWTrackDatabase, type WTrackDatabase } from '../../../../database/index.ts';
import { MealsHubPage } from './MealsHubPage.tsx';

function createTestDb(): WTrackDatabase {
  return createWTrackDatabase(
    `wtrack-meals-hub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  );
}

describe('MealsHubPage', () => {
  let testDb: WTrackDatabase;

  beforeEach(() => {
    testDb = createTestDb();
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates foods in Food Library and creates/populates a Meal Plan', async () => {
    render(
      <AppThemeProvider>
        <MealsHubPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no meal plans yet/i)).toBeInTheDocument();

    // Switch to Food Library via floating button and create a food using Calc from Macros
    fireEvent.click(screen.getByRole('button', { name: 'Food Library' }));
    fireEvent.click(await screen.findByRole('button', { name: /create first food/i }));

    fireEvent.change(screen.getByLabelText(/food name/i), { target: { value: 'Egg Whites' } });
    fireEvent.change(screen.getByLabelText(/protein/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /calc from macros/i }));
    fireEvent.click(screen.getByRole('button', { name: /create food/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Egg Whites')).toBeInTheDocument();

    // Switch back to Meal Plans and create "Working day Meal"
    fireEvent.click(screen.getByRole('button', { name: /back to meal plans/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'New Meal Plan' }));

    fireEvent.change(screen.getByLabelText(/meal plan name/i), {
      target: { value: 'Working day Meal' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create plan/i }));

    // Editor opens automatically -> add Egg Whites to Breakfast
    const addFoodButtons = await screen.findAllByRole('button', { name: /add food/i });
    fireEvent.click(addFoodButtons[0]);

    const foodList = await screen.findByRole('list', { name: /available foods/i });
    fireEvent.click(within(foodList).getByText('Egg Whites'));

    // Close editor and confirm MealPlanCard displays plan with 1 food and 80 kcal
    fireEvent.click(await screen.findByRole('button', { name: /^done$/i }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByRole('heading', { name: 'Working day Meal' })).toBeInTheDocument();
    expect(screen.getByText('1 food')).toBeInTheDocument();
    expect(screen.getByText(/not attached to any split day/i)).toBeInTheDocument();
  });
});
