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

  it('opens Food Library via inline header Library button, creates a Meal Plan, and adds a custom-named timed meal with foods', async () => {
    render(
      <AppThemeProvider>
        <MealsHubPage database={testDb} />
      </AppThemeProvider>,
    );

    expect(await screen.findByText(/no meal plans yet/i)).toBeInTheDocument();

    // Access Food Library via inline Library button on Meals header line
    fireEvent.click(screen.getByRole('button', { name: 'Library' }));
    fireEvent.click(await screen.findByRole('button', { name: /create first food/i }));
    fireEvent.change(screen.getByLabelText(/food name/i), { target: { value: 'Egg Whites' } });
    fireEvent.change(screen.getByLabelText(/protein/i), { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /calc from macros/i }));
    fireEvent.click(screen.getByRole('button', { name: /create food/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Egg Whites')).toBeInTheDocument();

    // Return to Meals and create "Working day Meal"
    fireEvent.click(screen.getByRole('button', { name: /back to meals/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Create Meal Plan' }));
    fireEvent.change(screen.getByLabelText(/meal plan name/i), {
      target: { value: 'Working day Meal' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create plan/i }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // No hardcoded standard slots — user creates their own meal with custom name & time
    expect(await screen.findByText(/no meals added to this plan yet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Add Meal' }));

    fireEvent.change(screen.getByLabelText(/meal name/i), {
      target: { value: 'Morning Fuel' },
    });
    fireEvent.change(screen.getByLabelText(/meal time/i), {
      target: { value: '08:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create meal/i }));

    // Editor opens -> add Egg Whites
    fireEvent.click(await screen.findByRole('button', { name: 'Add food to Morning Fuel' }));
    const foodList = await screen.findByRole('list', { name: /available foods/i });
    fireEvent.click(within(foodList).getByText('Egg Whites'));

    // Wait for FoodPickerDialog to finish adding food and unmount
    await waitFor(() => {
      expect(screen.queryByRole('list', { name: /available foods/i })).not.toBeInTheDocument();
    });
    expect(await screen.findByText('Foods (1)')).toBeInTheDocument();

    // Close mobile editor dialog if open
    const closeBtn = screen.queryByRole('button', { name: 'Close dialog' });
    if (closeBtn) {
      fireEvent.click(closeBtn);
    }
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    expect(await screen.findByRole('heading', { name: 'Morning Fuel' })).toBeInTheDocument();
    expect(screen.getByText('8:00 AM')).toBeInTheDocument();
    expect(screen.getByText(/1 food/i)).toBeInTheDocument();
    expect(screen.getByText(/not attached to any split day/i)).toBeInTheDocument();
  });
});
