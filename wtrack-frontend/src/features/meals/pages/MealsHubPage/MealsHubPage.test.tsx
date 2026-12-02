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

  it('shows minimal direct meals flow with no meal plans wrapper, opens Food Library, and creates a timed meal with foods', async () => {
    render(
      <AppThemeProvider>
        <MealsHubPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no meals yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/no meal plans yet/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/attach it to split days/i)).not.toBeInTheDocument();

    // Access Food Library via inline Library button on Meals header line
    fireEvent.click(screen.getByRole('button', { name: 'Library' }));
    expect(screen.queryByRole('heading', { name: 'Food Library' })).not.toBeInTheDocument();
    const newFoodButtons = await screen.findAllByRole('button', { name: /new food/i });
    fireEvent.click(newFoodButtons[0]);
    fireEvent.change(screen.getByLabelText(/food name/i), { target: { value: 'Egg Whites' } });
    fireEvent.change(screen.getByLabelText(/protein/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /calc from macros/i }));
    fireEvent.click(screen.getByRole('button', { name: /create food/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Egg Whites')).toBeInTheDocument();

    // Return to Meals and directly add a custom-named meal with timing
    fireEvent.click(screen.getByRole('button', { name: /back to meals/i }));
    const addMealButtons = await screen.findAllByRole('button', { name: 'Add Meal' });
    fireEvent.click(addMealButtons[0]);

    fireEvent.change(screen.getByLabelText(/meal name/i), {
      target: { value: 'Breakfast' },
    });
    fireEvent.change(screen.getByLabelText(/meal time/i), {
      target: { value: '08:00' },
    });
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add Meal' }));

    // Editor opens -> add Egg Whites (1 serving); picker has circular New Food (+) button and no Food Library button
    fireEvent.click(await screen.findByRole('button', { name: 'Add food to Breakfast' }));
    expect(screen.queryByRole('button', { name: 'Food Library' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New Food' })).toBeInTheDocument();
    const foodList = await screen.findByRole('list', { name: /available foods/i });
    fireEvent.click(within(foodList).getByText('Egg Whites'));

    // Wait for FoodPickerDialog to finish adding food and unmount
    await waitFor(() => {
      expect(screen.queryByRole('list', { name: /available foods/i })).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Foods (1)')).toBeInTheDocument();

    // Edit servings of the added food directly inside MealEditor (1 -> 2 => 160 kcal)
    const servingsInput = screen.getByRole('textbox', { name: 'Egg Whites servings' });
    fireEvent.change(servingsInput, { target: { value: '2' } });
    expect((await screen.findAllByText(/160 kcal/i)).length).toBeGreaterThan(0);

    // Close mobile editor dialog if open
    const closeBtn = screen.queryByRole('button', { name: 'Close dialog' });
    if (closeBtn) {
      fireEvent.click(closeBtn);
    }
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByRole('button', { name: 'Edit Breakfast' })).toBeInTheDocument();
    expect(screen.getByText('8:00 AM')).toBeInTheDocument();
    expect(screen.getByText(/1 food · 160 kcal/i)).toBeInTheDocument();
  });
});
