import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { STANDARD_MEAL_SLOTS } from '../../../../constants/nutrition.constants.ts';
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

  it('shows inline meal slots for a plan, accesses Food Library from inside the food picker, and populates Breakfast', async () => {
    render(
      <AppThemeProvider>
        <MealsHubPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no meal plans yet/i)).toBeInTheDocument();
    // Food Library is NOT directly exposed as a floating button on the main Meals page
    expect(screen.queryByRole('button', { name: 'Food Library' })).not.toBeInTheDocument();

    // Create "Working day Meal"
    fireEvent.click(screen.getByRole('button', { name: 'Create Meal Plan' }));
    fireEvent.change(screen.getByLabelText(/meal plan name/i), {
      target: { value: 'Working day Meal' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create plan/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // All 7 standard meal slots render directly inline on Meals page
    expect(await screen.findByRole('heading', { name: 'Working day Meal' })).toBeInTheDocument();
    for (const slotDef of STANDARD_MEAL_SLOTS) {
      expect(screen.getByRole('heading', { name: slotDef.title })).toBeInTheDocument();
    }

    // Tap Breakfast to open FoodPickerDialog -> click Food Library inside picker
    fireEvent.click(screen.getByRole('button', { name: 'Add food to Breakfast' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Food Library' }));

    // Create Egg Whites in Food Library
    fireEvent.click(await screen.findByRole('button', { name: /create first food/i }));
    fireEvent.change(screen.getByLabelText(/food name/i), { target: { value: 'Egg Whites' } });
    fireEvent.change(screen.getByLabelText(/protein/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /calc from macros/i }));
    fireEvent.click(screen.getByRole('button', { name: /create food/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Egg Whites')).toBeInTheDocument();

    // Return to Meals and add Egg Whites to Breakfast
    fireEvent.click(screen.getByRole('button', { name: /back to meals/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Add food to Breakfast' }));

    const foodList = await screen.findByRole('list', { name: /available foods/i });
    fireEvent.click(within(foodList).getByText('Egg Whites'));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByText('Egg Whites')).toBeInTheDocument();
    expect(screen.getByText(/1 food/i)).toBeInTheDocument();
    expect(screen.getByText(/not attached to any split day/i)).toBeInTheDocument();
  });
});
